import { NextResponse } from "next/server";
import { bulkProductActionSchema } from "@/emdash-shop/schemas";
import { getShopDB } from "@/emdash-shop/server";

export async function POST(request: Request) {
  try {
    const db = getShopDB(request);
    const body = await request.json();
    const parsed = bulkProductActionSchema.parse(body);
    const affected = await db.bulkProductAction(parsed.ids, parsed.action);
    return NextResponse.json({ affected });
  } catch (error: any) {
    const status = error?.name === "ZodError" ? 400 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}
