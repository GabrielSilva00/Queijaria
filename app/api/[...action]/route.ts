import { z } from "zod";
import { currentAdmin, signIn, signOut, takeRateLimit } from "@/lib/auth";
import { usesDemoJson } from "@/lib/storage-mode";
import { assertOrigin, errorResponse, parseBody } from "@/lib/http";
import { closeTableVisit, saveTable } from "@/lib/tables";
import { changeStatus, checkout, checkoutAtTable, removeCategory, removeProduct, saveSettings, StoreError, writeCategory, writeProduct } from "@/lib/store";
import { categorySchema, checkoutSchema, closeVisitSchema, loginSchema, productSchema, settingsSchema, statusSchema, serviceTableSchema, tableOrderSchema, waiterOrderSchema } from "@/lib/validation";

export const runtime = "nodejs";
const idBody = z.object({ id: z.uuid() });

export async function POST(request: Request, context: { params: Promise<{ action: string[] }> }) {
  try {
    assertOrigin(request);
    if (usesDemoJson()) {
      return Response.json({ error: "Nesta demonstração, os dados são salvos no navegador." }, { status: 503 });
    }
    const { action } = await context.params;
    const route = action.join("/");
    if (route === "table-orders") {
      const input = await parseBody(request, tableOrderSchema);
      const ip = request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ?? "local";
      if (!(await takeRateLimit("table-ip:" + ip, 60, 300)) || !(await takeRateLimit("table:" + input.code, 24, 300))) {
        throw new StoreError("Aguarde alguns minutos para enviar outro pedido.", 429);
      }
      return Response.json(await checkoutAtTable(input), { status: 201 });
    }
    if (route === "orders") {
      const input = await parseBody(request, checkoutSchema);
      if (!(await takeRateLimit("checkout:" + input.customer.phone, 20, 900))) throw new StoreError("Aguarde alguns minutos para enviar outro pedido.", 429);
      return Response.json(await checkout(input), { status: 201 });
    }
    if (route === "auth/login") {
      const input = await parseBody(request, loginSchema);
      const ip = request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ?? "local";
      if (!(await takeRateLimit("login-ip:" + ip, 60, 900)) || !(await takeRateLimit("login-email:" + input.email, 12, 900))) {
        throw new StoreError("Muitas tentativas. Aguarde alguns minutos.", 429);
      }
      if (!(await signIn(input.email, input.password))) throw new StoreError("E-mail ou senha inválidos.", 401);
      return Response.json({ ok: true });
    }
    if (!(await currentAdmin())) throw new StoreError("Entre no painel para continuar.", 401);
    switch (route) {
      case "auth/logout":
        await signOut();
        break;
      case "admin/status": {
        const input = await parseBody(request, idBody.extend({ status: statusSchema }));
        await changeStatus(input.id, input.status);
        break;
      }
      case "admin/products": {
        const input = await parseBody(request, productSchema.extend({ id: z.uuid().optional() }));
        await writeProduct(input, input.id);
        break;
      }
      case "admin/products/delete":
        await removeProduct((await parseBody(request, idBody)).id);
        break;
      case "admin/categories": {
        const input = await parseBody(request, categorySchema.extend({ id: z.uuid().optional() }));
        await writeCategory(input, input.id);
        break;
      }
      case "admin/categories/delete":
        await removeCategory((await parseBody(request, idBody)).id);
        break;
      case "admin/table-orders":
        return Response.json(await checkoutAtTable(await parseBody(request, waiterOrderSchema)), { status: 201 });
      case "admin/tables/close-visit": {
        const { id, visitId } = await parseBody(request, closeVisitSchema);
        await closeTableVisit(id, visitId);
        break;
      }
      case "admin/tables":
        await saveTable(await parseBody(request, serviceTableSchema));
        break;
      case "admin/settings":
        await saveSettings(await parseBody(request, settingsSchema));
        break;
      default:
        return Response.json({ error: "Operação não encontrada." }, { status: 404 });
    }
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
