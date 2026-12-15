// netlify/functions/item-groups.js
// Proxy for Production List name groupings stored in Supabase
// (table: item_name_groups). Never touches orders.
//
// Routes (via ?action=):
//   GET    ?action=list                     → all groupings
//   POST   ?action=group     { target, sources[] } → count sources under target
//   POST   ?action=distinct  { a, b }       → mark two names as different
//   POST   ?action=rename    { from, to }   → rename a group
//   DELETE ?action=delete&id=X              → remove one grouping row
//   DELETE ?action=ungroup&target=X         → remove a whole group

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const jsonResponse = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', ...corsHeaders },
  body: JSON.stringify(body),
});

const sbHeaders = (serviceKey) => ({
  'apikey': serviceKey,
  'Authorization': `Bearer ${serviceKey}`,
  'Content-Type': 'application/json',
});

const MAX_LEN = 200;
const normalise = (s) => String(s).trim().toLowerCase().replace(/\s+/g, ' ');
const tidy = (s) => String(s).trim().replace(/\s+/g, ' ');
const validName = (s) => typeof s === 'string' && tidy(s).length > 0 && tidy(s).length <= MAX_LEN;
const inList = (names) => `(${names.map((n) => `"${n.replace(/["\\]/g, '\\$&')}"`).join(',')})`;

async function sb(url, options) {
  const res = await fetch(url, options);
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = null; }
  if (!res.ok) throw new Error(json?.message || `Supabase error ${res.status}`);
  return json;
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers: corsHeaders, body: '' };
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return jsonResponse(500, { error: 'Supabase env vars not configured' });
  }

  const params = event.queryStringParameters || {};
  const action = params.action || '';
  const table = `${supabaseUrl}/rest/v1/item_name_groups`;
  const headers = sbHeaders(serviceKey);

  let body = {};
  if (event.httpMethod === 'POST') {
    try { body = JSON.parse(event.body || '{}'); } catch { return jsonResponse(400, { error: 'Invalid JSON' }); }
  }

  try {
    if (action === 'list' && event.httpMethod === 'GET') {
      const rows = await sb(`${table}?select=id,kind,source_name,target_name,created_at&order=created_at.asc&limit=1000`, { headers });
      return jsonResponse(200, { groups: rows || [] });
    }

    if (action === 'group' && event.httpMethod === 'POST') {
      const { target, sources } = body;
      if (!validName(target) || !Array.isArray(sources) || sources.length === 0 || sources.length > 50 || !sources.every(validName)) {
        return jsonResponse(400, { error: 'A group name and 1-50 item names are required' });
      }
      const display = tidy(target);
      const names = [...new Set(sources.map(normalise))];
      await sb(`${table}?kind=eq.alias&source_name=in.${encodeURIComponent(inList(names))}`, { method: 'DELETE', headers });
      const rows = names.map((source_name) => ({ kind: 'alias', source_name, target_name: display }));
      await sb(table, { method: 'POST', headers: { ...headers, Prefer: 'return=minimal' }, body: JSON.stringify(rows) });
      return jsonResponse(200, { success: true });
    }

    if (action === 'distinct' && event.httpMethod === 'POST') {
      const { a, b } = body;
      if (!validName(a) || !validName(b) || normalise(a) === normalise(b)) {
        return jsonResponse(400, { error: 'Two different item names are required' });
      }
      const [first, second] = [normalise(a), normalise(b)].sort();
      const existing = await sb(`${table}?kind=eq.distinct&source_name=eq.${encodeURIComponent(first)}&target_name=eq.${encodeURIComponent(second)}&select=id&limit=1`, { headers });
      if (!existing || existing.length === 0) {
        await sb(table, {
          method: 'POST',
          headers: { ...headers, Prefer: 'return=minimal' },
          body: JSON.stringify({ kind: 'distinct', source_name: first, target_name: second }),
        });
      }
      return jsonResponse(200, { success: true });
    }

    if (action === 'rename' && event.httpMethod === 'POST') {
      const { from, to } = body;
      if (!validName(from) || !validName(to)) return jsonResponse(400, { error: 'Old and new names are required' });
      await sb(`${table}?kind=eq.alias&target_name=eq.${encodeURIComponent(from)}`, {
        method: 'PATCH',
        headers: { ...headers, Prefer: 'return=minimal' },
        body: JSON.stringify({ target_name: tidy(to), updated_at: new Date().toISOString() }),
      });
      return jsonResponse(200, { success: true });
    }

    if (action === 'delete' && event.httpMethod === 'DELETE') {
      if (!params.id || !/^[0-9a-f-]{36}$/i.test(params.id)) return jsonResponse(400, { error: 'id required' });
      await sb(`${table}?id=eq.${params.id}`, { method: 'DELETE', headers });
      return jsonResponse(200, { success: true });
    }

    if (action === 'ungroup' && event.httpMethod === 'DELETE') {
      if (!validName(params.target || '')) return jsonResponse(400, { error: 'target required' });
      await sb(`${table}?kind=eq.alias&target_name=eq.${encodeURIComponent(params.target)}`, { method: 'DELETE', headers });
      return jsonResponse(200, { success: true });
    }

    return jsonResponse(400, { error: 'Unknown action' });
  } catch (err) {
    console.error('item-groups error:', err);
    return jsonResponse(502, { error: 'Could not reach the groupings store. Please try again.' });
  }
};
