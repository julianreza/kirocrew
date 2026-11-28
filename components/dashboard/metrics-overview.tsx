"use client";

import * as React from "react";
import {
  Activity,
  BarChart3,
  Clock,
  Cpu,
  DollarSign,
  Layers,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  type ActivityItem,
  type ChartRange,
  type CustomerRecord,
  formatCurrency,
  type OrderRecord,
  type RevenuePoint,
} from "@/lib/dashboard-data";

function isChartRange(val: unknown): val is ChartRange {
  return val === "7D" || val === "30D" || val === "12M";
}

function parseOrderDate(dateStr: string): number {
  const ts = Date.parse(dateStr);
  return Number.isNaN(ts) ? 0 : ts;
}

function formatBucketLabel(dateStr: string, range: ChartRange): string {
  const ts = parseOrderDate(dateStr);
  if (!ts) return dateStr.slice(0, 6) || "N/A";
  const d = new Date(ts);
  if (range === "12M") {
    return d.toLocaleDateString("en-US", { month: "short" });
  }
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function buildRevenueSeries(
  orders: OrderRecord[],
  range: ChartRange
): RevenuePoint[] {
  if (orders.length === 0) return [];

  const buckets = new Map<
    string,
    { label: string; revenue: number; orders: number; sortKey: number }
  >();

  for (const order of orders) {
    const ts = parseOrderDate(order.date);
    const label = formatBucketLabel(order.date, range);
    const key =
      range === "12M" && ts
        ? `${new Date(ts).getUTCFullYear()}-${String(new Date(ts).getUTCMonth() + 1).padStart(2, "0")}`
        : label;
    const existing = buckets.get(key);
    if (existing) {
      existing.revenue += order.amount;
      existing.orders += 1;
    } else {
      buckets.set(key, {
        label,
        revenue: order.amount,
        orders: 1,
        sortKey: ts,
      });
    }
  }

  const limit = range === "7D" ? 7 : range === "30D" ? 14 : 12;
  return Array.from(buckets.values())
    .sort((a, b) => a.sortKey - b.sortKey)
    .slice(-limit)
    .map(({ label, revenue, orders: count }) => ({
      label,
      revenue,
      orders: count,
    }));
}

function buildLiveQuotas(
  orders: OrderRecord[],
  customers: CustomerRecord[],
  activities: ActivityItem[]
) {
  const activeCustomers = customers.filter((c) => c.active).length;
  return [
    {
      id: "orders-stored",
      label: "Orders Stored",
      value: orders.length,
      max: 500,
      unit: "orders",
      pct: Math.min(100, Math.round((orders.length / 500) * 100)),
    },
    {
      id: "customer-directory",
      label: "Customer Directory",
      value: customers.length,
      max: 250,
      unit: "profiles",
      pct: Math.min(100, Math.round((customers.length / 250) * 100)),
    },
    {
      id: "active-ratio",
      label: "Active Customers",
      value: activeCustomers,
      max: customers.length,
      unit: "active",
      pct:
        customers.length > 0
          ? Math.round((activeCustomers / customers.length) * 100)
          : 0,
    },
    {
      id: "audit-events",
      label: "Audit Events",
      value: activities.length,
      max: 500,
      unit: "events",
      pct: Math.min(100, Math.round((activities.length / 500) * 100)),
    },
  ];
}

function niceAxisMax(rawMax: number): number {
  if (rawMax <= 0) return 300;
  const target = rawMax * 1.1;
  const stepRaw = target / 3;
  const mag = 10 ** Math.floor(Math.log10(stepRaw));
  const norm = stepRaw / mag;
  const niceStep =
    norm <= 1 ? 1 * mag : norm <= 2 ? 2 * mag : norm <= 5 ? 5 * mag : 10 * mag;
  return niceStep * 3;
}

function formatAxisTick(val: number): string {
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(val % 1_000_000 === 0 ? 0 : 1)}M`;
  if (val >= 1000) return `$${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k`;
  return `$${Math.round(val)}`;
}

function RevenueChartCard({
  orders,
  defaultRange = "7D",
  subtitle = "Live revenue aggregated from Supabase orders",
}: {
  orders: OrderRecord[];
  defaultRange?: ChartRange;
  subtitle?: string;
}) {
  const [range, setRange] = React.useState<ChartRange>(defaultRange);
  const [scale, setScale] = React.useState<"linear" | "log">("linear");
  const [selectedIndex, setSelectedIndex] = React.useState<number | null>(null);
  const uid = React.useId().replace(/:/g, "");

  const areaGradId = `${uid}-area`;
  const grooveGradId = `${uid}-groove`;
  const pillarGradId = `${uid}-pillar`;
  const activePillarGradId = `${uid}-pillar-active`;
  const curveShadowId = `${uid}-curve-shadow`;
  const pillarShadowId = `${uid}-pillar-shadow`;
  const nodeShadowId = `${uid}-node-shadow`;

  const series = React.useMemo(
    () => buildRevenueSeries(orders, range),
    [orders, range]
  );

  const activeIndex =
    series.length > 0
      ? selectedIndex !== null && selectedIndex < series.length
        ? selectedIndex
        : series.length - 1
      : -1;
  const activePoint = activeIndex >= 0 ? series[activeIndex] : null;

  const totalPeriodRevenue = series.reduce((sum, pt) => sum + pt.revenue, 0);
  const totalPeriodOrders = series.reduce((sum, pt) => sum + pt.orders, 0);

  // SVG coordinate system
  const width = 760;
  const height = 290;
  const padLeft = 60;
  const padRight = 28;
  const padTop = 26;
  const padBottom = 46;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;
  const baselineY = padTop + plotHeight;

  const revenues = series.map((d) => d.revenue);
  const rawMax = revenues.length > 0 ? Math.max(...revenues) : 0;
  const maxVal = niceAxisMax(rawMax);
  const logMax = Math.log10(1 + maxVal);

  const toRatio = (val: number) =>
    scale === "log"
      ? logMax > 0
        ? Math.log10(1 + Math.max(0, val)) / logMax
        : 0
      : Math.max(0, val) / maxVal;

  const coords = series.map((pt, idx) => {
    const x =
      series.length === 1
        ? padLeft + plotWidth / 2
        : padLeft + (idx / (series.length - 1)) * plotWidth;
    const ratio = toRatio(pt.revenue);
    const y = padTop + plotHeight - ratio * plotHeight;
    return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, pt, idx };
  });

  const smoothLinePath = React.useMemo(() => {
    if (coords.length === 0) return "";
    if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
    let d = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 0; i < coords.length - 1; i++) {
      const curr = coords[i];
      const next = coords[i + 1];
      const cpx1 = Math.round((curr.x + (next.x - curr.x) * 0.42) * 10) / 10;
      const cpy1 = curr.y;
      const cpx2 = Math.round((curr.x + (next.x - curr.x) * 0.58) * 10) / 10;
      const cpy2 = next.y;
      d += ` C ${cpx1} ${cpy1}, ${cpx2} ${cpy2}, ${next.x} ${next.y}`;
    }
    return d;
  }, [coords]);

  const areaPath = React.useMemo(() => {
    if (coords.length < 2) return "";
    const first = coords[0];
    const last = coords[coords.length - 1];
    return `${smoothLinePath} L ${last.x} ${baselineY} L ${first.x} ${baselineY} Z`;
  }, [baselineY, coords, smoothLinePath]);

  const gridRows = [0, 1 / 3, 2 / 3, 1].map((step) => {
    const y = Math.round((padTop + step * plotHeight) * 10) / 10;
    const val =
      scale === "log"
        ? step === 1
          ? 0
          : Math.round(10 ** (logMax * (1 - step)) - 1)
        : Math.round(maxVal * (1 - step));
    return { y, label: formatAxisTick(val) };
  });

  const activeCoord = activeIndex >= 0 ? coords[activeIndex] : null;
  const grooveWidth = series.length > 9 ? 16 : 22;
  const pillarWidth = series.length > 9 ? 10 : 14;

  return (
    <Card className="neu-raised-lg overflow-visible rounded-3xl border-white/90 p-6 ring-0 sm:p-7">
      <CardHeader className="flex flex-col gap-4 px-0 pt-0 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <span className="neu-inset-deep inline-flex size-12 shrink-0 items-center justify-center rounded-2xl text-[#0857C3]">
            <TrendingUp className="size-5" />
          </span>
          <div className="space-y-0.5">
            <CardTitle className="text-lg font-bold tracking-tight text-[#0F1F3D]">
              Revenue &amp; Orders Trajectory
            </CardTitle>
            <CardDescription className="text-xs font-medium text-[#5B6E8C]">
              {subtitle}
            </CardDescription>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="neu-inset-deep inline-flex h-11 items-center rounded-full p-1.5">
            {(["linear", "log"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setScale(mode)}
                aria-pressed={scale === mode}
                className={
                  scale === mode
                    ? "neu-primary rounded-full px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                    : "rounded-full px-3 py-1.5 text-xs font-semibold text-[#5B6E8C] hover:text-[#0F1F3D] cursor-pointer"
                }
              >
                {mode === "linear" ? "Linear" : "Log"}
              </button>
            ))}
          </div>

          <Tabs
            value={range}
            onValueChange={(val) => {
              if (isChartRange(val)) {
                setRange(val);
                setSelectedIndex(null);
              }
            }}
            className="w-fit"
          >
            <TabsList className="neu-inset-deep h-11 rounded-full p-1.5">
              {(["7D", "30D", "12M"] as const).map((r) => {
                const isActive = range === r;
                return (
                  <TabsTrigger
                    key={r}
                    value={r}
                    className={
                      isActive
                        ? "neu-primary rounded-full border-transparent !bg-[#0857C3] px-4 py-1.5 text-xs font-bold !text-white"
                        : "rounded-full px-4 py-1.5 text-xs font-semibold text-[#5B6E8C] transition-colors hover:text-[#0F1F3D]"
                    }
                  >
                    {r}
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </Tabs>
        </div>
      </CardHeader>

      <CardContent className="space-y-5 px-0 pb-0">
        {/* Interactive Neumorphic Tooltip & Summary Readout Bar */}
        <div className="neu-inset flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4">
          <div className="flex items-center gap-3.5">
            <div className="neu-primary flex size-12 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tracking-wide text-white text-center px-1">
              {activePoint ? activePoint.label : "--"}
            </div>
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold tracking-wider text-[#5B6E8C] uppercase">
                  Active Point Readout
                </span>
                <span className="neu-badge inline-flex items-center rounded-full px-3 py-0.5 text-[11px] font-bold text-[#0857C3]">
                  {(activePoint?.orders ?? 0).toLocaleString("en-US")} orders
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-extrabold tracking-tight text-[#0F1F3D]">
                  {formatCurrency(activePoint?.revenue ?? 0)}
                </span>
                <span className="text-xs font-medium text-[#5B6E8C]">
                  {activePoint ? `(${activePoint.label} settlement)` : "(no orders yet)"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="neu-raised-sm rounded-xl px-3.5 py-2">
              <p className="text-[10px] font-bold tracking-wider text-[#5B6E8C] uppercase">
                {range} Cumulative
              </p>
              <p className="text-sm font-extrabold text-[#0F1F3D]">
                {formatCurrency(totalPeriodRevenue)}
              </p>
            </div>
            <div className="neu-raised-sm rounded-xl px-3.5 py-2">
              <p className="text-[10px] font-bold tracking-wider text-[#5B6E8C] uppercase">
                {range} Volume
              </p>
              <p className="text-sm font-extrabold text-[#0857C3]">
                {totalPeriodOrders.toLocaleString("en-US")} orders
              </p>
            </div>
          </div>
        </div>

        {/* Deep Carved Neumorphic Instrument Well housing Sculpted SVG Telemetry */}
        <div className="neu-inset-deep relative w-full rounded-2xl p-4 sm:p-6">
          {series.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center gap-2 text-center">
              <span className="neu-raised-sm flex size-12 items-center justify-center rounded-full text-[#0857C3]">
                <BarChart3 className="size-5" />
              </span>
              <p className="text-sm font-bold text-[#0F1F3D]">
                No revenue data yet
              </p>
              <p className="max-w-xs text-xs font-medium text-[#5B6E8C]">
                Create an order with + New Order to populate the live revenue chart.
              </p>
            </div>
          ) : (
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="h-68 w-full overflow-visible select-none"
              role="img"
              aria-label={`Revenue and orders chart for ${range} range`}
            >
              <defs>
                <linearGradient id={areaGradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0857C3" stopOpacity="0.28" />
                  <stop offset="65%" stopColor="#0857C3" stopOpacity="0.09" />
                  <stop offset="100%" stopColor="#0857C3" stopOpacity="0.0" />
                </linearGradient>

                <linearGradient id={grooveGradId} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#C9D7EA" stopOpacity="0.7" />
                  <stop offset="50%" stopColor="#DDE7F5" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#F5F9FF" stopOpacity="0.85" />
                </linearGradient>

                <linearGradient id={pillarGradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#66A3F2" stopOpacity="0.62" />
                  <stop offset="50%" stopColor="#9EC4F7" stopOpacity="0.44" />
                  <stop offset="100%" stopColor="#DCE9FA" stopOpacity="0.25" />
                </linearGradient>

                <linearGradient id={activePillarGradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1E78F0" />
                  <stop offset="55%" stopColor="#0857C3" />
                  <stop offset="100%" stopColor="#053E8E" />
                </linearGradient>

                <filter id={curveShadowId} x="-15%" y="-20%" width="130%" height="160%">
                  <feDropShadow
                    dx="0"
                    dy="6"
                    stdDeviation="5"
                    floodColor="#0857C3"
                    floodOpacity="0.34"
                  />
                </filter>

                <filter id={pillarShadowId} x="-30%" y="-15%" width="160%" height="140%">
                  <feDropShadow
                    dx="2"
                    dy="3"
                    stdDeviation="2.5"
                    floodColor="#0857C3"
                    floodOpacity="0.2"
                  />
                </filter>

                <filter id={nodeShadowId} x="-50%" y="-50%" width="200%" height="200%">
                  <feDropShadow
                    dx="2"
                    dy="3"
                    stdDeviation="3"
                    floodColor="#0857C3"
                    floodOpacity="0.28"
                  />
                </filter>
              </defs>

              {gridRows.map((row, idx) => (
                <g key={idx}>
                  <line
                    x1={padLeft}
                    y1={row.y}
                    x2={width - padRight}
                    y2={row.y}
                    stroke="#C9D7EA"
                    strokeWidth="1.2"
                    strokeDasharray="5 5"
                  />
                  <line
                    x1={padLeft}
                    y1={row.y + 1.2}
                    x2={width - padRight}
                    y2={row.y + 1.2}
                    stroke="#FFFFFF"
                    strokeWidth="1.2"
                    strokeDasharray="5 5"
                  />
                  <text
                    x={padLeft - 12}
                    y={row.y + 4}
                    textAnchor="end"
                    className="fill-[#5B6E8C] text-[11px] font-bold"
                  >
                    {row.label}
                  </text>
                </g>
              ))}

              {coords.map(({ x, y, pt, idx }) => {
                const isSelected = idx === activeIndex;
                const grooveHeight = Math.max(12, plotHeight);
                const barHeight = Math.max(10, baselineY - y);
                return (
                  <g key={`pillar-${pt.label}-${idx}`}>
                    <rect
                      x={x - grooveWidth / 2}
                      y={padTop}
                      width={grooveWidth}
                      height={grooveHeight}
                      rx={grooveWidth / 2}
                      fill={`url(#${grooveGradId})`}
                      stroke="#FFFFFF"
                      strokeWidth="1"
                      strokeOpacity="0.8"
                    />
                    <rect
                      x={x - pillarWidth / 2}
                      y={y}
                      width={pillarWidth}
                      height={barHeight}
                      rx={pillarWidth / 2}
                      fill={
                        isSelected
                          ? `url(#${activePillarGradId})`
                          : `url(#${pillarGradId})`
                      }
                      stroke={isSelected ? "#7EB6FF" : "#FFFFFF"}
                      strokeWidth={isSelected ? "1.5" : "1"}
                      strokeOpacity={isSelected ? "0.95" : "0.75"}
                      filter={`url(#${pillarShadowId})`}
                    />
                  </g>
                );
              })}

              {areaPath && <path d={areaPath} fill={`url(#${areaGradId})`} />}

              {coords.length >= 2 && (
                <>
                  <path
                    d={smoothLinePath}
                    fill="none"
                    stroke="#0857C3"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    filter={`url(#${curveShadowId})`}
                  />
                  <path
                    d={smoothLinePath}
                    fill="none"
                    stroke="#7EB6FF"
                    strokeOpacity="0.55"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </>
              )}

              {activeCoord && (
                <line
                  x1={activeCoord.x}
                  y1={padTop}
                  x2={activeCoord.x}
                  y2={baselineY}
                  stroke="#0857C3"
                  strokeWidth="1.5"
                  strokeOpacity="0.32"
                  strokeDasharray="3 3"
                />
              )}

              {coords.map(({ x, y, pt, idx }) => {
                const isSelected = idx === activeIndex;
                return (
                  <g key={`${pt.label}-${idx}`}>
                    {isSelected ? (
                      <>
                        <circle
                          cx={x}
                          cy={y}
                          r={15}
                          fill="#0857C3"
                          fillOpacity="0.16"
                        />
                        <circle
                          cx={x}
                          cy={y}
                          r={9.5}
                          fill={`url(#${activePillarGradId})`}
                          stroke="#FFFFFF"
                          strokeWidth="2.5"
                          filter={`url(#${nodeShadowId})`}
                        />
                        <circle cx={x} cy={y} r={3.5} fill="#FFFFFF" />
                      </>
                    ) : (
                      <>
                        <circle
                          cx={x}
                          cy={y}
                          r={7}
                          fill="#F4F8FD"
                          stroke="#FFFFFF"
                          strokeWidth="2"
                          filter={`url(#${nodeShadowId})`}
                        />
                        <circle cx={x} cy={y} r={3.2} fill="#0857C3" />
                      </>
                    )}

                    {isSelected && (
                      <rect
                        x={x - 24}
                        y={height - 26}
                        width={48}
                        height={19}
                        rx={9.5}
                        fill={`url(#${activePillarGradId})`}
                        filter={`url(#${pillarShadowId})`}
                      />
                    )}
                    <text
                      x={x}
                      y={height - 13}
                      textAnchor="middle"
                      className={
                        isSelected
                          ? "fill-white text-[11px] font-bold"
                          : "fill-[#5B6E8C] text-[11px] font-semibold"
                      }
                    >
                      {pt.label}
                    </text>

                    <circle
                      cx={x}
                      cy={y}
                      r={20}
                      fill="transparent"
                      tabIndex={0}
                      role="button"
                      aria-label={`${pt.label}: ${formatCurrency(pt.revenue)}, ${pt.orders} orders`}
                      className="cursor-pointer outline-none"
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onFocus={() => setSelectedIndex(idx)}
                      onClick={() => setSelectedIndex(idx)}
                    />
                  </g>
                );
              })}
            </svg>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function MetricsOverview({
  orders = [],
  customers = [],
  activities = [],
}: {
  orders?: OrderRecord[];
  customers?: CustomerRecord[];
  activities?: ActivityItem[];
}) {
  const totalRevenue = orders.reduce((sum, o) => sum + o.amount, 0);
  const completedCount = orders.filter((o) => o.status === "Completed").length;
  const pendingCount = orders.filter((o) => o.status === "Pending").length;
  const processingCount = orders.filter((o) => o.status === "Processing").length;
  const flaggedCount = orders.filter((o) => o.status === "Flagged").length;
  const activeCustomers = customers.filter((c) => c.active).length;
  const completionRate =
    orders.length > 0
      ? `${((completedCount / orders.length) * 100).toFixed(1)}%`
      : "0%";
  const avgOrder =
    orders.length > 0 ? Math.round(totalRevenue / orders.length) : 0;
  const activeRate =
    customers.length > 0
      ? `${Math.round((activeCustomers / customers.length) * 100)}% active`
      : "0% active";

  const kpis = [
    {
      id: "revenue",
      label: "Total Revenue",
      value: formatCurrency(totalRevenue),
      badge: `${orders.length} ${orders.length === 1 ? "order" : "orders"}`,
      subtitle: `${completedCount} completed · ${pendingCount} pending`,
      icon: DollarSign,
      featured: true,
    },
    {
      id: "active-users",
      label: "Active Customers",
      value: activeCustomers.toLocaleString("en-US"),
      badge: activeRate,
      subtitle: `${customers.length} total customers`,
      icon: Users,
      featured: false,
    },
    {
      id: "total-orders",
      label: "Total Orders",
      value: orders.length.toLocaleString("en-US"),
      badge: `${processingCount} processing`,
      subtitle: `${formatCurrency(avgOrder)} avg order`,
      icon: ShoppingBag,
      featured: false,
    },
    {
      id: "completion-rate",
      label: "Completion Rate",
      value: completionRate,
      badge: `${flaggedCount} flagged`,
      subtitle: `${completedCount} of ${orders.length} completed`,
      icon: Activity,
      featured: false,
    },
  ];

  const quotas = buildLiveQuotas(orders, customers, activities);

  return (
    <section aria-label="Key Performance Metrics" className="space-y-6">
      {/* 4 Sculpted Neumorphic KPI Cards */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((metric) => {
          const Icon = metric.icon;

          if (metric.featured) {
            return (
              <Card
                key={metric.id}
                className="neu-primary neu-pressable overflow-visible rounded-3xl p-6 text-white ring-0"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold tracking-wider text-white/85 uppercase">
                      {metric.label}
                    </p>
                    <p className="text-3xl font-extrabold tracking-tight text-white">
                      {metric.value}
                    </p>
                  </div>
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-full border border-white/25 bg-[#0648A5]/55 text-white shadow-[inset_4px_4px_9px_rgba(3,32,79,0.42),inset_-3px_-3px_7px_rgba(88,164,255,0.34)]">
                    <Icon className="size-5" />
                  </span>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 pt-1">
                  <span className="inline-flex items-center rounded-full border border-white/35 bg-white/18 px-3 py-1 text-xs font-bold text-white shadow-[4px_4px_10px_rgba(3,32,79,0.28),-2px_-2px_6px_rgba(88,164,255,0.28),inset_1px_1px_2px_rgba(255,255,255,0.35)]">
                    {metric.badge}
                  </span>
                  <span className="text-xs font-semibold text-white/90">
                    {metric.subtitle}
                  </span>
                </div>
              </Card>
            );
          }

          return (
            <Card
              key={metric.id}
              className="neu-raised neu-pressable overflow-visible rounded-3xl border-white/90 p-6 ring-0"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <p className="text-xs font-bold tracking-wider text-[#5B6E8C] uppercase">
                    {metric.label}
                  </p>
                  <p className="text-3xl font-extrabold tracking-tight text-[#0F1F3D]">
                    {metric.value}
                  </p>
                </div>
                <span className="neu-inset-deep flex size-12 shrink-0 items-center justify-center rounded-full text-[#0857C3]">
                  <Icon className="size-5" />
                </span>
              </div>

              <div className="mt-5 flex items-center justify-between gap-2 pt-1">
                <span className="neu-badge inline-flex items-center rounded-full px-3 py-1 text-xs font-bold text-[#0857C3]">
                  {metric.badge}
                </span>
                <span className="text-xs font-semibold text-[#5B6E8C]">
                  {metric.subtitle}
                </span>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Interactive Revenue Chart + Side-by-Side Live Quotas & Recent Activity */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <RevenueChartCard orders={orders} />
        </div>

        <Card className="neu-raised-lg overflow-visible rounded-3xl border-white/90 p-6 ring-0 sm:p-7">
          <CardHeader className="px-0 pt-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="neu-inset-deep inline-flex size-11 shrink-0 items-center justify-center rounded-2xl text-[#0857C3]">
                  <Cpu className="size-5" />
                </span>
                <div>
                  <CardTitle className="text-base font-bold text-[#0F1F3D]">
                    Workspace Usage &amp; Activity
                  </CardTitle>
                  <CardDescription className="text-xs font-medium text-[#5B6E8C]">
                    Live database counts &amp; audit feed
                  </CardDescription>
                </div>
              </div>
              <span className="neu-badge inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold text-[#0857C3]">
                <span className="size-2 rounded-full bg-[#0857C3] shadow-[0_0_8px_rgba(8,87,195,0.65)]" />
                Live
              </span>
            </div>
          </CardHeader>

          <CardContent className="space-y-5 px-0 pb-0">
            <div className="space-y-4">
              {quotas.map((quota) => (
                <div key={quota.id} className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#0F1F3D]">
                      {quota.label}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-[#5B6E8C]">
                        <strong className="font-bold text-[#0857C3]">
                          {quota.value}
                        </strong>{" "}
                        / {quota.max} {quota.unit}
                      </span>
                      <span className="neu-badge-inset rounded-full px-2 py-0.5 text-[10px] font-bold text-[#0857C3]">
                        {quota.pct}%
                      </span>
                    </div>
                  </div>
                  <div className="neu-inset-deep h-3.5 w-full overflow-hidden rounded-full p-[2px]">
                    <div
                      className="neu-bar-fill h-full rounded-full transition-all"
                      style={{ width: `${quota.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <Separator className="bg-[#D5E0EE]" />

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold tracking-wider text-[#5B6E8C] uppercase">
                  Recent Activity
                </span>
                <span className="neu-inset flex size-7 items-center justify-center rounded-full text-[#0857C3]">
                  <Clock className="size-3.5" />
                </span>
              </div>

              <div className="space-y-3">
                {activities.length === 0 ? (
                  <div className="neu-inset rounded-2xl p-4 text-center text-xs font-medium text-[#5B6E8C]">
                    No recent activity yet.
                  </div>
                ) : (
                  activities.slice(0, 4).map((item) => (
                    <div
                      key={item.id}
                      className="neu-raised-sm flex items-center gap-3 rounded-2xl p-3"
                    >
                      <span className="neu-inset flex size-8 shrink-0 items-center justify-center rounded-full">
                        <span className="size-2.5 rounded-full bg-[#0857C3] shadow-[0_0_6px_rgba(8,87,195,0.55)]" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-xs font-bold text-[#0F1F3D]">
                            {item.title}
                          </p>
                          <span className="neu-badge-inset shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-[#5B6E8C]">
                            {item.time}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] font-medium text-[#5B6E8C]">
                          {item.detail}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

export function AnalyticsView({
  orders = [],
  customers = [],
  activities = [],
}: {
  orders?: OrderRecord[];
  customers?: CustomerRecord[];
  activities?: ActivityItem[];
}) {
  const quotas = buildLiveQuotas(orders, customers, activities);
  const totalRevenue = orders.reduce((sum, o) => sum + o.amount, 0);

  const serviceBreakdown = React.useMemo(() => {
    const map = new Map<string, { name: string; revenue: number; orders: number }>();
    for (const order of orders) {
      const existing = map.get(order.service);
      if (existing) {
        existing.revenue += order.amount;
        existing.orders += 1;
      } else {
        map.set(order.service, {
          name: order.service,
          revenue: order.amount,
          orders: 1,
        });
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5)
      .map((item) => ({
        ...item,
        share:
          totalRevenue > 0
            ? Math.round((item.revenue / totalRevenue) * 100)
            : 0,
      }));
  }, [orders, totalRevenue]);

  return (
    <section aria-label="Deep Analytics Overview" className="space-y-6">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {quotas.map((quota) => (
          <Card
            key={quota.id}
            className="neu-raised neu-pressable overflow-visible rounded-3xl border-white/90 p-6 ring-0"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="neu-inset-deep flex size-10 shrink-0 items-center justify-center rounded-full text-[#0857C3]">
                  <Cpu className="size-4" />
                </span>
                <span className="text-xs font-bold tracking-wider text-[#5B6E8C] uppercase">
                  {quota.label}
                </span>
              </div>
              <span className="neu-badge inline-flex items-center rounded-full px-3 py-1 text-xs font-bold text-[#0857C3]">
                {quota.pct}%
              </span>
            </div>

            <div className="mt-4 flex items-baseline gap-1.5">
              <span className="text-3xl font-extrabold tracking-tight text-[#0F1F3D]">
                {quota.value}
              </span>
              <span className="text-xs font-semibold text-[#5B6E8C]">
                / {quota.max} {quota.unit}
              </span>
            </div>

            <div className="neu-inset-deep mt-4 h-3.5 w-full overflow-hidden rounded-full p-[2px]">
              <div
                className="neu-bar-fill h-full rounded-full transition-all"
                style={{ width: `${quota.pct}%` }}
              />
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <RevenueChartCard
            orders={orders}
            defaultRange="12M"
            subtitle="Live annualized revenue curve computed from stored orders"
          />
        </div>

        <Card className="neu-raised-lg overflow-visible rounded-3xl border-white/90 p-6 ring-0 sm:p-7">
          <CardHeader className="px-0 pt-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="neu-inset-deep inline-flex size-11 shrink-0 items-center justify-center rounded-2xl text-[#0857C3]">
                  <BarChart3 className="size-5" />
                </span>
                <div>
                  <CardTitle className="text-base font-bold text-[#0F1F3D]">
                    Service Breakdown
                  </CardTitle>
                  <CardDescription className="text-xs font-medium text-[#5B6E8C]">
                    Live revenue share by service
                  </CardDescription>
                </div>
              </div>
              <span className="neu-badge inline-flex items-center rounded-full px-3 py-1 text-xs font-bold text-[#0857C3]">
                <Layers className="mr-1 size-3.5" />
                {serviceBreakdown.length} Services
              </span>
            </div>
          </CardHeader>

          <CardContent className="space-y-4 px-0 pb-0">
            {serviceBreakdown.length === 0 ? (
              <div className="neu-inset rounded-2xl p-6 text-center text-xs font-medium text-[#5B6E8C]">
                No service revenue recorded yet.
              </div>
            ) : (
              serviceBreakdown.map((item) => (
                <div
                  key={item.name}
                  className="neu-raised-sm space-y-2.5 rounded-2xl p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#0F1F3D] truncate">
                      {item.name}
                    </p>
                    <span className="neu-badge inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold text-[#0857C3] shrink-0">
                      {item.share}%
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-[#0F1F3D]">
                      {formatCurrency(item.revenue)}
                    </span>
                    <span className="font-semibold text-[#5B6E8C]">
                      {item.orders} {item.orders === 1 ? "order" : "orders"}
                    </span>
                  </div>

                  <div className="neu-inset-deep h-3.5 w-full overflow-hidden rounded-full p-[2px]">
                    <div
                      className="neu-bar-fill h-full rounded-full transition-all"
                      style={{ width: `${item.share}%` }}
                    />
                  </div>
                </div>
              ))
            )}

            <div className="neu-inset flex items-center justify-between rounded-2xl px-4 py-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#5B6E8C]">
                <ShieldCheck className="size-4 text-[#0857C3]" />
                <span>Total Tracked Revenue</span>
              </div>
              <span className="neu-badge-primary rounded-full px-3 py-1 text-xs font-bold text-white">
                {formatCurrency(totalRevenue)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
