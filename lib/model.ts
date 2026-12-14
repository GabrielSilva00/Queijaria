export const paymentLabels = { pix: "Pix", cash: "Dinheiro", card: "Cartão no recebimento", onsite: "Pagamento no local" } as const;
export const fulfillmentLabels = { pickup: "Retirada na loja", delivery: "Entrega", table: "Consumo na mesa" } as const;
export const statusLabels = {
  received: "Recebido", confirmed: "Confirmado", preparing: "Em preparação",
  ready: "Pronto para retirada", out: "Saiu para entrega", completed: "Concluído", cancelled: "Cancelado",
} as const;

export type Payment = keyof typeof paymentLabels;
export type Fulfillment = keyof typeof fulfillmentLabels;
export type Status = keyof typeof statusLabels;

export type Settings = {
  name: string; logo: string; phone: string; whatsapp: string; address: string; hours: string;
  maps: string; instagram: string; story: string; demo: boolean; accepting: boolean;
  message: string; fulfillment: Exclude<Fulfillment, "table">[]; payments: Exclude<Payment, "onsite">[];
  deliveryFee: number; minimum: number; pixInstructions: string;
};
export type Category = { id: string; name: string; slug: string };
export type Variant = { id: string; label: string; price: number };
export type Product = {
  id: string; categoryId: string; category: string; name: string; description: string;
  image: string; active: boolean; available: boolean; featured: boolean; demo: boolean; variants: Variant[];
};
export type CartLine = { productId: string; variantId: string; quantity: number; notes: string };
export type OrderItem = CartLine & { name: string; variant: string; unitPrice: number };
export type Customer = { name: string; phone: string; email?: string };
export type Address = { postalCode: string; street: string; number: string; district: string; extra?: string; reference?: string };
export type Order = {
  id: string; number: string; createdAt: Date | string; status: Status; demo: boolean;
  customer: Customer; fulfillment: Fulfillment; address: Address | null; payment: Payment; items: OrderItem[];
  notes: string; subtotal: number; fee: number; discount: number; total: number; tableNumber?: number | null; tableVisitId?: string | null;
  history: { status: Status; at: string }[];
};

export const money = (cents: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100);
export const orderNumber = (number: string) => "#" + String(number).padStart(4, "0");
export const localDate = (date = new Date()) => new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(date);
export const dateTime = (date: Date | string) => new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(new Date(date));
export const digits = (s: string) => s.replace(/\D/g, "");
export const whatsappLink = (phone: string, message = "") => {
  const number = digits(phone);
  return "https://wa.me/" + (number.length <= 11 ? "55" : "") + number + (message ? "?text=" + encodeURIComponent(message) : "");
};
export const cartKey = (line: CartLine) => JSON.stringify([line.productId, line.variantId, line.notes]);

export function nextStatuses(status: Status, fulfillment: Fulfillment): Status[] {
  const next: Partial<Record<Status, Status>> = {
    received: "confirmed", confirmed: "preparing", preparing: fulfillment === "delivery" ? "out" : "ready",
    ready: "completed", out: "completed",
  };
  const step = next[status];
  return step ? [step, "cancelled"] : [];
}

export type ServiceTable = { id: string; number: number; active: boolean; code: string; tabletCode: string | null; visitId?: string | null };
export type TableOverview = ServiceTable & { guestNames: string[]; pendingOrders: number };
export type TableAccess = { tableId: string; number: number; code: string; tablet: boolean };

export function resolveTable(tables: ServiceTable[], code: string): TableAccess | undefined {
  const table = tables.find((item) => item.active && (item.code === code || item.tabletCode === code));
  if (table) return { tableId: table.id, number: table.number, code, tablet: table.tabletCode === code };
}

export function statusLabel(status: Status, fulfillment: Fulfillment) {
  return status === "ready" && fulfillment === "table" ? "Pronto para servir" : statusLabels[status];
}
