import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { reportServerError } from "@/lib/report-server-error";
import type { OrdersListResponse, OrderStatus } from "@/lib/dashboard-data";

const MAX_ORDER_AMOUNT = 2_147_483_647;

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

  const [orders, flagged] = await Promise.all([
    query,
    supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("status", "Flagged"),
  ]);
  const error = orders.error ?? flagged.error;
  if (error) {
    const statusCode = error.code === "PGRST205" ? 503 : 500;
    await reportServerError({
      message: error.message,
      code: error.code,
      method: "GET",
      path: request.nextUrl.pathname + request.nextUrl.search,
      routePath: "/api/orders",
      routeType: "route",
      statusCode,
      source: "api-handler",
    });
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: statusCode }
    );
  }

  if (flagged.count === null) {
    await reportServerError({
      message: "Flagged order count unavailable",
      code: "COUNT_UNAVAILABLE",
      method: "GET",
      path: request.nextUrl.pathname + request.nextUrl.search,
      routePath: "/api/orders",
      routeType: "route",
      statusCode: 500,
      source: "api-handler",
    });
    return NextResponse.json(
      { error: "Flagged order count unavailable", code: "COUNT_UNAVAILABLE" },
      { status: 500 }
    );
  }

  return NextResponse.json<OrdersListResponse>({
    data: orders.data ?? [],
    summary: { flaggedCount: flagged.count },
  });
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Expected a JSON object" }, { status: 400 });
  }

  const customer = typeof body.customer === "string" ? body.customer.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const service = typeof body.service === "string" ? body.service.trim() : "";
  const amount =
    typeof body.amount === "number" || typeof body.amount === "string"
      ? Math.round(Number(body.amount))
      : NaN;
  const status: OrderStatus = VALID_STATUSES.has(body.status as OrderStatus)
    ? (body.status as OrderStatus)
    : "Completed";

  if (
    !customer || !email || !service ||
    !Number.isInteger(amount) || amount <= 0 || amount > MAX_ORDER_AMOUNT
  ) {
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
    const statusCode = error.code === "PGRST205" ? 503 : 500;
    await reportServerError({
      message: error.message,
      code: error.code,
      method: "POST",
      path: "/api/orders",
      routePath: "/api/orders",
      routeType: "route",
      statusCode,
      source: "api-handler",
    });
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: statusCode }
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
