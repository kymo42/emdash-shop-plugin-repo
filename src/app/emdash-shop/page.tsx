"use client";

import { useEffect, useState } from "react";
import { fetchAdminOrders, fetchAdminProducts, fetchSettings, saveSettings, upsertAdminProduct } from "@/emdash-shop/api-client";
import { slugify } from "@/emdash-shop/utils";
import type { Order, Product, ShopSettings } from "@/emdash-shop/types";

const defaultSettings: ShopSettings = {
  currency: "AUD",
  storeName: "EmDash Shop",
  taxMode: "simple",
  flatTaxRatePercent: 10,
  carriers: [
    { adapterName: "auspost", enabled: true, originPostcode: "2000", fallbackRateCents: 1200 },
    { adapterName: "generic", enabled: false, fallbackRateCents: 1500 },
  ],
};

export default function AdminPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [settings, setSettingsState] = useState<ShopSettings>(defaultSettings);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [sku, setSku] = useState("");
  const [priceCents, setPriceCents] = useState(0);
  const [stock, setStock] = useState(0);
  const [status, setStatus] = useState("");

  async function loadData() {
    try {
      const [p, o, s] = await Promise.all([fetchAdminProducts(), fetchAdminOrders(), fetchSettings()]);
      setProducts(p);
      setOrders(o);
      setSettingsState(s);
    } catch (error: any) {
      setStatus(error.message);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  async function saveProduct() {
    if (!title || !description || !sku) {
      setStatus("Title, description and SKU are required");
      return;
    }

    await upsertAdminProduct({
      slug: slugify(title),
      type: "physical",
      status: "draft",
      title,
      description,
      variants: [{ title: "Default", sku, priceCents, stock }],
      tags: [],
      visibility: "public",
    });

    setTitle("");
    setDescription("");
    setSku("");
    setPriceCents(0);
    setStock(0);
    setStatus("Product saved");
    await loadData();
  }

  async function saveStoreSettings() {
    const saved = await saveSettings(settings);
    setSettingsState(saved);
    setStatus("Settings saved");
  }

  return (
    <main style={{ padding: 24, maxWidth: 980, margin: "0 auto" }}>
      <h1>EmDash Shop Admin</h1>
      <p>Cloudflare Worker-compatible product and order admin.</p>
      {status ? <p>{status}</p> : null}

      <section style={{ border: "1px solid #ddd", padding: 12, marginTop: 20 }}>
        <h2>Create Product</h2>
        <input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} style={{ display: "block", width: "100%", marginBottom: 8 }} />
        <textarea placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} style={{ display: "block", width: "100%", minHeight: 80, marginBottom: 8 }} />
        <input placeholder="SKU" value={sku} onChange={(e) => setSku(e.target.value)} style={{ display: "block", width: "100%", marginBottom: 8 }} />
        <input placeholder="Price cents" type="number" value={priceCents} onChange={(e) => setPriceCents(Number(e.target.value))} style={{ display: "block", width: "100%", marginBottom: 8 }} />
        <input placeholder="Stock" type="number" value={stock} onChange={(e) => setStock(Number(e.target.value))} style={{ display: "block", width: "100%", marginBottom: 8 }} />
        <button onClick={saveProduct}>Save Product</button>
      </section>

      <section style={{ border: "1px solid #ddd", padding: 12, marginTop: 20 }}>
        <h2>Products</h2>
        <ul>
          {products.map((p) => (
            <li key={p.id}>{p.title} ({p.slug})</li>
          ))}
        </ul>
      </section>

      <section style={{ border: "1px solid #ddd", padding: 12, marginTop: 20 }}>
        <h2>Orders</h2>
        <ul>
          {orders.map((o) => (
            <li key={o.id}>{o.customerName} - {o.status} - {o.totalCents} cents</li>
          ))}
        </ul>
      </section>

      <section style={{ border: "1px solid #ddd", padding: 12, marginTop: 20 }}>
        <h2>Settings</h2>
        <input value={settings.storeName} onChange={(e) => setSettingsState((s) => ({ ...s, storeName: e.target.value }))} style={{ display: "block", width: "100%", marginBottom: 8 }} />
        <input value={settings.currency} onChange={(e) => setSettingsState((s) => ({ ...s, currency: e.target.value }))} style={{ display: "block", width: "100%", marginBottom: 8 }} />
        <input type="number" value={settings.flatTaxRatePercent} onChange={(e) => setSettingsState((s) => ({ ...s, flatTaxRatePercent: Number(e.target.value) }))} style={{ display: "block", width: "100%", marginBottom: 8 }} />
        <button onClick={saveStoreSettings}>Save Settings</button>
      </section>
    </main>
  );
}
