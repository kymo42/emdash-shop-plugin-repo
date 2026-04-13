import { NextResponse } from "next/server";
import { getShopDB } from "@/emdash-shop/server";

export async function GET(request: Request) {
  try {
    const db = getShopDB(request);
    const orders = await db.listOrders();
    return NextResponse.json({ orders });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
