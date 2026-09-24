// Single source of truth for order-status logic on the frontend.
// Mirrors the canonical transition table enforced by the backend
// (BackendAdminweb) — this file must only ever OFFER actions the
// server will accept; the server remains the final authority.

export type OrderStatus =
  | 'created'
  | 'pending_store_acceptance'
  | 'accepted_by_store'
  | 'rejected_by_store'
  | 'preparing'
  | 'ready_for_pickup'
  | 'rider_assigned'
  | 'picked_up'
  | 'on_the_way'
  | 'delivered'
  | 'cancelled'
  | 'failed_delivery'
  | 'returned_to_store';

export type OrderActorRole = 'admin' | 'merchant' | 'rider';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  created: 'Recibido',
  pending_store_acceptance: 'Esperando confirmación',
  accepted_by_store: 'Aceptado',
  rejected_by_store: 'Rechazado por la tienda',
  preparing: 'En preparación',
  ready_for_pickup: 'Listo para recoger',
  rider_assigned: 'Repartidor asignado',
  picked_up: 'Recogido',
  on_the_way: 'En camino',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
  failed_delivery: 'Entrega fallida',
  returned_to_store: 'Devuelto a tienda',
};

// Short labels for action buttons/menu items (where the target status
// alone wouldn't read naturally as a call to action).
export const ORDER_STATUS_ACTION_LABELS: Partial<Record<OrderStatus, string>> = {
  accepted_by_store: 'Aceptar',
  rejected_by_store: 'Rechazar',
  preparing: 'Empezar preparación',
  ready_for_pickup: 'Marcar listo',
  picked_up: 'Recogí el pedido',
  on_the_way: 'En camino',
  delivered: 'Marcar entregado',
  cancelled: 'Cancelar',
  failed_delivery: 'No se pudo entregar',
  returned_to_store: 'Devolver a tienda',
};

export const ORDER_STATUS_BADGE_CLASS: Record<OrderStatus, string> = {
  created: 'status-neutral',
  pending_store_acceptance: 'status-waiting',
  accepted_by_store: 'status-accepted',
  rejected_by_store: 'status-danger',
  preparing: 'status-preparing',
  ready_for_pickup: 'status-ready',
  rider_assigned: 'status-assigned',
  picked_up: 'status-transit',
  on_the_way: 'status-transit',
  delivered: 'status-success',
  cancelled: 'status-danger',
  failed_delivery: 'status-danger-alt',
  returned_to_store: 'status-returned',
};

interface TransitionRow {
  from: OrderStatus;
  to: OrderStatus;
  actor: OrderActorRole | 'customer' | 'admin-only' | 'system';
}

// One row per (from, to) pair. "admin-only" means only the admin can
// perform it directly (it's not a self-service action for that actor);
// admin performing any row below is handled separately (admin can do
// every row here, it never reopens a terminal state).
export const ORDER_TRANSITIONS: TransitionRow[] = [
  { from: 'created', to: 'pending_store_acceptance', actor: 'system' },
  { from: 'pending_store_acceptance', to: 'accepted_by_store', actor: 'merchant' },
  { from: 'pending_store_acceptance', to: 'rejected_by_store', actor: 'merchant' },
  { from: 'pending_store_acceptance', to: 'cancelled', actor: 'customer' },
  { from: 'accepted_by_store', to: 'preparing', actor: 'merchant' },
  { from: 'accepted_by_store', to: 'cancelled', actor: 'merchant' },
  { from: 'preparing', to: 'ready_for_pickup', actor: 'merchant' },
  { from: 'preparing', to: 'cancelled', actor: 'merchant' },
  { from: 'ready_for_pickup', to: 'rider_assigned', actor: 'rider' },
  { from: 'ready_for_pickup', to: 'cancelled', actor: 'admin-only' },
  { from: 'rider_assigned', to: 'picked_up', actor: 'rider' },
  { from: 'rider_assigned', to: 'ready_for_pickup', actor: 'rider' },
  { from: 'rider_assigned', to: 'cancelled', actor: 'admin-only' },
  { from: 'picked_up', to: 'on_the_way', actor: 'rider' },
  { from: 'on_the_way', to: 'delivered', actor: 'rider' },
  { from: 'on_the_way', to: 'failed_delivery', actor: 'rider' },
  { from: 'on_the_way', to: 'returned_to_store', actor: 'rider' },
  { from: 'failed_delivery', to: 'on_the_way', actor: 'rider' },
  { from: 'failed_delivery', to: 'returned_to_store', actor: 'rider' },
];

const TERMINAL_STATUSES: ReadonlySet<OrderStatus> = new Set([
  'delivered',
  'rejected_by_store',
  'cancelled',
  'returned_to_store',
]);

export const isTerminal = (status: OrderStatus | string): boolean =>
  TERMINAL_STATUSES.has(status as OrderStatus);

/**
 * Returns the statuses that `role` may move `current` to, mirroring the
 * canonical transition table.
 *
 * - admin: every row for `current`, EXCEPT rider_assigned (that transition
 *   only happens through the assign-rider endpoint, never the status one).
 * - merchant / rider: only rows whose actor matches that role.
 */
export const allowedNextStatuses = (
  current: OrderStatus | string,
  role: OrderActorRole
): OrderStatus[] => {
  if (isTerminal(current)) return [];

  const rows = ORDER_TRANSITIONS.filter((row) => row.from === current);

  if (role === 'admin') {
    return rows
      .filter((row) => row.actor !== 'system' && row.to !== 'rider_assigned')
      .map((row) => row.to);
  }

  if (role === 'merchant') {
    return rows.filter((row) => row.actor === 'merchant').map((row) => row.to);
  }

  // rider
  return rows.filter((row) => row.actor === 'rider').map((row) => row.to);
};
