import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { reportServerError } from "@/lib/report-server-error";

const VALID_PLANS = new Set(["Enterprise", "Growth", "Starter"]);

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim();

  const supabase = await createClient();
  let query = supabase
    .from("customers")
    .select("id, name, email, plan, spent, joined, active")
    .order("spent", { ascending: false });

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

  return NextResponse.json({ data: data ?? [] });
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
  const spent = Math.max(0, Math.round(Number(body.spent) || 0));
  const active = typeof body.active === "boolean" ? body.active : true;

  if (!name || !email) {
    return NextResponse.json(
      { error: "name and email are required" },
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
