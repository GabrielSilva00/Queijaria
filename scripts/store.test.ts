import { applySchema } from "./schema";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { closeDatabase } from "../lib/db";
import { categories, changeStatus, checkout, checkoutAtTable, defaultSettings, products, serviceOrders, removeCategory, removeProduct, saveSettings, trackedOrder, writeCategory, writeProduct } from "../lib/store";
import { checkoutSchema, tableOrderSchema, waiterOrderSchema } from "../lib/validation";
import { closeTableVisit, saveTable, serviceTables, serviceTableOverviews, tableAccess } from "../lib/tables";
import { hashPassword, verifyPassword } from "../lib/password";

const productId = randomUUID();
const variantId = randomUUID();
const categoryId = randomUUID();

before(async () => {
  if (!process.env.TEST_DATABASE_URL) {
    delete process.env.DATABASE_URL;
    process.env.LOCAL_DATABASE_PATH = "memory://";
  } else {
    process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  }
  await applySchema();
  await saveSettings({ ...defaultSettings, demo: true, accepting: true, fulfillment: ["pickup", "delivery"], payments: ["pix", "card"], deliveryFee: 900, minimum: 2000 });
  await writeCategory({ name: "Queijos teste " + randomUUID().slice(0, 8) }, categoryId);
  await writeProduct({ name: "Queijo de teste", categoryId, description: "Para o teste", image: "", active: true, available: true,
    featured: false, demo: true, variants: [{ id: variantId, price: 2590, label: "300 g" }] }, productId);
});

after(closeDatabase);

function payload() {
  return {
    requestKey: randomUUID(), customer: { name: "Cliente Fictício", phone: "00000000000" },
    fulfillment: "delivery", payment: "pix", address: { postalCode: "00000-000", street: "Rua Teste", number: "1", district: "Bairro Teste" },
    lines: [{ productId, variantId, quantity: 2, notes: "Separar" }], notes: "", total: 1,
  };
}

test("ignora preços do navegador, calcula entrega no servidor e deduplica reenvios concorrentes", async () => {
  const input = checkoutSchema.parse(payload());
  const [first, second] = await Promise.all([checkout(input), checkout(input)]);
  assert.equal(first.number, second.number);
  const order = await trackedOrder(first.token);
  assert.equal(order?.subtotal, 5180);
  assert.equal(order?.fee, 900);
  assert.equal(order?.total, 6080);
  assert.equal(order?.items[0].variant, "300 g");
  assert.equal(order?.demo, true);
  assert.equal(await trackedOrder(randomUUID()), undefined);
});

test("valida endereço, variação, pagamento e pedido mínimo", async () => {
  const raw = payload();
  assert.equal(checkoutSchema.safeParse({ ...raw, address: undefined }).success, false);
  const input = checkoutSchema.parse(raw);
  await assert.rejects(checkout({ ...input, payment: "cash" }), /pagamento indisponível/);
  await assert.rejects(checkout({ ...input, lines: [{ ...input.lines[0], variantId: randomUUID() }] }), /indisponível/);
  await assert.rejects(checkout({ ...input, quote: { subtotal: 1, fee: 900 } }), /novo total/);
  await saveSettings({ ...defaultSettings, accepting: true, fulfillment: ["delivery"], payments: ["pix"], minimum: 6000 });
  await assert.rejects(checkout(input), /mínimo/);
});

test("preserva o histórico do pedido e bloqueia transições inválidas", async () => {
  await saveSettings({ ...defaultSettings, accepting: true, fulfillment: ["delivery"], payments: ["pix"], deliveryFee: 900 });
  const { token } = await checkout(checkoutSchema.parse(payload()));
  const order = await trackedOrder(token);
  assert.ok(order);
  await assert.rejects(changeStatus(order.id, "out"), /mudou/);
  await changeStatus(order.id, "confirmed");
  await changeStatus(order.id, "preparing");
  await assert.rejects(changeStatus(order.id, "ready"), /mudou/);
  await changeStatus(order.id, "out");
  await changeStatus(order.id, "completed");
  await changeStatus(order.id, "completed");
  assert.deepEqual((await trackedOrder(token))?.history.map((entry) => entry.status), ["received", "confirmed", "preparing", "out", "completed"]);
  await assert.rejects(changeStatus(order.id, "cancelled"), /mudou/);
});

