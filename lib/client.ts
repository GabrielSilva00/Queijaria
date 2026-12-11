export async function post<T = { ok: boolean }>(path: string, payload: unknown = {}): Promise<T> {
  if (document.body.dataset.storage === "json") {
    const { postDemo } = await import("./demo-write");
    return await postDemo(path, payload) as T;
  }
  const response = await fetch("/api/" + path, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error ?? "Não foi possível concluir. Tente novamente.");
  return result;
}

export const messageOf = (error: unknown) => error instanceof Error ? error.message : "Tente novamente.";
