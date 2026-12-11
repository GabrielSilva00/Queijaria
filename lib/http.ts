import { z } from "zod";
import { StoreError } from "./store";

export async function parseBody<T>(request: Request, schema: z.ZodType<T>) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new StoreError("Envie dados em JSON.", 415);
  const reader = request.body?.getReader();
  if (!reader) throw new StoreError("Informe os dados da operação.");
  const parts: Uint8Array[] = [];
  let bytes = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 64 * 1024) {
        await reader.cancel();
        throw new StoreError("Os dados excedem o tamanho permitido.", 413);
      }
      parts.push(value);
    }
    return schema.parse(JSON.parse(Buffer.concat(parts).toString("utf8")));
  } catch (error) {
    if (error instanceof SyntaxError) throw new StoreError("Os dados enviados são inválidos.");
    throw error;
  }
}

export function assertOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (request.headers.get("sec-fetch-site") === "cross-site") throw new StoreError("Origem inválida.", 403);
  if (!origin) return;
  const host = request.headers.get("host");
  const expected = process.env.SITE_URL ? new URL(process.env.SITE_URL).origin : null;
  try {
    if (origin === expected || new URL(origin).host === host) return;
  } catch {
    throw new StoreError("Origem inválida.", 403);
  }
  throw new StoreError("Origem inválida.", 403);
}

export function errorResponse(error: unknown) {
  if (error instanceof z.ZodError) {
    const issue = error.issues[0];
    return Response.json({ error: issue?.message ?? "Confira os dados enviados.", field: issue?.path.join(".") }, { status: 400 });
  }
  if (error instanceof StoreError) return Response.json({ error: error.message }, { status: error.status });
  console.error("Falha na operação", error instanceof Error ? error.name : typeof error);
  return Response.json({ error: "Não foi possível concluir a operação. Tente novamente." }, { status: 500 });
}
