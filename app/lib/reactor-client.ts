export async function fetchReactorToken(model?: "lingbot"): Promise<string> {
  console.log("[Kataar] fetching Reactor JWT", { model: model ?? "default" });
  const params = new URLSearchParams({ t: String(Date.now()) });
  if (model) params.set("model", model);

  const response = await fetch(`/api/reactor/token?${params.toString()}`, {
    method: "GET",
    cache: "no-store",
  });
  console.log("[Kataar] Reactor JWT response", {
    model: model ?? "default",
    status: response.status,
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as {
      error?: string;
    };
    throw new Error(body.error ?? `Token fetch failed: ${response.status}`);
  }

  const { jwt } = (await response.json()) as { jwt: string };
  await waitUntilTokenIsUsable(jwt);
  console.log("[Kataar] Reactor JWT ready", { model: model ?? "default" });
  return jwt;
}

async function waitUntilTokenIsUsable(jwt: string) {
  const payload = decodeJwtPayload(jwt);
  if (!payload || typeof payload.nbf !== "number") return;

  const nowSeconds = Math.floor(Date.now() / 1000);
  const waitMs = (payload.nbf - nowSeconds + 2) * 1000;
  if (waitMs > 0 && waitMs < 60_000) {
    console.log("[Kataar] waiting for Reactor JWT nbf", { waitMs });
    await new Promise((resolve) => window.setTimeout(resolve, waitMs));
  }
}

function decodeJwtPayload(jwt: string): { nbf?: unknown } | null {
  const [, payload] = jwt.split(".");
  if (!payload) return null;

  try {
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(
      normalized.length + ((4 - (normalized.length % 4)) % 4),
      "=",
    );
    return JSON.parse(window.atob(padded)) as { nbf?: unknown };
  } catch {
    return null;
  }
}
