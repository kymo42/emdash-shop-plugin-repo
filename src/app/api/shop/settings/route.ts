import { NextResponse } from "next/server";
import { getShopDB } from "@/emdash-shop/server";

export async function GET(request: Request) {
  try {
    const db = getShopDB(request);
    const settings = await db.getSettings();
    return NextResponse.json({ settings });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
