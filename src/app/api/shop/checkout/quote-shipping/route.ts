import { NextResponse } from "next/server";
import { shippingQuoteSchema } from "@/emdash-shop/schemas";
import { getShopDB } from "@/emdash-shop/server";
import { getCarrierAdapters } from "@/emdash-shop/shipping";

export async function POST(request: Request) {
  try {
    const db = getShopDB(request);
    const payload = shippingQuoteSchema.parse(await request.json());
    const settings = await db.getSettings();
    const adapters = getCarrierAdapters(settings.carriers);

    const nested = await Promise.all(adapters.map((adapter) => adapter.quote(payload)));
    const quotes = nested.flat().sort((a, b) => a.amountCents - b.amountCents);

    return NextResponse.json({ quotes });
  } catch (error: any) {
    const status = error?.name === "ZodError" ? 400 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}
