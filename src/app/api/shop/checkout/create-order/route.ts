import { NextResponse } from "next/server";
import { createOrderSchema } from "@/emdash-shop/schemas";
import { getShopDB } from "@/emdash-shop/server";
import { computeTotals, resolveCartLines } from "@/emdash-shop/pricing";

export async function POST(request: Request) {
  try {
    const db = getShopDB(request);
    const payload = createOrderSchema.parse(await request.json());

    const products = await db.listProducts({ status: "published" });
    const cartLines = resolveCartLines(products, payload.items);
    const subtotalCents = cartLines.reduce((sum, line) => sum + line.lineTotalCents, 0);

    const settings = await db.getSettings();
    const totals = computeTotals(subtotalCents, payload.shippingCostCents, settings.flatTaxRatePercent);

    const order = await db.createOrder({
      status: "pending",
      customerEmail: payload.customerEmail,
      customerName: payload.customerName,
      shippingCountry: payload.shippingCountry,
      shippingPostcode: payload.shippingPostcode,
      shippingAddress1: payload.shippingAddress1,
      shippingAddress2: payload.shippingAddress2,
      shippingService: payload.shippingService,
      shippingCostCents: payload.shippingCostCents,
      subtotalCents: totals.subtotalCents,
      totalCents: totals.totalCents,
      items: cartLines.map((line) => ({
        productId: line.productId,
        variantId: line.variantId,
        title: line.title,
        sku: line.sku,
        quantity: line.quantity,
        unitPriceCents: line.unitPriceCents,
        lineTotalCents: line.lineTotalCents,
      })),
    });

    return NextResponse.json({
      order,
      totals,
      payment: {
        provider: "stripe",
        mode: "setup-required",
        message: "Configure Stripe server keys in settings and payment webhooks for production capture.",
      },
    });
  } catch (error: any) {
    const status = error?.name === "ZodError" ? 400 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}
