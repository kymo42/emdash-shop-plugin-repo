import { NextResponse } from "next/server";
import { productSchema } from "@/emdash-shop/schemas";
import { getShopDB } from "@/emdash-shop/server";

export async function GET(request: Request) {
  try {
    const db = getShopDB(request);
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") ?? undefined;
    const search = searchParams.get("search") ?? undefined;
    const products = await db.listProducts({ status, search });
    return NextResponse.json({ products });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const db = getShopDB(request);
    const body = await request.json();
    const parsed = productSchema.parse(body);
    const product = await db.saveProduct(parsed);
    return NextResponse.json({ product }, { status: 201 });
  } catch (error: any) {
    const status = error?.name === "ZodError" ? 400 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}
