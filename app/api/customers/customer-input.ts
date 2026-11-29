const VALID_PLANS = new Set(["Enterprise", "Growth", "Starter"]);
const MAX_SPENT = 2_147_483_647;

export function parseCustomerFilters(params: URLSearchParams) {
  const plan = params.get("plan");
  const active = params.get("active");
  if (plan !== null && !VALID_PLANS.has(plan)) {
    return { error: "plan must be Enterprise, Growth, or Starter" } as const;
  }
  if (active !== null && active !== "true" && active !== "false") {
    return { error: "active must be true or false" } as const;
  }
  return {
    filters: { q: params.get("q")?.trim(), plan, active: active === null ? null : active === "true" },
  } as const;
}

export function parseCustomerInput(body: unknown) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Expected a JSON object" } as const;
  }
  const fields = body as Record<string, unknown>;
  const name = typeof fields.name === "string" ? fields.name.trim() : "";
  const email = typeof fields.email === "string" ? fields.email.trim() : "";
  if (!name || !email) {
    return { error: "name and email are required" } as const;
  }
  if (!/^[^\s@.]+(?:\.[^\s@.]+)*@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i.test(email)) {
    return { error: "email must be a valid email address" } as const;
  }

  const rawSpent = fields.spent === undefined ? 0 : fields.spent;
  if (
    typeof rawSpent !== "number" ||
    !Number.isFinite(rawSpent) ||
    rawSpent < 0 ||
    Math.round(rawSpent) > MAX_SPENT
  ) {
    return { error: "spent must be a non-negative number within the integer range" } as const;
  }

  return {
    customer: {
      name,
      email,
      plan: typeof fields.plan === "string" && VALID_PLANS.has(fields.plan) ? fields.plan : "Starter",
      spent: Math.round(rawSpent),
      active: typeof fields.active === "boolean" ? fields.active : true,
    },
  } as const;
}