test("pedido da mesa usa o código ativo, deduplica envios e percorre a fila de serviço", async () => {
  const existingNumbers = new Set((await serviceTables()).map((table) => table.number));
  const number = [701, 702, 703, 704, 705].find((item) => !existingNumbers.has(item));
  assert.ok(number);
  await saveTable({ number, active: true, tablet: true });
  const table = (await serviceTables()).find((item) => item.number === number);
  assert.ok(table?.tabletCode);
  assert.equal((await tableAccess(table.code))?.tablet, false);
  assert.equal((await tableAccess(table.tabletCode))?.tablet, true);
  assert.equal(tableOrderSchema.safeParse({ ...payload(), code: table.code }).success, false);
  const input = tableOrderSchema.parse({ ...payload(), code: table.code, guestName: "Ana Souza" });
  const [first, replay] = await Promise.all([checkoutAtTable(input), checkoutAtTable(input)]);
  assert.equal(first.number, replay.number);
  const order = await trackedOrder(first.token);
  assert.ok(order);
  assert.equal(order.tableNumber, number);
  assert.equal(order.fulfillment, "table");
  assert.equal(order.payment, "onsite");
  assert.equal(order.total, 5180);
  assert.deepEqual(order.customer, { name: "Ana Souza", phone: "" });
  const visit = (await serviceTableOverviews()).find((item) => item.id === table.id);
  assert.ok(visit?.visitId);
  const visitId = visit.visitId;
  assert.deepEqual(visit.guestNames, ["Ana Souza"]);
  await assert.rejects(closeTableVisit(table.id, visitId), /pedidos pendentes/);
  assert.ok((await serviceOrders()).some((item) => item.id === order.id));
  await changeStatus(order.id, "confirmed");
  await changeStatus(order.id, "preparing");
  await assert.rejects(changeStatus(order.id, "out"), /mudou/);
  await changeStatus(order.id, "ready");
  await changeStatus(order.id, "completed");
  assert.ok(!(await serviceOrders()).some((item) => item.id === order.id));

  assert.deepEqual((await serviceTableOverviews()).find((item) => item.id === table.id)?.guestNames, ["Ana Souza"]);
  const staff = waiterOrderSchema.parse({ ...payload(), tableId: table.id, visitId, guestName: "Ana Souza", guestMode: "existing" });
  await assert.rejects(checkoutAtTable({ ...staff, guestName: "Outro cliente" }), /não faz parte/);
  const repeat = await checkoutAtTable(staff);
  const other = await checkoutAtTable({ ...staff, requestKey: randomUUID(), guestName: "João", guestMode: "new" });
  for (const token of [repeat.token, other.token]) {
    const placed = await trackedOrder(token);
    assert.equal(placed?.tableVisitId, visitId);
    await changeStatus(placed!.id, "cancelled");
  }
  assert.deepEqual((await serviceTableOverviews()).find((item) => item.id === table.id)?.guestNames, ["Ana Souza", "João"]);
  await closeTableVisit(table.id, visitId);
  const released = (await serviceTableOverviews()).find((item) => item.id === table.id);
  assert.equal(released?.visitId, null);
  assert.deepEqual(released?.guestNames, []);
  await assert.rejects(checkoutAtTable({ ...staff, requestKey: randomUUID() }), /atendimento desta mesa mudou/);

  await saveTable({ id: table.id, number, active: true, tablet: true, rotate: "table" });
  await assert.rejects(checkoutAtTable({ ...input, requestKey: randomUUID() }), /expirou/);
  assert.equal((await tableAccess(table.tabletCode))?.number, number);
  await saveTable({ id: table.id, number, active: false, tablet: true });
  assert.equal(await tableAccess(table.tabletCode), undefined);
  assert.equal((await trackedOrder(first.token))?.status, "completed");
});

test("categorias vinculadas não podem ser excluídas e pedidos preservam itens removidos", async () => {
  const { token } = await checkout(checkoutSchema.parse(payload()));
  await assert.rejects(removeCategory(categoryId), /Mova os produtos/);
  assert.ok((await products()).some((product) => product.id === productId));
  await removeProduct(productId);
  await removeCategory(categoryId);
  assert.ok(!(await categories()).some((category) => category.id === categoryId));
  assert.equal((await trackedOrder(token))?.items[0].name, "Queijo de teste");
});

test("hash de senha tem sal distinto e verifica somente a senha correta", async () => {
  const one = await hashPassword("senha de teste bastante longa");
  const two = await hashPassword("senha de teste bastante longa");
  assert.notEqual(one, two);
  assert.ok(await verifyPassword("senha de teste bastante longa", one));
  assert.equal(await verifyPassword("senha diferente", one), false);
  assert.equal(await verifyPassword("senha diferente"), false);
});
