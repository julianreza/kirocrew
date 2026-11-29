import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { reportServerError } from "@/lib/report-server-error";

export async function GET() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspace_settings")
    .select(
      "workspace_name, admin_email, order_alerts, weekly_digest, flagged_review"
    )
    .eq("id", "default")
    .maybeSingle();

  if (error) {
    const statusCode = error.code === "PGRST205" ? 503 : 500;
    await reportServerError({
      message: error.message,
      code: error.code,
      method: "GET",
      path: "/api/settings",
      routePath: "/api/settings",
      routeType: "route",
      statusCode,
      source: "api-handler",
    });
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: statusCode }
    );
  }

  return NextResponse.json({
    data: data
      ? {
          workspaceName: data.workspace_name,
          adminEmail: data.admin_email,
          orderAlerts: data.order_alerts,
          weeklyDigest: data.weekly_digest,
          flaggedReview: data.flagged_review,
        }
      : null,
  });
}

export async function PUT(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const workspaceName =
    typeof body.workspaceName === "string" ? body.workspaceName.trim() : "";
  const adminEmail =
    typeof body.adminEmail === "string" ? body.adminEmail.trim() : "";

  if (!workspaceName || !adminEmail) {
    return NextResponse.json(
      { error: "workspaceName and adminEmail are required" },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspace_settings")
    .upsert(
      {
        id: "default",
        workspace_name: workspaceName,
        admin_email: adminEmail,
        order_alerts: Boolean(body.orderAlerts),
        weekly_digest: Boolean(body.weeklyDigest),
        flagged_review: Boolean(body.flaggedReview),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    )
    .select(
      "workspace_name, admin_email, order_alerts, weekly_digest, flagged_review"
    )
    .single();

  if (error) {
    const statusCode = error.code === "PGRST205" ? 503 : 500;
    await reportServerError({
      message: error.message,
      code: error.code,
      method: "PUT",
      path: "/api/settings",
      routePath: "/api/settings",
      routeType: "route",
      statusCode,
      source: "api-handler",
    });
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: statusCode }
    );
  }

  return NextResponse.json({
    data: {
      workspaceName: data.workspace_name,
      adminEmail: data.admin_email,
      orderAlerts: data.order_alerts,
      weeklyDigest: data.weekly_digest,
      flaggedReview: data.flagged_review,
    },
  });
}
