import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { reportServerError } from "@/lib/report-server-error";
import type {
  CustomerPlan,
  CustomersListResponse,
  CustomersQuery,
  CustomersSummary,
} from "@/lib/contracts/customers";
import type { CustomerRecord } from "@/lib/dashboard-data";

const VALID_PLANS = new Set<string>(["Enterprise", "Growth", "Starter"]);
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Empty plan or active means "no filter", the same as an absent parameter.
function parseCustomersQuery(
  params: URLSearchParams
): { query: CustomersQuery } | { error: string } {
  const q = params.get("q")?.trim() || undefined;
  const plan = params.get("plan") ?? "";
  const active = params.get("active") ?? "";

  if (plan && !VALID_PLANS.has(plan)) {
    return { error: "plan must be Enterprise, Growth or Starter" };
  }
  if (active && active !== "true" && active !== "false") {
    return { error: "active must be true or false" };
  }
  return {
    query: {
      q,
      plan: plan ? (plan as CustomerPlan) : undefined,
      active: active ? active === "true" : undefined,
    },
  };
}

// Missing spent is 0. Empty, non-numeric, negative or NaN values are rejected.
function parseSpent(value: unknown): number | null {
  if (value === undefined || value === null) return 0;
  const n =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number(value)
        : NaN;
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n);
}

export async function GET(request: NextRequest) {
  const parsed = parseCustomersQuery(request.nextUrl.searchParams);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  const { q, plan, active } = parsed.query;

  const supabase = await createClient();
  let query = supabase
    .from("customers")
    .select("id, name, email, plan, spent, joined, active")
    .order("spent", { ascending: false });

  if (plan) {
    query = query.eq("plan", plan);
  }
  if (q) {
    const safe = q.replace(/[,()]/g, "");
    query = query.or(
      `name.ilike.%${safe}%,email.ilike.%${safe}%,plan.ilike.%${safe}%`
    );
  }

  const { data, error } = await query;
  if (error) {
    const statusCode = error.code === "PGRST205" ? 503 : 500;
    await reportServerError({
      message: error.message,
      code: error.code,
      method: "GET",
      path: request.nextUrl.pathname + request.nextUrl.search,
      routePath: "/api/customers",
      routeType: "route",
      statusCode,
      source: "api-handler",
    });
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: statusCode }
    );
  }

  // shortcut: active filter applied in memory over the q+plan rows, so the summary
  // is counted over the same rows. Move to a DB count query when the table grows.
  const rows = (data ?? []) as CustomerRecord[];
  const activeCount = rows.filter((row) => row.active).length;
  const summary: CustomersSummary = {
    activeCount,
    inactiveCount: rows.length - activeCount,
  };
  const body: CustomersListResponse = {
    data: active === undefined ? rows : rows.filter((row) => row.active === active),
    summary,
  };
  return NextResponse.json(body);
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const plan =
    typeof body.plan === "string" && VALID_PLANS.has(body.plan)
      ? body.plan
      : "Starter";
  const spent = parseSpent(body.spent);
  const active = typeof body.active === "boolean" ? body.active : true;

  if (!name || !email) {
    return NextResponse.json(
      { error: "name and email are required" },
      { status: 400 }
    );
  }
  if (!EMAIL_PATTERN.test(email)) {
    return NextResponse.json(
      { error: "email must be a valid email address" },
      { status: 400 }
    );
  }
  if (spent === null) {
    return NextResponse.json(
      { error: "spent must be a non-negative number" },
      { status: 400 }
    );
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
    .insert({ id, name, email, plan, spent, joined, active })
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
