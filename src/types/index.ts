export interface Customer {
  id: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone: string;
  company?: string;
  notes?: string;
  reminderOptOut?: boolean;
  createdAt: string;
}

export interface Product {
  id: string;
  description: string;
  quantity: number;
  unit: string;
}

export interface OrderItem {
  id: string;
  description: string;
  quantity: number;
  unit: string;
}

export interface ChristmasProduct {
  id: string;
  name: string;
  unit: string;
  description?: string;
}

export interface ChristmasOrderItem extends OrderItem {
  isChristmasProduct: boolean;
  christmasProductId?: string;
}

export interface Order {
  id: string;
  customerId: string;
  customer?: Customer;
  items: OrderItem[] | ChristmasOrderItem[];
  orderType: 'standard' | 'christmas';
  collectionDate: string | null;
  collectionTime?: string;
  additionalNotes?: string;
  status: 'pending' | 'confirmed' | 'prepared' | 'collected' | 'cancelled';
  isRecurring?: boolean;
  recurrencePattern?: 'weekly' | 'fortnightly' | null;
  recurrenceEndDate?: string | null;
  parentOrderId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StaffNote {
  id: string;
  orderId: string;
  staffName: string;
  timestamp: string;
  content: string;
}

export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  body: string;
}

export type CalendarViewMode = 'day' | 'week' | 'month';

export type ViewType = 'dashboard' | 'checklist' | 'customers' | 'orders' | 'calendar' | 'production' | 'settings';