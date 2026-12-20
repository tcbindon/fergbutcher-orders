// netlify/functions/collection-reminders.js
// ============================================================
// Scheduled function: runs daily at 9am NZ time.
// Finds orders with collectionDate = tomorrow and sends the
// collection-reminder email template to each customer.
//
// Data sources:
//   - Orders + customers: fetched from the PHP/SiteGround backend
//     (same API the app uses via the api.js proxy).
//   - Email settings + email log: Supabase (service role key).
//
// Guarded by the email_settings.template_collection_reminder flag.
// ============================================================

const RESEND_API_URL = 'https://api.resend.com/emails';
const PHP_API_BASE = 'https://orders.fergbutcher.com/api';

// Keep in step with the collection-reminder entry in src/config/emailTemplates.ts
const REMINDER_TEMPLATE = {
  subject: 'Fergbutcher Collection Reminder',
  body: `Dear {firstName},

This is a friendly reminder that the following order is ready for collection tomorrow.

Order Details:
{orderItems}

Collection Date: {collectionDate} Time: {collectionTime}

*Please note that our opening hours on the 23rd and 24th December are 7am - 6pm, then we will be closed on Christmas day.

We look forward to seeing you!

Best regards,
Fergbutcher Team`,
};

const SIGNATURE_IMG_URL = 'https://fergbutcher-orders.netlify.app/Official_Ferg_Signatures_%283.png';

const htmlEscape = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));

