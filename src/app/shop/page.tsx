"use client";

import { useEffect, useMemo, useState } from "react";
import type { Product, ShippingQuote } from "@/emdash-shop/types";

interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
}

export default function ShopPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [quotes, setQuotes] = useState<ShippingQuote[]>([]);
  const [selectedQuote, setSelectedQuote] = useState("");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [postcode, setPostcode] = useState("");
  const [address, setAddress] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    const run = async () => {
      const res = await fetch("/api/shop/products", { cache: "no-store" });
      const data = await res.json();
      setProducts(data.products ?? []);
    };
    void run();
  }, []);

  const subtotal = useMemo(() => {
    return cart.reduce((sum, line) => {
      const p = products.find((x) => x.id === line.productId);
      const v = p?.variants.find((x) => x.id === line.variantId);
      return sum + (v?.priceCents ?? 0) * line.quantity;
    }, 0);
  }, [cart, products]);

  function addProduct(product: Product) {
    const variant = product.variants[0];
    const variantId = variant?.id;
    if (!variantId) return;
    setCart((prev) => [...prev, { productId: product.id, variantId, quantity: 1 }]);
  }

  async function quoteShipping() {
    const res = await fetch("/api/shop/checkout/quote-shipping", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        destinationCountry: "AU",
        destinationPostcode: postcode,
        cartWeightGrams: 800,
        cartValueCents: subtotal,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setStatus(data.error ?? "Quote failed");
      return;
    }

    const next: ShippingQuote[] = data.quotes ?? [];
    setQuotes(next);
    if (next[0]) setSelectedQuote(`${next[0].carrier}:${next[0].serviceCode}`);
  }

  async function checkout() {
    const quote = quotes.find((q) => `${q.carrier}:${q.serviceCode}` === selectedQuote);
    if (!quote) {
      setStatus("Select a shipping quote first");
      return;
    }

    const res = await fetch("/api/shop/checkout/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerEmail: email,
        customerName: name,
        shippingCountry: "AU",
        shippingPostcode: postcode,
        shippingAddress1: address,
        shippingService: quote.serviceName,
        shippingCostCents: quote.amountCents,
        items: cart,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setStatus(data.error ?? "Checkout failed");
      return;
    }

    setStatus(`Order created: ${data.order.id}`);
    setCart([]);
    setQuotes([]);
    setSelectedQuote("");
  }

  return (
    <main style={{ padding: 24, maxWidth: 980, margin: "0 auto" }}>
      <h1>EmDash Store</h1>
      <p>Test storefront for your EmDash plugin deployment.</p>

      <h2>Products</h2>
      <ul>
        {products.map((product) => (
          <li key={product.id} style={{ marginBottom: 8 }}>
            {product.title} - {product.variants[0]?.priceCents ?? 0} cents
            <button style={{ marginLeft: 8 }} onClick={() => addProduct(product)}>Add</button>
          </li>
        ))}
      </ul>

      <h2>Checkout</h2>
      <p>Items in cart: {cart.length}</p>
      <p>Subtotal: {subtotal} cents</p>
      <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} style={{ display: "block", width: "100%", marginBottom: 8 }} />
      <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} style={{ display: "block", width: "100%", marginBottom: 8 }} />
      <input placeholder="Postcode" value={postcode} onChange={(e) => setPostcode(e.target.value)} style={{ display: "block", width: "100%", marginBottom: 8 }} />
      <input placeholder="Address" value={address} onChange={(e) => setAddress(e.target.value)} style={{ display: "block", width: "100%", marginBottom: 8 }} />
      <button onClick={quoteShipping}>Get Shipping Quotes</button>

      {quotes.length > 0 ? (
        <select value={selectedQuote} onChange={(e) => setSelectedQuote(e.target.value)} style={{ display: "block", marginTop: 8, marginBottom: 8 }}>
          {quotes.map((q) => (
            <option key={`${q.carrier}:${q.serviceCode}`} value={`${q.carrier}:${q.serviceCode}`}>
              {q.serviceName} - {q.amountCents} cents
            </option>
          ))}
        </select>
      ) : null}

      <button onClick={checkout}>Create Order</button>
      {status ? <p>{status}</p> : null}
    </main>
  );
}
