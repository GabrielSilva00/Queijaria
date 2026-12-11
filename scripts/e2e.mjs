import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright-core";

const base = process.env.E2E_BASE_URL;
if (!base || !["127.0.0.1", "localhost"].includes(new URL(base).hostname)) {
  throw new Error("Defina E2E_BASE_URL para uma instância local exclusiva de demonstração.");
}
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const email = "demo@dalbello.example";
const password = "DalBello!Visita-2026#Cafe";
const productName = "Parmesão Jovem Korina";
const suffix = randomUUID().slice(0, 8);
const categoryName = "Categoria de teste " + suffix;
const temporaryProduct = "Produto de teste " + suffix;
const clientName = "Cliente de Teste Automatizado " + suffix;
const visible = (locator) => locator.waitFor({ state: "visible" });

try {
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const customer = await mobile.newPage();
  customer.setDefaultTimeout(12_000);
  await customer.goto(base);
  await visible(customer.getByText("Ambiente de demonstração"));
  const local = await customer.locator("body").getAttribute("data-storage") === "json";
  assert.ok(await customer.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await customer.getByRole("button", { name: "Abrir menu" }).click();
  await customer.getByRole("navigation", { name: "Navegação principal" }).getByRole("link", { name: "Catálogo" }).click();
  await customer.getByRole("button", { name: "Queijos", exact: true }).click();
  await customer.getByRole("searchbox").fill("korina");
  await visible(customer.getByText("1 produto", { exact: true }));
  await customer.getByRole("button", { name: "Configurar " + productName }).click();
  await customer.getByLabel("Peso ou opção").selectOption({ label: "500 g · R$ 59,90" });
  await customer.getByRole("button", { name: "Aumentar quantidade" }).click();
  await customer.getByRole("button", { name: /Adicionar.*119,80/ }).click();
  await customer.reload();
  await customer.getByRole("button", { name: "Carrinho, 2 itens" }).click();
  await visible(customer.getByText("R$ 119,80", { exact: true }).first());
  await customer.getByRole("dialog", { name: "Seu carrinho" }).getByRole("combobox").selectOption({ label: "250 g · R$ 32,90" });
  await customer.getByRole("button", { name: "Diminuir quantidade" }).click();
  await customer.getByRole("link", { name: "Finalizar pedido" }).click();
  await customer.getByLabel("Nome completo").fill(clientName);
  await customer.getByLabel("Telefone ou WhatsApp").fill("00000000000");
  await customer.getByRole("button", { name: "Continuar" }).click();
  await customer.getByRole("radio", { name: /Entrega/ }).check();
  await customer.getByLabel("CEP").fill("00000-000");
  await customer.getByLabel("Rua").fill("Rua de Teste");
  await customer.getByLabel("Número").fill("10");
  await customer.getByLabel("Bairro").fill("Bairro de Teste");
  await customer.getByRole("button", { name: "Continuar" }).click();
  await customer.getByRole("radio", { name: "Pix" }).check();
  await visible(customer.getByText("R$ 41,90", { exact: true }));
  await customer.getByRole("button", { name: "Enviar pedido" }).click();
  await customer.waitForURL("**/acompanhar/*");
  await visible(customer.getByText("Recebido", { exact: true }).first());
  await visible(customer.getByText(/Pix demonstrativo/));
  const reference = (await customer.getByRole("heading", { level: 1 }).textContent()).match(/#\d+/)[0];

  const office = local ? mobile : await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const admin = await office.newPage();
  await admin.setViewportSize({ width: 1440, height: 900 });
  admin.setDefaultTimeout(12_000);
  const denied = await admin.request.post(base + "/api/admin/status", { data: {} });
  assert.equal(denied.status(), local ? 503 : 401);
  await admin.goto(base);
  await admin.getByRole("navigation", { name: "Navegação principal" }).getByRole("link", { name: "Painel administrativo" }).click();
  if (!local) {
    const access = admin.getByRole("dialog", { name: "Acesso administrativo" });
    await visible(access);
    await access.getByLabel("E-mail").fill(email);
    await access.getByLabel("Senha").fill(password);
    await access.getByRole("button", { name: "Entrar" }).click();
  }
  await visible(admin.getByRole("heading", { name: "Visão geral" }));
  await admin.getByRole("link", { name: "Pedidos", exact: true }).click();
  await admin.getByRole("searchbox").fill(clientName);
  await admin.getByRole("button", { name: reference }).click();
  await visible(admin.getByText("Rua de Teste, 10 · Bairro de Teste · CEP 00000000"));
  await admin.getByRole("button", { name: "Confirmado", exact: true }).click();
  await visible(admin.getByText("Status atualizado."));
  if (!local) await customer.getByRole("button", { name: "Atualizar status" }).click();
  await visible(customer.getByText("Confirmado", { exact: true }).first());

  await admin.getByRole("button", { name: "Fechar", exact: true }).click();
  await admin.getByRole("link", { name: "Categorias" }).click();
  await admin.getByRole("button", { name: "Nova categoria" }).click();
  await admin.getByLabel("Nome", { exact: true }).fill(categoryName);
  await admin.getByRole("button", { name: "Salvar categoria" }).click();
  await visible(admin.getByText(categoryName, { exact: true }));
  await admin.getByRole("link", { name: "Produtos" }).click();
  await admin.getByRole("button", { name: "Novo produto" }).click();
  await admin.getByLabel("Nome", { exact: true }).fill(temporaryProduct);
  await admin.getByRole("dialog", { name: "Novo produto" }).getByRole("combobox").selectOption({ label: categoryName });
  await admin.getByLabel("Descrição").fill("Produto fictício para exercitar o formulário.");
  await admin.getByLabel("Variação", { exact: true }).fill("250 g");
  await admin.getByLabel("Preço (R$)").fill("11,23");
  await admin.getByRole("button", { name: "Salvar produto" }).click();
  await admin.getByRole("button", { name: "Editar " + temporaryProduct }).click();
  await admin.getByLabel("Disponível para pedidos").uncheck();
  await admin.getByRole("button", { name: "Salvar produto" }).click();
  await visible(admin.getByRole("row").filter({ hasText: temporaryProduct }).getByText("Indisponível", { exact: true }));
  await admin.getByRole("button", { name: "Editar " + temporaryProduct }).click();
  await admin.getByRole("button", { name: "Excluir", exact: true }).click();
  await admin.getByRole("button", { name: "Confirmar exclusão" }).click();
  await admin.getByText(temporaryProduct, { exact: true }).waitFor({ state: "hidden" });

  await admin.getByRole("link", { name: "Categorias" }).click();
  await admin.getByRole("button", { name: "Editar " + categoryName }).click();
  await admin.getByRole("button", { name: "Excluir", exact: true }).click();
  await admin.getByRole("button", { name: "Confirmar exclusão" }).click();
  await admin.getByText(categoryName, { exact: true }).waitFor({ state: "hidden" });
  await admin.getByRole("link", { name: "Relatórios" }).click();
  await visible(admin.getByRole("heading", { name: "Produtos mais vendidos" }));
  await admin.getByRole("button", { name: "Filtrar período" }).click();
  await visible(admin.getByRole("heading", { name: "Vendas por dia" }));
  await admin.getByRole("link", { name: "Configurações" }).click();
  await admin.getByLabel("Taxa fixa de entrega (R$)").fill("10,00");
  await admin.getByRole("button", { name: "Salvar configurações" }).click();
  await visible(admin.getByText("Configurações salvas."));
  if (local) {
    await customer.reload();
    await visible(customer.getByText("Confirmado", { exact: true }).first());
    const otherBrowser = await browser.newContext();
    const unrelated = await otherBrowser.newPage();
    await unrelated.goto(customer.url());
    await visible(unrelated.getByRole("heading", { name: "Pedido neste navegador" }));
    await otherBrowser.close();
  } else {
    await admin.getByRole("button", { name: "Sair" }).click();
    await admin.waitForURL(new URL("/", base).href);
  }

  console.log("Fluxo E2E aprovado: catálogo mobile, carrinho, checkout, acompanhamento, acesso administrativo, status, produtos, categorias, relatórios e configurações.");
} finally {
  await browser.close();
}
