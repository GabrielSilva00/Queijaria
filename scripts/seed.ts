import { randomUUID } from "node:crypto";
import { closeDatabase, transaction } from "../lib/db";
import { type OrderItem, type Settings, type Status, type Variant } from "../lib/model";
import { hashPassword } from "../lib/password";
import { hashToken } from "../lib/store";

const settings: Settings = {
  name: "Queijaria DalBello", logo: "", phone: "(18) 99707-4399", whatsapp: "5518997074399",
  address: "Rua da Serra, 120 · endereço demonstrativo", hours: "08h às 17h · dias a confirmar",
  maps: "https://maps.app.goo.gl/2Th6tD7BFa7nbthV6", instagram: "",
  story: "Na seleção DalBello Jersey, os queijos dividem espaço com leite, iogurtes, coalhadas, doce de leite e geleias. Escolha pelo tipo de produto e descubra combinações para a sua mesa.",
  demo: true, accepting: true, message: "", fulfillment: ["pickup", "delivery"], payments: ["pix", "cash", "card"],
  deliveryFee: 900, minimum: 0, pixInstructions: "Pix demonstrativo. Nenhuma transferência deve ser feita.",
};

const categories = [
  ["Queijos", "queijos"], ["Leite e iogurtes", "leite-e-iogurtes"],
  ["Doces e geleias", "doces-e-geleias"], ["Coalhadas", "coalhadas"],
];
const listings = [
  ["Parmesão Jovem Korina", "Massa firme e sabor delicado. Experimente em lascas ou ralado na hora.", 0, "korina", "250 g", 3290, true],
  ["Queijo Nozinho", "Muçarela em nós, com textura macia. Sirva pura ou com azeite e ervas.", 0, "nozinho", "200 g", 2190, true],
  ["Doce de Leite", "Cremoso, com notas de caramelo. Vai bem com queijo fresco e torradas.", 2, "doce", "350 g", 2690, true],
  ["Queijo Frescal", "Massa branca, macia e úmida, com sabor suave.", 0, "frescal", "400 g", 2490, false],
  ["Parmesão Premium", "Queijo de massa firme, com sabor mais intenso.", 0, "korina", "250 g", 4290, false],
  ["Meia Cura Poesia", "Queijo de média maturação, para fatiar e servir à mesa.", 0, "korina", "400 g", 3690, false],
  ["Leite A2A2 Pasteurizado", "Leite pasteurizado para servir gelado ou usar em receitas.", 1, "leite", "1 L", 1190, false],
  ["Iogurte Natural", "Iogurte de sabor suave para combinar com frutas ou geleia.", 1, "leite", "500 g", 1590, false],
  ["Iogurtes Saborizados", "Iogurte cremoso. Os sabores disponíveis são demonstrativos.", 1, "leite", "Morango · 300 ml", 1090, false],
  ["Coalhadas", "Coalhada para servir com pão, torradas ou azeite.", 3, "geleia", "200 g", 2690, false],
  ["Geleias Bernadete", "Geleia de frutas para acompanhar queijos e pães.", 2, "geleia", "220 g", 2390, false],
  ["Kit Queijo e Geleia", "Combinação demonstrativa de queijo selecionado e geleia.", 0, "geleia", "1 kit", 5490, false],
] as const;
const people = ["Ana da Silva", "Bruno dos Santos", "Clara Martins", "Daniel Almeida", "Elisa Rocha", "Felipe Costa", "Gabriela Lima", "Hugo Pereira"];
const orderStatuses: Status[] = ["received", "confirmed", "preparing", "ready", "out", "completed", "cancelled", "completed"];
const journeys: Record<Status, Status[]> = {
  received: ["received"], confirmed: ["received", "confirmed"], preparing: ["received", "confirmed", "preparing"],
  ready: ["received", "confirmed", "preparing", "ready"], out: ["received", "confirmed", "preparing", "out"],
  completed: ["received", "confirmed", "preparing", "ready", "completed"], cancelled: ["received", "cancelled"],
};

async function main() {
  if (process.env.DEMO_SEED !== "1") throw new Error("Defina DEMO_SEED=1 em um banco exclusivo de demonstração.");
  const password = await hashPassword("DalBello!Visita-2026#Cafe");
  await transaction(async (db) => {
    const marker = await db.query("SELECT id FROM settings LIMIT 1");
    if (marker.rows.length) {
      console.log("O banco já tem configuração. Seed preservado.");
      return;
    }
    const existing = await db.query("SELECT id FROM admins UNION ALL SELECT id FROM products UNION ALL SELECT id FROM orders LIMIT 1");
    if (existing.rows.length) throw new Error("Use um banco vazio para a demonstração.");
    await db.query("INSERT INTO settings (value) VALUES ($1)", [JSON.stringify(settings)]);
    const categoryIds = categories.map(() => randomUUID());
    for (const [index, [name, slug]] of categories.entries()) {
      await db.query("INSERT INTO categories VALUES ($1,$2,$3)", [categoryIds[index], name, slug]);
    }
    const orderItems: OrderItem[] = [];
    for (const [index, [name, description, category, image, label, price, featured]] of listings.entries()) {
      const id = randomUUID();
      const variantId = randomUUID();
      const variants: Variant[] = [{ id: variantId, label, price }];
      if (index === 0) variants.push({ id: randomUUID(), label: "500 g", price: 5990 });
      if (index === 8) variants.push({ id: randomUUID(), label: "Coco · 300 ml", price: 1090 });
      await db.query("INSERT INTO products VALUES ($1,$2,$3,$4,$5,true,$6,$7,true,$8)",
        [id, categoryIds[category], name, description, "/images/" + image + ".webp", index !== 11, featured, JSON.stringify(variants)]);
      orderItems.push({ productId: id, variantId, name, variant: label, unitPrice: price, quantity: 1, notes: "" });
    }
    for (const [index, status] of orderStatuses.entries()) {
      const delivery = status === "out";
      const items = [{ ...orderItems[index], quantity: index % 3 + 1 }, orderItems[(index + 2) % 10]];
      const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
      const fee = delivery ? settings.deliveryFee : 0;
      const created = new Date();
      const history = journeys[status].map((step) => ({ status: step, at: created.toISOString() }));
      await db.query(`INSERT INTO orders
         (id,token_hash,created_at,demo,status,customer,fulfillment,address,payment,items,notes,subtotal,fee,total,history)
         VALUES ($1,$2,$3,true,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [randomUUID(), hashToken(randomUUID()), created, status, JSON.stringify({ name: people[index], phone: "00000000000" }),
        delivery ? "delivery" : "pickup", delivery ? JSON.stringify({ postalCode: "00000000", street: "Rua da Serra", number: "20", district: "Bairro demonstrativo" }) : null,
        settings.payments[index % settings.payments.length], JSON.stringify(items), index === 2 ? "Separar em duas embalagens." : "",
        subtotal, fee, subtotal + fee, JSON.stringify(history)]);
    }
    await db.query("INSERT INTO admins (id,email,password_hash,demo) VALUES ($1,$2,$3,true)",
      [randomUUID(), "demo@dalbello.example", password]);
    console.log("12 produtos, 8 pedidos e 1 administrador de demonstração cadastrados.");
  });
}
main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(closeDatabase);
