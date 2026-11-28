import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { OrderStatus } from "@/lib/dashboard-data";

const VALID_STATUSES = new Set<OrderStatus>([
  "Completed",
  "Pending",
  "Processing",
  "Flagged",
]);

export async function GET(request: NextRequest) {
  const status = request.nextUrl.searchParams.get("status");
  const q = request.nextUrl.searchParams.get("q")?.trim();

  const supabase = await createClient();
  let query = supabase
    .from("orders")
    .select("id, customer, email, service, date, amount, status")
    .order("created_at", { ascending: false });

  if (status && VALID_STATUSES.has(status as OrderStatus)) {
    query = query.eq("status", status);
  }

  if (q) {
    const safe = q.replace(/[,()]/g, "");
    query = query.or(
      `id.ilike.%${safe}%,customer.ilike.%${safe}%,email.ilike.%${safe}%,service.ilike.%${safe}%`
    );
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: error.code === "PGRST205" ? 503 : 500 }
    );
  }

  return NextResponse.json({ data: data ?? [] });
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const customer = typeof body.customer === "string" ? body.customer.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const service = typeof body.service === "string" ? body.service.trim() : "";
  const amount = Math.round(Number(body.amount));
  const status: OrderStatus = VALID_STATUSES.has(body.status as OrderStatus)
    ? (body.status as OrderStatus)
    : "Completed";

  if (!customer || !email || !service || !Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json(
      { error: "customer, email, service, and positive amount are required" },
      { status: 400 }
    );
  }

  const id =
    typeof body.id === "string" && body.id.trim()
      ? body.id.trim()
      : `ORD-${Math.floor(1000 + Math.random() * 9000)}`;
  const date =
    typeof body.date === "string" && body.date.trim()
      ? body.date.trim()
      : new Intl.DateTimeFormat("en-US", {
          month: "short",
          day: "2-digit",
          year: "numeric",
        }).format(new Date());

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .insert({ id, customer, email, service, date, amount, status })
    .select("id, customer, email, service, date, amount, status")
    .single();

  if (error) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: error.code === "PGRST205" ? 503 : 500 }
    );
  }

  // Auto-sync customer record so new orders also appear in Customers
  let syncedCustomer = null;
  const { data: existingCustomer } = await supabase
    .from("customers")
    .select("id, name, email, plan, spent, joined, active")
    .eq("email", email)
    .maybeSingle();

  if (existingCustomer) {
    const { data: updatedCustomer } = await supabase
      .from("customers")
      .update({ spent: existingCustomer.spent + amount, active: true })
      .eq("id", existingCustomer.id)
      .select("id, name, email, plan, spent, joined, active")
      .single();
    syncedCustomer = updatedCustomer ?? existingCustomer;
  } else {
    const inferredPlan =
      amount >= 3000 ? "Enterprise" : amount >= 600 ? "Growth" : "Starter";
    const { data: insertedCustomer } = await supabase
      .from("customers")
      .insert({
        id: `CUS-${String(Date.now()).slice(-4)}`,
        name: customer,
        email,
        plan: inferredPlan,
        spent: amount,
        joined: date,
        active: true,
      })
      .select("id, name, email, plan, spent, joined, active")
      .single();
    syncedCustomer = insertedCustomer;
  }

  // Best-effort activity log
  const activityRow = {
    id: `ACT-${Date.now()}`,
    title: `New order ${data.id}`,
    detail: `${data.customer} ordered ${data.service} ($${data.amount.toLocaleString("en-US")})`,
    time: "Just now",
  };
  await supabase.from("activities").insert(activityRow);

  return NextResponse.json(
    { data, customer: syncedCustomer, activity: activityRow },
    { status: 201 }
  );
}
