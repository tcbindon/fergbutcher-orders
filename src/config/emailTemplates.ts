import { EmailTemplate } from '../types';

// Collection Reminder wording must stay in step with netlify/functions/collection-reminders.js,
// which sends the 9am reminders and cannot import this file.
export const EMAIL_TEMPLATES: EmailTemplate[] = [
  {
    id: 'order-received',
    name: 'Order Request Received',
    subject: 'Order Request Received - Fergbutcher',
    body: `Dear {firstName},

Thank you for your order request! We have received your order and will review it shortly.

Order Details:
{orderItems}

Collection Date: {collectionDate}
Collection Time: {collectionTime}

We will confirm your order within 24 hours.

Best regards,
Fergbutcher Team`,
  },
  {
    id: 'order-confirmed',
    name: 'Order Confirmed',
    subject: 'Fergbutcher Order Confirmed',
    body: `Dear {firstName},

Great news! Your below order has been confirmed.

Order Details:
{orderItems}

Collection Date: {collectionDate} Time: {collectionTime}

Please let us know if you would like to make any changes. We look forward to seeing you!

Best regards,
Fergbutcher Team`,
  },
  {
    id: 'collection-reminder',
    name: 'Collection Reminder',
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
  },
];

export const getEmailTemplate = (id: string): EmailTemplate | undefined =>
  EMAIL_TEMPLATES.find(template => template.id === id);
