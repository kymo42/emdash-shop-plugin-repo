import { createShopDB } from "@/emdash-shop/db";

function resolveD1FromRequest(request: Request): D1Database | null {
  const reqAny = request as Request & { cf?: { env?: Record<string, unknown> } };
  const fromCfEnv = reqAny.cf?.env?.EMDASH_DB as D1Database | undefined;
  if (fromCfEnv) return fromCfEnv;

  const globalAny = globalThis as typeof globalThis & {
    EMDASH_DB?: D1Database;
  };

  return globalAny.EMDASH_DB ?? null;
}

export function getShopDB(request: Request) {
  const d1 = resolveD1FromRequest(request);
  if (!d1) {
    throw new Error("D1 binding EMDASH_DB is not available. Bind EMDASH_DB in Cloudflare Worker config.");
  }
  return createShopDB(d1);
}
