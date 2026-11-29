import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { reportServerError } from "@/lib/report-server-error";

export async function GET() {
  try {
    const supabase = await createClient();

    const [ordersRes, customersRes, activitiesRes, settingsRes] =
      await Promise.all([
        supabase
          .from("orders")
          .select("id, customer, email, service, date, amount, status")
          .order("created_at", { ascending: false }),
        supabase
          .from("customers")
          .select("id, name, email, plan, spent, joined, active")
          .order("spent", { ascending: false }),
        supabase
          .from("activities")
          .select("id, title, detail, time")
          .order("created_at", { ascending: false })
          .limit(10),
        supabase
          .from("workspace_settings")
          .select(
            "workspace_name, admin_email, order_alerts, weekly_digest, flagged_review"
          )
          .eq("id", "default")
          .maybeSingle(),
      ]);

    const firstError =
      ordersRes.error ??
      customersRes.error ??
      activitiesRes.error ??
      settingsRes.error;

    if (firstError) {
      const missingTable =
        firstError.code === "42P01" || firstError.code === "PGRST205";
      const statusCode = missingTable ? 503 : 500;
      await reportServerError({
        message: firstError.message,
        code: firstError.code,
        method: "GET",
        path: "/api/dashboard",
        routePath: "/api/dashboard",
        routeType: "route",
        statusCode,
        source: "api-handler",
      });
      return NextResponse.json(
        {
          connected: false,
          error: firstError.message,
          code: firstError.code,
          hint: missingTable
            ? "Run supabase/schema.sql in Supabase SQL Editor."
            : undefined,
        },
        { status: statusCode }
      );
    }

    return NextResponse.json({
      connected: true,
      orders: ordersRes.data ?? [],
      customers: customersRes.data ?? [],
      activities: activitiesRes.data ?? [],
      settings: settingsRes.data
        ? {
            workspaceName: settingsRes.data.workspace_name,
            adminEmail: settingsRes.data.admin_email,
            orderAlerts: settingsRes.data.order_alerts,
            weeklyDigest: settingsRes.data.weekly_digest,
            flaggedReview: settingsRes.data.flagged_review,
          }
        : null,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Supabase request failed";
    await reportServerError({
      message,
      method: "GET",
      path: "/api/dashboard",
      routePath: "/api/dashboard",
      routeType: "route",
      statusCode: 500,
      source: "api-handler",
    });
    return NextResponse.json(
      {
        connected: false,
        error: message,
      },
      { status: 500 }
    );
  }
}
