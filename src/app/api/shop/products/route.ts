import { NextResponse } from "next/server";
import { getShopDB } from "@/emdash-shop/server";

export async function GET(request: Request) {
  try {
    const db = getShopDB(request);
    const products = await db.listProducts({ status: "published" });
    const visible = products.filter((p) => p.visibility === "public");
    return NextResponse.json({ products: visible });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
