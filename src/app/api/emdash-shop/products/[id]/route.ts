import { NextResponse } from "next/server";
import { productSchema } from "@/emdash-shop/schemas";
import { getShopDB } from "@/emdash-shop/server";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const db = getShopDB(request);
    const { id } = await context.params;
    const product = await db.getProductById(id);
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json({ product });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const db = getShopDB(request);
    const { id } = await context.params;
    const body = await request.json();
    const parsed = productSchema.parse({ ...body, id });
    const product = await db.saveProduct(parsed);
    return NextResponse.json({ product });
  } catch (error: any) {
    const status = error?.name === "ZodError" ? 400 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const db = getShopDB(request);
    const { id } = await context.params;
    await db.bulkProductAction([id], "delete");
    return NextResponse.json({ ok: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
