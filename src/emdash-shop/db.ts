import { createId, nowIso, parseJsonSafe } from "@/emdash-shop/utils";
import type { Order, Product, ProductVariant, ShopSettings } from "@/emdash-shop/types";

const DEFAULT_SETTINGS: ShopSettings = {
  currency: "AUD",
  storeName: "EmDash Shop",
  taxMode: "simple",
  flatTaxRatePercent: 10,
  carriers: [
    {
      adapterName: "auspost",
      enabled: false,
      originPostcode: "2000",
      fallbackRateCents: 1200,
    },
    {
      adapterName: "generic",
      enabled: false,
      fallbackRateCents: 1500,
    },
  ],
};

export interface ShopDB {
  listProducts(query?: { status?: string; search?: string }): Promise<Product[]>;
  getProductById(id: string): Promise<Product | null>;
  getProductBySlug(slug: string): Promise<Product | null>;
  saveProduct(product: Omit<Product, "id" | "createdAt" | "updatedAt"> & { id?: string }): Promise<Product>;
  bulkProductAction(ids: string[], action: "publish" | "archive" | "draft" | "delete"): Promise<number>;
  listOrders(): Promise<Order[]>;
  createOrder(order: Omit<Order, "id" | "createdAt">): Promise<Order>;
  updateOrderStatus(id: string, status: Order["status"]): Promise<Order | null>;
  getSettings(): Promise<ShopSettings>;
  saveSettings(settings: ShopSettings): Promise<ShopSettings>;
}

function normalizeProduct(row: Record<string, unknown>, variants: ProductVariant[]): Product {
  return {
    id: String(row.id),
    slug: String(row.slug),
    type: row.type as Product["type"],
    status: row.status as Product["status"],
    title: String(row.title),
    description: String(row.description ?? ""),
    shortDescription: (row.short_description as string | null) ?? undefined,
    category: (row.category as string | null) ?? undefined,
    tags: parseJsonSafe<string[]>((row.tags_json as string | null) ?? "[]", []),
    visibility: row.visibility as Product["visibility"],
    featuredImage: (row.featured_image as string | null) ?? undefined,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    variants,
  };
}

