import { NextResponse } from "next/server";
import { z } from "zod";
import { getShopDB } from "@/emdash-shop/server";

const carrierSchema = z.object({
  adapterName: z.enum(["auspost", "generic"]),
  enabled: z.boolean(),
  apiKey: z.string().optional(),
  endpoint: z.string().optional(),
  originPostcode: z.string().optional(),
  fallbackRateCents: z.number().int().nonnegative().optional(),
});

const settingsSchema = z.object({
  currency: z.string().min(3),
  storeName: z.string().min(2),
  stripePublishableKey: z.string().optional(),
  stripeSecretKey: z.string().optional(),
  taxMode: z.literal("simple"),
  flatTaxRatePercent: z.number().min(0).max(100),
  carriers: z.array(carrierSchema),
});

export async function GET(request: Request) {
  try {
    const db = getShopDB(request);
    const settings = await db.getSettings();
    return NextResponse.json({ settings });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const db = getShopDB(request);
    const payload = settingsSchema.parse(await request.json());
    const settings = await db.saveSettings(payload);
    return NextResponse.json({ settings });
  } catch (error: any) {
    const status = error?.name === "ZodError" ? 400 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}