// Same layout as buildHtml in src/services/emailService.ts
const buildHtml = (text) => `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;font-family:Arial,sans-serif;background:#f5f5f5;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f5;">
    <tr><td align="center" style="padding:32px 16px;">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
        <tr><td style="padding:32px 36px;color:#333333;font-size:15px;line-height:1.6;">
          ${htmlEscape(text).replace(/\n/g, '<br>')}
        </td></tr>
        <tr><td style="padding:0;">
          <img src="${SIGNATURE_IMG_URL}" alt="Fergbutcher signature" width="600" style="display:block;width:100%;max-width:600px;border:0;">
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

// Matches formatCollectionDate in src/utils/emailUtils.ts
const formatCollectionDate = (dateStr, order) => {
  if (!dateStr) return 'No date set';
  const formatted = new Date(dateStr + 'T00:00:00').toLocaleDateString('en-NZ', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });
  if (order.isRecurring && order.recurrencePattern) {
    return `${formatted} (recurring ${order.recurrencePattern})`;
  }
  return formatted;
};

const formatQuantity = (qty) => {
  const n = Number(qty);
  return Number.isFinite(n) ? n.toLocaleString('en-NZ') : String(qty ?? '');
};

const populateTemplate = (tmpl, order, customer) => {
  const itemsText = (order.items || [])
    .map(i => `• ${i.description} (${formatQuantity(i.quantity)} ${i.unit})`)
    .join('\n');
  const data = {
    firstName: customer.firstName || '',
    lastName: customer.lastName || '',
    email: customer.email || '',
    orderId: order.id,
    orderItems: itemsText,
    collectionDate: formatCollectionDate(order.collectionDate, order),
    collectionTime: order.collectionTime || 'TBC',
    additionalNotes: order.additionalNotes || '',
  };
  const fill = (str) => str.replace(/\{(\w+)\}/g, (_, k) => data[k] ?? '');
  return {
    subject: fill(tmpl.subject),
    body: fill(tmpl.body),
  };
};

// Fetch JSON from the PHP backend (returns the `data` payload)
async function fetchFromPhp(endpoint, query = '') {
  const apiSecret = process.env.API_SECRET;
  if (!apiSecret) throw new Error('API_SECRET not configured');

  const url = `${PHP_API_BASE}/${endpoint}.php${query}`;
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': apiSecret,
    },
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || `PHP API HTTP ${res.status}`);
  }
  return json.data;
}

exports.handler = async (event, context) => {
  const apiKey = process.env.RESEND_API_KEY;
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!apiKey || !supabaseUrl || !serviceKey) {
    console.log('Missing required env vars; exiting');
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ skipped: true, reason: 'missing-env' }),
    };
  }

  // 1. Check automation settings — bail if collection reminders disabled
  const settingsRes = await fetch(`${supabaseUrl}/rest/v1/email_settings?id=eq.1`, {
    headers: {
      'apikey': serviceKey,
      'Authorization': `Bearer ${serviceKey}`,
    },
  });
  const settingsJson = await settingsRes.json();
  const settings = settingsJson?.[0];
  if (!settings || !settings.template_collection_reminder) {
    console.log('Collection reminder automation disabled; exiting');
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ skipped: true, reason: 'disabled' }),
    };
  }

  // 2. Compute tomorrow's date in NZ (Pacific/Auckland)
  const now = new Date();
  const aucklandNow = new Date(now.toLocaleString('en-US', { timeZone: 'Pacific/Auckland' }));
  const tomorrow = new Date(aucklandNow);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`;

  // 3. Fetch orders for tomorrow from the PHP backend
  let orders;
  try {
    orders = await fetchFromPhp('orders', `?from=${tomorrowStr}&to=${tomorrowStr}`);
  } catch (err) {
    console.error('Failed to fetch orders from PHP backend:', err.message);
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ skipped: true, reason: 'orders-fetch-failed', error: err.message }),
    };
  }

  // Filter to active statuses (exclude cancelled/collected)
  const activeStatuses = new Set(['confirmed', 'prepared']);
  orders = (orders || []).filter(o => activeStatuses.has(o.status));

  if (orders.length === 0) {
    console.log(`No orders for ${tomorrowStr}; exiting`);
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ skipped: true, reason: 'no-orders', date: tomorrowStr }),
    };
  }

  // 4. Fetch all customers from the PHP backend (to resolve emails by ID)
  let customers;
  try {
    customers = await fetchFromPhp('customers');
  } catch (err) {
    console.error('Failed to fetch customers from PHP backend:', err.message);
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ skipped: true, reason: 'customers-fetch-failed', error: err.message }),
    };
  }
  const customersById = new Map((customers || []).map(c => [c.id, c]));

  // 5. Fetch already-sent reminder logs from Supabase to avoid duplicates
  const orderIdsCsv = orders.map(o => o.id).join(',');
  const logRes = await fetch(
    `${supabaseUrl}/rest/v1/email_log?template_id=eq.collection-reminder&order_id=in.(${orderIdsCsv})`,
    { headers: { 'apikey': serviceKey, 'Authorization': `Bearer ${serviceKey}` } }
  );
  const logJson = await logRes.json();
  const alreadySent = new Set((logJson || []).map(l => l.order_id));

  const fromAddress = process.env.RESEND_FROM_ADDRESS || 'orders@fergbutcher.com';
  const replyTo = process.env.RESEND_REPLY_TO || undefined;

  let sent = 0;
  let skipped = 0;
  let failed = 0;

  for (const order of orders) {
    if (alreadySent.has(order.id)) {
      skipped++;
      continue;
    }
    const customer = customersById.get(order.customerId);
    if (!customer || !customer.email || customer.reminderOptOut) {
      skipped++;
      continue;
    }

    const { subject, body } = populateTemplate(REMINDER_TEMPLATE, order, customer);
    const resendBody = {
      from: fromAddress,
      to: customer.email,
      subject,
      text: body,
      html: buildHtml(body),
    };
    if (replyTo) resendBody.reply_to = replyTo;

    let status = 'sent';
    let messageId = null;
    let errorMsg = null;
    try {
      const r = await fetch(RESEND_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(resendBody),
      });
      const rj = await r.json();
      if (!r.ok) {
        status = 'failed';
        errorMsg = (rj?.message || `HTTP ${r.status}`).slice(0, 500);
      } else {
        messageId = rj?.id || null;
      }
    } catch (err) {
      status = 'failed';
      errorMsg = (err?.message || 'Network error').slice(0, 500);
    }

    // Log to Supabase
    try {
      await fetch(`${supabaseUrl}/rest/v1/email_log`, {
        method: 'POST',
        headers: {
          'apikey': serviceKey,
          'Authorization': `Bearer ${serviceKey}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal',
        },
        body: JSON.stringify({
          order_id: order.id,
          customer_id: order.customerId,
          template_id: 'collection-reminder',
          recipient: customer.email,
          subject,
          status,
          resend_message_id: messageId,
          error: errorMsg,
          sent_by: 'scheduled-job',
        }),
      });
    } catch {
      // non-critical
    }

    if (status === 'sent') sent++; else failed++;
  }

  console.log(`Reminders for ${tomorrowStr}: sent=${sent} skipped=${skipped} failed=${failed}`);
  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      date: tomorrowStr,
      sent, skipped, failed,
      total: orders.length,
    }),
  };
};
