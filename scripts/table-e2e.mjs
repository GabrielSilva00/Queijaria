import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const base = process.env.E2E_BASE_URL;
if (!base || !["127.0.0.1", "localhost"].includes(new URL(base).hostname)) {
  throw new Error("Defina E2E_BASE_URL para uma instância local descartável.");
}
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  const staff = await browser.newContext();
  const admin = await staff.newPage();
  admin.setDefaultTimeout(15000);
  await admin.goto(base + "/admin?tab=mesas");
  const json = await admin.locator("body").getAttribute("data-storage") === "json";
  if (!json) {
    const login = admin.getByRole("dialog", { name: "Acesso administrativo" });
    await login.getByLabel("E-mail").fill("demo@dalbello.example");
    await login.getByLabel("Senha").fill("DalBello!Visita-2026#Cafe");
    await login.getByRole("button", { name: "Entrar" }).click();
    await admin.getByRole("link", { name: "Mesas", exact: true }).click();
  }
  await admin.getByRole("button", { name: "Cadastrar mesa" }).click();
  await admin.getByLabel("Número da mesa").fill("41");
  await admin.getByLabel("Habilitar link de vinculação do tablet").check();
  await admin.getByRole("button", { name: "Salvar mesa" }).click();
  await admin.getByRole("button", { name: "Configurar mesa 41" }).click();
  const table = admin.getByRole("dialog", { name: "Mesa 41" });
  await table.getByRole("button", { name: "Gerar QR Code" }).click();
  const qr = table.getByRole("img", { name: "QR Code da mesa 41" });
  await qr.waitFor();
  assert.match(await qr.getAttribute("src"), /^data:image\/png;base64,/);
  assert.equal(await table.getByRole("link", { name: "Baixar QR Code" }).getAttribute("download"), "mesa-41.png");
  const tablePath = await table.getByRole("link", { name: "Abrir cardápio da mesa" }).getAttribute("href");
  const tabletPath = await table.getByRole("link", { name: "Abrir vínculo do tablet" }).getAttribute("href");
  assert.notEqual(tablePath, tabletPath);

  const guest = json ? staff : await browser.newContext();
  const customer = await guest.newPage();
  customer.setDefaultTimeout(15000);
  await customer.setViewportSize({ width: 390, height: 844 });
  await customer.goto(base + tablePath);
  await customer.getByText("Mesa 41", { exact: true }).waitFor();
  assert.ok(await customer.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await customer.getByRole("searchbox").fill("nozinho");
  await customer.getByRole("button", { name: "Adicionar Queijo Nozinho" }).click();
  await customer.getByRole("button", { name: /Revisar pedido/ }).click();
  const cart = customer.getByRole("dialog", { name: "Revisar pedido · Mesa 41" });
  await cart.getByLabel("Observações do pedido").fill("Servir em dois pratos");
  await cart.getByRole("button", { name: "Enviar para a bancada" }).click();
  await customer.getByRole("heading", { name: /Pedido #\d+ enviado/ }).waitFor();
  await customer.getByRole("link", { name: "Acompanhar pedido" }).click();
  await customer.getByText("Recebido", { exact: true }).first().waitFor();

  await admin.goto(base + "/admin?tab=bancada");
  const card = admin.getByRole("article").filter({ has: admin.getByRole("heading", { name: "Mesa 41", exact: true }) });
  await card.getByText("Servir em dois pratos").waitFor();
  await card.getByRole("button", { name: "Confirmado", exact: true }).click();
  await card.getByRole("button", { name: "Em preparação", exact: true }).click();
  await card.getByRole("button", { name: "Pronto para servir", exact: true }).click();
  await card.waitFor({ state: "hidden" });
  await admin.getByRole("link", { name: "Garçons", exact: true }).click();
  await card.getByText("Pronto para servir").waitFor();
  await card.getByRole("button", { name: "Marcar como servido" }).click();
  await card.waitFor({ state: "hidden" });
  if (!json) await customer.getByRole("button", { name: "Atualizar status" }).click();
  await customer.getByText("Concluído", { exact: true }).first().waitFor();

  const tablet = await guest.newPage();
  await tablet.goto(base + tabletPath);
  await tablet.getByText("Mesa 41", { exact: true }).waitFor();
  await tablet.goto(base + "/tablet");
  await tablet.waitForURL(base + tabletPath);
  await tablet.getByRole("heading", { name: "Cardápio da mesa" }).waitFor();
  console.log(json ? "Fluxo de mesa aprovado em JSON local." : "Fluxo de mesa aprovado entre clientes e equipe em contextos separados.");
} finally {
  await browser.close();
}
