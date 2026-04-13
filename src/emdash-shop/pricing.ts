import type { Product } from "@/emdash-shop/types";

export interface CartLineInput {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface ResolvedCartLine {
  productId: string;
  variantId: string;
  title: string;
  sku: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
  weightGrams: number;
}

export function resolveCartLines(products: Product[], lines: CartLineInput[]): ResolvedCartLine[] {
  return lines.map((line) => {
    const product = products.find((p) => p.id === line.productId);
    if (!product) throw new Error(`Product not found: ${line.productId}`);
    const variant = product.variants.find((v) => v.id === line.variantId);
    if (!variant) throw new Error(`Variant not found: ${line.variantId}`);

    if (!variant.id) throw new Error(`Variant ID missing: ${line.variantId}`);

    const unitPriceCents = variant.priceCents;
    const lineTotalCents = unitPriceCents * line.quantity;

    return {
      productId: product.id,
      variantId: variant.id,
      title: `${product.title} - ${variant.title}`,
      sku: variant.sku,
      quantity: line.quantity,
      unitPriceCents,
      lineTotalCents,
      weightGrams: (variant.weightGrams ?? 250) * line.quantity,
    };
  });
}

export function computeTotals(subtotalCents: number, shippingCostCents: number, taxRatePercent: number) {
  const taxCents = Math.round(subtotalCents * (taxRatePercent / 100));
  return {
    subtotalCents,
    shippingCostCents,
    taxCents,
    totalCents: subtotalCents + shippingCostCents + taxCents,
  };
}
