import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { OrderStatus } from "@/lib/dashboard-data";

const VALID_STATUSES = new Set<OrderStatus>([
  "Completed",
  "Pending",
  "Processing",
  "Flagged",
]);

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/orders/[id]">
) {
  const { id } = await ctx.params;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!VALID_STATUSES.has(body.status as OrderStatus)) {
    return NextResponse.json(
      { error: "Invalid order status" },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .update({ status: body.status as OrderStatus })
    .eq("id", id)
    .select("id, customer, email, service, date, amount, status")
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: error.code === "PGRST205" ? 503 : 500 }
    );
  }

  if (!data) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  return NextResponse.json({ data });
}

export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/orders/[id]">
) {
  const { id } = await ctx.params;

  const supabase = await createClient();
  const { error } = await supabase.from("orders").delete().eq("id", id);

  if (error) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: error.code === "PGRST205" ? 503 : 500 }
    );
  }

  return NextResponse.json({ deleted: id });
}
