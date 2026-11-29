import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { reportServerError } from "@/lib/report-server-error";

const VALID_PLANS = new Set(["Enterprise", "Growth", "Starter"]);

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/customers/[id]">
) {
  const { id } = await ctx.params;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  if (typeof body.active === "boolean") {
    updates.active = body.active;
  }
  if (typeof body.plan === "string" && VALID_PLANS.has(body.plan)) {
    updates.plan = body.plan;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "Provide active (boolean) or valid plan" },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customers")
    .update(updates)
    .eq("id", id)
    .select("id, name, email, plan, spent, joined, active")
    .maybeSingle();

  if (error) {
    const statusCode = error.code === "PGRST205" ? 503 : 500;
    await reportServerError({
      message: error.message,
      code: error.code,
      method: "PATCH",
      path: `/api/customers/${id}`,
      routePath: "/api/customers/[id]",
      routeType: "route",
      statusCode,
      source: "api-handler",
    });
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: statusCode }
    );
  }

  if (!data) {
    return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  }

  return NextResponse.json({ data });
}

export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/customers/[id]">
) {
  const { id } = await ctx.params;

  const supabase = await createClient();
  const { error } = await supabase.from("customers").delete().eq("id", id);

  if (error) {
    const statusCode = error.code === "PGRST205" ? 503 : 500;
    await reportServerError({
      message: error.message,
      code: error.code,
      method: "DELETE",
      path: `/api/customers/${id}`,
      routePath: "/api/customers/[id]",
      routeType: "route",
      statusCode,
      source: "api-handler",
    });
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: statusCode }
    );
  }

  return NextResponse.json({ deleted: id });
}
