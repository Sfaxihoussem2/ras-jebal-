export const ORDER_STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

const FLOW: OrderStatus[] = ["pending", "confirmed", "processing", "shipped", "delivered"];

/** États suivants possibles : l'étape d'après, ou l'annulation tant que la commande n'est pas livrée. */
export function nextStatuses(status: OrderStatus): OrderStatus[] {
  if (status === "delivered" || status === "cancelled") return [];
  return [FLOW[FLOW.indexOf(status) + 1], "cancelled"];
}
