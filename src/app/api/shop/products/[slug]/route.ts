import { NextResponse } from "next/server";
import { getShopDB } from "@/emdash-shop/server";

export async function GET(request: Request, context: { params: Promise<{ slug: string }> }) {
  try {
    const db = getShopDB(request);
    const { slug } = await context.params;
    const product = await db.getProductBySlug(slug);
    if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });
    return NextResponse.json({ product });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
