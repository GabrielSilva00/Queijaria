import { z } from "zod";
import { digits } from "./model";

const string = (max: number) => z.string().trim().max(max);
const required = (max: number) => string(max).min(1, "Preencha este campo.");
const external = string(500).refine((value) => {
  if (!value) return true;
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}, "Use um link HTTPS.");
const image = string(500).refine((value) => {
  if (!value || /^\/images\/[\w.-]+$/.test(value)) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && (url.hostname === "res.cloudinary.com" ||
      (url.hostname.endsWith(".supabase.co") && url.pathname.startsWith("/storage/v1/object/public/")));
  } catch { return false; }
}, "Use uma imagem do Cloudinary, Supabase Storage ou /images/.");
export const priceSchema = z.number().int().min(0).max(1_000_000);
export const fulfillmentSchema = z.enum(["pickup", "delivery"]);
export const paymentSchema = z.enum(["pix", "cash", "card"]);
export const statusSchema = z.enum(["received", "confirmed", "preparing", "ready", "out", "completed", "cancelled"]);
export const lineSchema = z.object({
  productId: z.uuid(), variantId: z.uuid(), quantity: z.number().int().min(1).max(99), notes: string(200),
});
export const customerSchema = z.object({
  name: required(100).min(3, "Informe seu nome completo."),
  phone: required(24).transform(digits).refine((value) => /^(?:55)?\d{10,11}$/.test(value), "Informe um telefone com DDD."),
  email: z.union([z.literal(""), z.email().max(150)]).optional(),
});
export const addressSchema = z.object({
  postalCode: required(10).transform(digits).refine((value) => value.length === 8, "Informe um CEP válido."),
  street: required(120), number: required(20), district: required(80),
  extra: string(100).optional(), reference: string(140).optional(),
});
const orderInput = z.object({
  requestKey: z.uuid(),
  lines: z.array(lineSchema).min(1, "Adicione um produto ao carrinho.").max(40),
  notes: string(500),
  quote: z.object({ subtotal: z.number().int().nonnegative(), fee: priceSchema }).optional(),
});
export const tableGuestNameSchema = required(100).min(2, "Informe o nome do cliente.").transform((name) => name.replace(/\s+/g, " "));
export const tableOrderSchema = orderInput.extend({ code: z.uuid(), guestName: tableGuestNameSchema });
export const waiterOrderSchema = orderInput.extend({
  tableId: z.uuid(), visitId: z.uuid().nullable(), guestName: tableGuestNameSchema, guestMode: z.enum(["existing", "new"]),
});
export const closeVisitSchema = z.object({ id: z.uuid(), visitId: z.uuid() });
export const serviceTableSchema = z.object({
  id: z.uuid().optional(), number: z.number().int().min(1).max(999), active: z.boolean(),
  tablet: z.boolean(), rotate: z.enum(["table", "tablet"]).optional(),
});
export const checkoutSchema = orderInput.extend({
  customer: customerSchema,
  fulfillment: fulfillmentSchema,
  payment: paymentSchema,
  address: addressSchema.optional(),
}).refine((value) => value.fulfillment !== "delivery" || value.address, { path: ["address"], message: "Informe o endereço de entrega." });
export const productSchema = z.object({
  categoryId: z.uuid(), name: required(100), description: required(600), image,
  active: z.boolean(), available: z.boolean(), featured: z.boolean(), demo: z.boolean(),
  variants: z.array(z.object({ id: z.uuid(), label: required(80), price: priceSchema })).min(1).max(20)
    .refine((variants) => new Set(variants.map((variant) => variant.id)).size === variants.length, "Variações duplicadas."),
});
export const categorySchema = z.object({ name: required(60) });
export const settingsSchema = z.object({
  name: required(100), logo: image, phone: string(30), whatsapp: string(30).refine((value) => !value || /^(?:55)?\d{10,11}$/.test(digits(value)), "Informe um WhatsApp válido."),
  address: string(300), hours: string(300), maps: external, instagram: external, story: string(1800),
  demo: z.boolean(), accepting: z.boolean(), message: string(300), fulfillment: z.array(fulfillmentSchema).min(1).max(2),
  payments: z.array(paymentSchema).min(1).max(3), deliveryFee: priceSchema, minimum: priceSchema, pixInstructions: string(500),
});
export const loginSchema = z.object({ email: z.email().max(150).transform((value) => value.toLowerCase()), password: z.string().min(1).max(200) });
