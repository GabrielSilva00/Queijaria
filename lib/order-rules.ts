import type { z } from "zod";
import type { Fulfillment, OrderItem, Payment, Product, Settings } from "./model";
import type { checkoutSchema } from "./validation";

export class StoreError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

export function categorySlug(name: string) {
  const slug = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (!slug) throw new StoreError("Use letras ou números no nome da categoria.");
  return slug;
}

export function priceOrder(input: Pick<z.infer<typeof checkoutSchema>, "lines" | "quote"> & { fulfillment: Fulfillment; payment: Payment }, settings: Settings, products: Product[]) {
  if (!settings.accepting) throw new StoreError(settings.message || "Os pedidos estão indisponíveis.", 409);
  if (input.fulfillment !== "table" && !settings.fulfillment.includes(input.fulfillment)) throw new StoreError("Forma de recebimento indisponível.");
  if (input.payment !== "onsite" && !settings.payments.includes(input.payment)) throw new StoreError("Forma de pagamento indisponível.");

  const byId = new Map(products.map((product) => [product.id, product]));
  const items: OrderItem[] = input.lines.map((line) => {
    const product = byId.get(line.productId);
    const variant = product?.variants.find((option) => option.id === line.variantId);
    if (!product?.active || !product.available || !variant) {
      throw new StoreError("Um item ficou indisponível. Atualize o carrinho antes de continuar.", 409);
    }
    return { ...line, name: product.name, variant: variant.label, unitPrice: variant.price };
  });
  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  if (input.fulfillment !== "table" && subtotal < settings.minimum) throw new StoreError("O subtotal está abaixo do valor mínimo de pedido.");
  const fee = input.fulfillment === "delivery" ? settings.deliveryFee : 0;
  if (input.quote && (input.quote.subtotal !== subtotal || input.quote.fee !== fee)) {
    throw new StoreError("O preço dos produtos ou da entrega mudou. Recarregue a página e confira o novo total.", 409);
  }
  return { items, subtotal, fee, total: subtotal + fee };
}
