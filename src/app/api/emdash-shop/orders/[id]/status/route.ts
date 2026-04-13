import { NextResponse } from "next/server";
import { z } from "zod";
import { getShopDB } from "@/emdash-shop/server";

const statusSchema = z.object({
  status: z.enum(["pending", "paid", "fulfilled", "cancelled"]),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const db = getShopDB(request);
    const { id } = await context.params;
    const body = await request.json();
    const parsed = statusSchema.parse(body);
    const order = await db.updateOrderStatus(id, parsed.status);
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    return NextResponse.json({ order });
  } catch (error: any) {
    const status = error?.name === "ZodError" ? 400 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}
