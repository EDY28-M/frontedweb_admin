import type { OrderStatus } from '../constants/orderStatus';

type Person = { first_name?: string | null; last_name?: string | null; email?: string | null; phone_e164?: string | null };
type OrderItem = { id: string; item_name_snapshot?: string; catalog_items?: { name: string } | null; qty: number; line_total_amount?: string | number; base_unit_price_amount?: string | number };
type Payment = { id: string; status: string; amount: string | number; payment_methods?: { code: string } | null };

export interface WebOrder {
  id: string;
  order_code: string;
  status: OrderStatus;
  payment_status: string;
  total_amount: number | string;
  created_at: string;
  customer_name_snapshot?: string | null;
  customer_phone_snapshot?: string | null;
  stores?: { name: string } | null;
  users_orders_customer_user_idTousers?: Person | null;
  users_orders_rider_user_idTousers?: Person | null;
  order_items?: OrderItem[];
  payments?: Payment[];
  notes?: string | null;
}

export interface RiderOption {
  id: string;
  user_id: string;
  status: string;
  users?: Person | null;
}
