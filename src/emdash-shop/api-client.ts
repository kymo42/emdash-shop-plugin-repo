import type { Product, Order, ShopSettings } from "@/emdash-shop/types";

async function handleJson<T>(res: Response): Promise<T> {
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error ?? "Request failed");
  }
  return data as T;
}

export async function fetchAdminProducts(): Promise<Product[]> {
  const res = await fetch("/api/emdash-shop/products", { cache: "no-store" });
  const data = await handleJson<{ products: Product[] }>(res);
  return data.products;
}

export async function upsertAdminProduct(payload: Partial<Product> & Pick<Product, "slug" | "type" | "status" | "title" | "description" | "variants">): Promise<Product> {
  const endpoint = payload.id ? `/api/emdash-shop/products/${payload.id}` : "/api/emdash-shop/products";
  const method = payload.id ? "PATCH" : "POST";
  const res = await fetch(endpoint, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await handleJson<{ product: Product }>(res);
  return data.product;
}

export async function fetchAdminOrders(): Promise<Order[]> {
  const res = await fetch("/api/emdash-shop/orders", { cache: "no-store" });
  const data = await handleJson<{ orders: Order[] }>(res);
  return data.orders;
}

export async function updateOrderStatus(id: string, status: Order["status"]): Promise<Order> {
  const res = await fetch(`/api/emdash-shop/orders/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  const data = await handleJson<{ order: Order }>(res);
  return data.order;
}

export async function fetchSettings(): Promise<ShopSettings> {
  const res = await fetch("/api/emdash-shop/settings", { cache: "no-store" });
  const data = await handleJson<{ settings: ShopSettings }>(res);
  return data.settings;
}

export async function saveSettings(settings: ShopSettings): Promise<ShopSettings> {
  const res = await fetch("/api/emdash-shop/settings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(settings),
  });
  const data = await handleJson<{ settings: ShopSettings }>(res);
  return data.settings;
}