export function createShopDB(db: D1Database): ShopDB {
  return {
    async listProducts(query) {
      const clauses: string[] = [];
      const args: unknown[] = [];
      if (query?.status) {
        clauses.push("status = ?");
        args.push(query.status);
      }
      if (query?.search) {
        clauses.push("(title LIKE ? OR slug LIKE ?)");
        args.push(`%${query.search}%`, `%${query.search}%`);
      }
      const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
      const productsRes = await db
        .prepare(`SELECT * FROM emdash_products ${where} ORDER BY updated_at DESC`)
        .bind(...args)
        .all<Record<string, unknown>>();
      const products = productsRes.results ?? [];
      if (!products.length) return [];

      const ids = products.map((p) => String(p.id));
      const placeholders = ids.map(() => "?").join(",");
      const variantsRes = await db
        .prepare(`SELECT * FROM emdash_product_variants WHERE product_id IN (${placeholders}) ORDER BY created_at ASC`)
        .bind(...ids)
        .all<Record<string, unknown>>();
      const variantsByProduct = new Map<string, ProductVariant[]>();
      for (const row of variantsRes.results ?? []) {
        const variant: ProductVariant = {
          id: String(row.id),
          productId: String(row.product_id),
          sku: String(row.sku),
          title: String(row.title),
          priceCents: Number(row.price_cents),
          compareAtCents: row.compare_at_cents == null ? undefined : Number(row.compare_at_cents),
          stock: Number(row.stock),
          weightGrams: row.weight_grams == null ? undefined : Number(row.weight_grams),
          lengthCm: row.length_cm == null ? undefined : Number(row.length_cm),
          widthCm: row.width_cm == null ? undefined : Number(row.width_cm),
          heightCm: row.height_cm == null ? undefined : Number(row.height_cm),
          options: parseJsonSafe<Record<string, string>>((row.options_json as string | null) ?? "{}", {}),
        };
        const productId = variant.productId;
        if (!productId) continue;
        if (!variantsByProduct.has(productId)) variantsByProduct.set(productId, []);
        variantsByProduct.get(productId)!.push(variant);
      }

      return products.map((row) => normalizeProduct(row, variantsByProduct.get(String(row.id)) ?? []));
    },

    async getProductById(id) {
      const product = await db.prepare("SELECT * FROM emdash_products WHERE id = ?").bind(id).first<Record<string, unknown>>();
      if (!product) return null;
      const variantsRes = await db.prepare("SELECT * FROM emdash_product_variants WHERE product_id = ? ORDER BY created_at ASC").bind(id).all<Record<string, unknown>>();
      const variants = (variantsRes.results ?? []).map((row) => ({
        id: String(row.id),
        productId: String(row.product_id),
        sku: String(row.sku),
        title: String(row.title),
        priceCents: Number(row.price_cents),
        compareAtCents: row.compare_at_cents == null ? undefined : Number(row.compare_at_cents),
        stock: Number(row.stock),
        weightGrams: row.weight_grams == null ? undefined : Number(row.weight_grams),
        lengthCm: row.length_cm == null ? undefined : Number(row.length_cm),
        widthCm: row.width_cm == null ? undefined : Number(row.width_cm),
        heightCm: row.height_cm == null ? undefined : Number(row.height_cm),
        options: parseJsonSafe<Record<string, string>>((row.options_json as string | null) ?? "{}", {}),
      }));
      return normalizeProduct(product, variants);
    },

    async getProductBySlug(slug) {
      const row = await db.prepare("SELECT id FROM emdash_products WHERE slug = ? AND visibility = 'public' AND status = 'published'").bind(slug).first<{ id: string }>();
      if (!row) return null;
      return this.getProductById(row.id);
    },

    async saveProduct(input) {
      const id = input.id ?? createId("prod");
      const createdAt = nowIso();
      const updatedAt = nowIso();
      const existing = await db.prepare("SELECT id, created_at FROM emdash_products WHERE id = ?").bind(id).first<{ id: string; created_at: string }>();

      if (existing) {
        await db
          .prepare(`UPDATE emdash_products SET slug=?, type=?, status=?, title=?, description=?, short_description=?, category=?, tags_json=?, visibility=?, featured_image=?, updated_at=? WHERE id=?`)
          .bind(
            input.slug,
            input.type,
            input.status,
            input.title,
            input.description,
            input.shortDescription ?? null,
            input.category ?? null,
            JSON.stringify(input.tags ?? []),
            input.visibility,
            input.featuredImage ?? null,
            updatedAt,
            id,
          )
          .run();
      } else {
        await db
          .prepare(`INSERT INTO emdash_products (id, slug, type, status, title, description, short_description, category, tags_json, visibility, featured_image, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
          .bind(
            id,
            input.slug,
            input.type,
            input.status,
            input.title,
            input.description,
            input.shortDescription ?? null,
            input.category ?? null,
            JSON.stringify(input.tags ?? []),
            input.visibility,
            input.featuredImage ?? null,
            createdAt,
            updatedAt,
          )
          .run();
      }

      await db.prepare("DELETE FROM emdash_product_variants WHERE product_id = ?").bind(id).run();
      for (const v of input.variants) {
        const variantId = v.id ?? createId("var");
        await db
          .prepare(`INSERT INTO emdash_product_variants (id, product_id, sku, title, price_cents, compare_at_cents, stock, weight_grams, length_cm, width_cm, height_cm, options_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
          .bind(
            variantId,
            id,
            v.sku,
            v.title,
            v.priceCents,
            v.compareAtCents ?? null,
            v.stock,
            v.weightGrams ?? null,
            v.lengthCm ?? null,
            v.widthCm ?? null,
            v.heightCm ?? null,
            JSON.stringify(v.options ?? {}),
            nowIso(),
          )
          .run();
      }

      const saved = await this.getProductById(id);
      if (!saved) throw new Error("Failed to save product");
      return saved;
    },

    async bulkProductAction(ids, action) {
      if (!ids.length) return 0;
      const placeholders = ids.map(() => "?").join(",");
      if (action === "delete") {
        await db.prepare(`DELETE FROM emdash_products WHERE id IN (${placeholders})`).bind(...ids).run();
      } else {
        await db.prepare(`UPDATE emdash_products SET status=?, updated_at=? WHERE id IN (${placeholders})`).bind(action, nowIso(), ...ids).run();
      }
      return ids.length;
    },

    async listOrders() {
      const ordersRes = await db.prepare("SELECT * FROM emdash_orders ORDER BY created_at DESC").all<Record<string, unknown>>();
      const itemsRes = await db.prepare("SELECT * FROM emdash_order_items ORDER BY created_at ASC").all<Record<string, unknown>>();
      const itemsByOrder = new Map<string, Order["items"]>();
      for (const row of itemsRes.results ?? []) {
        const item = {
          productId: String(row.product_id),
          variantId: String(row.variant_id),
          title: String(row.title),
          sku: String(row.sku),
          quantity: Number(row.quantity),
          unitPriceCents: Number(row.unit_price_cents),
          lineTotalCents: Number(row.line_total_cents),
        };
        const orderId = String(row.order_id);
        if (!itemsByOrder.has(orderId)) itemsByOrder.set(orderId, []);
        itemsByOrder.get(orderId)!.push(item);
      }
      return (ordersRes.results ?? []).map((row) => ({
        id: String(row.id),
        status: row.status as Order["status"],
        customerEmail: String(row.customer_email),
        customerName: String(row.customer_name),
        shippingCountry: String(row.shipping_country),
        shippingPostcode: String(row.shipping_postcode),
        shippingAddress1: String(row.shipping_address1),
        shippingAddress2: (row.shipping_address2 as string | null) ?? undefined,
        shippingService: String(row.shipping_service),
        shippingCostCents: Number(row.shipping_cost_cents),
        subtotalCents: Number(row.subtotal_cents),
        totalCents: Number(row.total_cents),
        createdAt: String(row.created_at),
        items: itemsByOrder.get(String(row.id)) ?? [],
      }));
    },

    async createOrder(input) {
      const id = createId("ord");
      const createdAt = nowIso();
      await db
        .prepare(`INSERT INTO emdash_orders (id, status, customer_email, customer_name, shipping_country, shipping_postcode, shipping_address1, shipping_address2, shipping_service, shipping_cost_cents, subtotal_cents, total_cents, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .bind(
          id,
          input.status,
          input.customerEmail,
          input.customerName,
          input.shippingCountry,
          input.shippingPostcode,
          input.shippingAddress1,
          input.shippingAddress2 ?? null,
          input.shippingService,
          input.shippingCostCents,
          input.subtotalCents,
          input.totalCents,
          createdAt,
        )
        .run();

      for (const item of input.items) {
        await db
          .prepare(`INSERT INTO emdash_order_items (id, order_id, product_id, variant_id, title, sku, quantity, unit_price_cents, line_total_cents, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
          .bind(
            createId("oi"),
            id,
            item.productId,
            item.variantId,
            item.title,
            item.sku,
            item.quantity,
            item.unitPriceCents,
            item.lineTotalCents,
            createdAt,
          )
          .run();
      }

      const orders = await this.listOrders();
      const order = orders.find((o) => o.id === id);
      if (!order) throw new Error("Failed to create order");
      return order;
    },

    async updateOrderStatus(id, status) {
      await db.prepare("UPDATE emdash_orders SET status = ? WHERE id = ?").bind(status, id).run();
      const orders = await this.listOrders();
      return orders.find((o) => o.id === id) ?? null;
    },

    async getSettings() {
      const row = await db.prepare("SELECT settings_json FROM emdash_settings WHERE id = 'main'").first<{ settings_json: string }>();
      if (!row) return DEFAULT_SETTINGS;
      return { ...DEFAULT_SETTINGS, ...parseJsonSafe<ShopSettings>(row.settings_json, DEFAULT_SETTINGS) };
    },

    async saveSettings(settings) {
      await db
        .prepare("INSERT INTO emdash_settings (id, settings_json, updated_at) VALUES ('main', ?, ?) ON CONFLICT(id) DO UPDATE SET settings_json=excluded.settings_json, updated_at=excluded.updated_at")
        .bind(JSON.stringify(settings), nowIso())
        .run();
      return settings;
    },
  };
}
