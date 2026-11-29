import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { reportServerError } from "@/lib/report-server-error";
import type { CustomersListResponse } from "@/lib/dashboard-data";
import { parseCustomerFilters, parseCustomerInput } from "./customer-input";

export async function GET(request: NextRequest) {
  const parsed = parseCustomerFilters(request.nextUrl.searchParams);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  const { q, plan, active } = parsed.filters;

  const supabase = await createClient();
  let query = supabase
    .from("customers")
    .select("id, name, email, plan, spent, joined, active")
    .order("spent", { ascending: false });

  if (plan !== null) query = query.eq("plan", plan);
  if (active !== null) query = query.eq("active", active);

  if (q) {
    const safe = q.replace(/[,()]/g, "");
    query = query.or(
      `name.ilike.%${safe}%,email.ilike.%${safe}%,plan.ilike.%${safe}%`
    );
  }

  const [customers, activeCustomers, inactiveCustomers] = await Promise.all([
    query,
    supabase.from("customers").select("id", { count: "exact", head: true }).eq("active", true),
    supabase.from("customers").select("id", { count: "exact", head: true }).eq("active", false),
  ]);
  const error = customers.error ?? activeCustomers.error ?? inactiveCustomers.error;
  const activeCount = activeCustomers.count;
  const inactiveCount = inactiveCustomers.count;
  if (error || activeCount === null || inactiveCount === null) {
    const message = error?.message ?? "Customer status counts unavailable";
    const code = error?.code ?? "COUNT_UNAVAILABLE";
    const statusCode = code === "PGRST205" ? 503 : 500;
    await reportServerError({
      message,
      code,
      method: "GET",
      path: request.nextUrl.pathname + request.nextUrl.search,
      routePath: "/api/customers",
      routeType: "route",
      statusCode,
      source: "api-handler",
    });
    return NextResponse.json(
      { error: message, code },
      { status: statusCode }
    );
  }

  return NextResponse.json<CustomersListResponse>({
    data: customers.data ?? [],
    summary: { activeCount, inactiveCount },
  });
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = parseCustomerInput(body);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const id = `CUS-${String(Date.now()).slice(-4)}`;
  const joined = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).format(new Date());

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customers")
    .insert({ id, joined, ...parsed.customer })
    .select("id, name, email, plan, spent, joined, active")
    .single();

  if (error) {
    const statusCode =
      error.code === "23505" ? 409 : error.code === "PGRST205" ? 503 : 500;
    if (statusCode >= 500) {
      await reportServerError({
        message: error.message,
        code: error.code,
        method: "POST",
        path: "/api/customers",
        routePath: "/api/customers",
        routeType: "route",
        statusCode,
        source: "api-handler",
      });
    }
    return NextResponse.json(
      {
        error:
          error.code === "23505"
            ? "Customer with this email already exists"
            : error.message,
        code: error.code,
      },
      { status: statusCode }
    );
  }

  const activityRow = {
    id: `ACT-${Date.now()}`,
    title: `New customer ${data.name}`,
    detail: `${data.email} added on ${data.plan} plan`,
    time: "Just now",
  };
  await supabase.from("activities").insert(activityRow);

  return NextResponse.json({ data, activity: activityRow }, { status: 201 });
}
