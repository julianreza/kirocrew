"use client";

import * as React from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Clock,
  Cpu,
  DollarSign,
  Layers,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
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
  formatCurrency,
  KPI_METRICS,
  RECENT_ACTIVITY,
  REVENUE_SERIES,
  type RevenuePoint,
  SYSTEM_QUOTAS,
} from "@/lib/dashboard-data";

const BASE_REVENUE = 148920;
const BASE_USERS = 12480;
const BASE_ORDERS = 1842;
const INITIAL_ORDERS_COUNT = 8;
const INITIAL_CUSTOMERS_COUNT = 6;

const KPI_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  revenue: DollarSign,
  "active-users": Users,
  "total-orders": ShoppingBag,
  "conversion-rate": Activity,
};

interface ChannelBreakdownItem {
  id: string;
  name: string;
  revenue: number;
  share: number;
  orders: number;
  delta: string;
  subtitle: string;
}

const CHANNEL_BREAKDOWN: ChannelBreakdownItem[] = [
  {
    id: "direct-enterprise",
    name: "Direct Enterprise",
    revenue: 68450,
    share: 46,
    orders: 742,
    delta: "+18.4%",
    subtitle: "Dedicated clusters & annual SLAs",
  },
  {
    id: "api-integrations",
    name: "API & Integrations",
    revenue: 41680,
    share: 28,
    orders: 538,
    delta: "+14.1%",
    subtitle: "Metered gateway & webhook throughput",
  },
  {
    id: "self-serve-growth",
    name: "Self-Serve Growth",
    revenue: 25320,
    share: 17,
    orders: 384,
    delta: "+9.6%",
    subtitle: "Automated workspace seat upgrades",
  },
  {
    id: "partner-referral",
    name: "Partner Referral",
    revenue: 13470,
    share: 9,
    orders: 178,
    delta: "+6.2%",
    subtitle: "Cloud marketplace & agency cohorts",
  },
];

function isChartRange(val: unknown): val is ChartRange {
  return val === "7D" || val === "30D" || val === "12M";
}

function RevenueChartCard({
  defaultRange = "7D",
  extraRevenue = 0,
  subtitle = "Sculpted native SVG telemetry across settlement windows",
}: {
  defaultRange?: ChartRange;
  extraRevenue?: number;
  subtitle?: string;
}) {
  const [range, setRange] = React.useState<ChartRange>(defaultRange);
  const [selectedIndex, setSelectedIndex] = React.useState<number | null>(null);
  const uid = React.useId().replace(/:/g, "");

  const areaGradId = `${uid}-area`;
  const grooveGradId = `${uid}-groove`;
  const pillarGradId = `${uid}-pillar`;
  const activePillarGradId = `${uid}-pillar-active`;
  const curveShadowId = `${uid}-curve-shadow`;
  const pillarShadowId = `${uid}-pillar-shadow`;
  const nodeShadowId = `${uid}-node-shadow`;

  const baseSeries = REVENUE_SERIES[range];
  const safeBonus = extraRevenue > 0 ? extraRevenue : 0;

  const series: RevenuePoint[] = React.useMemo(() => {
    if (safeBonus <= 0) return baseSeries;
    return baseSeries.map((pt, idx) =>
      idx === baseSeries.length - 1
        ? { ...pt, revenue: pt.revenue + safeBonus, orders: pt.orders + 1 }
        : pt
    );
  }, [baseSeries, safeBonus]);

  const activeIndex =
    selectedIndex !== null && selectedIndex < series.length
      ? selectedIndex
      : series.length - 1;
  const activePoint = series[activeIndex] ?? series[series.length - 1];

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
  const rawMin = Math.min(...revenues);
  const rawMax = Math.max(...revenues);
  const minVal = Math.max(0, Math.floor((rawMin * 0.8) / 1000) * 1000);
  const maxVal = Math.ceil((rawMax * 1.08) / 1000) * 1000 || 1000;
  const span = Math.max(1, maxVal - minVal);

  const coords = series.map((pt, idx) => {
    const x =
      series.length === 1
        ? padLeft + plotWidth / 2
        : padLeft + (idx / (series.length - 1)) * plotWidth;
    const ratio = (pt.revenue - minVal) / span;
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
    if (coords.length === 0) return "";
    const first = coords[0];
    const last = coords[coords.length - 1];
    return `${smoothLinePath} L ${last.x} ${baselineY} L ${first.x} ${baselineY} Z`;
  }, [baselineY, coords, smoothLinePath]);

  const gridRows = [0, 0.33, 0.66, 1].map((step) => {
    const y = Math.round((padTop + step * plotHeight) * 10) / 10;
    const val = Math.round(maxVal - step * span);
    const label = val >= 1000 ? `$${Math.round(val / 1000)}k` : `$${val}`;
    return { y, label };
  });

  const activeCoord = coords[activeIndex] ?? coords[coords.length - 1];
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
      </CardHeader>

      <CardContent className="space-y-5 px-0 pb-0">
        {/* Interactive Neumorphic Tooltip & Summary Readout Bar */}
        <div className="neu-inset flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4">
          <div className="flex items-center gap-3.5">
            <div className="neu-primary flex size-12 shrink-0 items-center justify-center rounded-full text-xs font-bold tracking-wide text-white">
              {activePoint.label}
            </div>
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold tracking-wider text-[#5B6E8C] uppercase">
                  Active Point Readout
                </span>
                <span className="neu-badge inline-flex items-center rounded-full px-3 py-0.5 text-[11px] font-bold text-[#0857C3]">
                  {activePoint.orders.toLocaleString("en-US")} orders
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-extrabold tracking-tight text-[#0F1F3D]">
                  {formatCurrency(activePoint.revenue)}
                </span>
                <span className="text-xs font-medium text-[#5B6E8C]">
                  ({activePoint.label} settlement)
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
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-68 w-full overflow-visible select-none"
            role="img"
            aria-label={`Revenue and orders chart for ${range} range`}
          >
            <defs>
              {/* Soft Cobalt Area Fill beneath Spline */}
              <linearGradient id={areaGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0857C3" stopOpacity="0.28" />
                <stop offset="65%" stopColor="#0857C3" stopOpacity="0.09" />
                <stop offset="100%" stopColor="#0857C3" stopOpacity="0.0" />
              </linearGradient>

              {/* Recessed Vertical Pill Groove Gradient */}
              <linearGradient id={grooveGradId} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#C9D7EA" stopOpacity="0.7" />
                <stop offset="50%" stopColor="#DDE7F5" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#F5F9FF" stopOpacity="0.85" />
              </linearGradient>

              {/* Sculpted Extruded Pillar Bar Gradient (Inactive) */}
              <linearGradient id={pillarGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#66A3F2" stopOpacity="0.62" />
                <stop offset="50%" stopColor="#9EC4F7" stopOpacity="0.44" />
                <stop offset="100%" stopColor="#DCE9FA" stopOpacity="0.25" />
              </linearGradient>

              {/* Sculpted Extruded Cobalt Pillar Bar Gradient (Selected) */}
              <linearGradient id={activePillarGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1E78F0" />
                <stop offset="55%" stopColor="#0857C3" />
                <stop offset="100%" stopColor="#053E8E" />
              </linearGradient>

              {/* 3D Floating Spline Drop Shadow */}
              <filter
                id={curveShadowId}
                x="-15%"
                y="-20%"
                width="130%"
                height="160%"
              >
                <feDropShadow
                  dx="0"
                  dy="6"
                  stdDeviation="5"
                  floodColor="#0857C3"
                  floodOpacity="0.34"
                />
              </filter>

              {/* 3D Pillar Elevation Filter */}
              <filter
                id={pillarShadowId}
                x="-30%"
                y="-15%"
                width="160%"
                height="140%"
              >
                <feDropShadow
                  dx="2"
                  dy="3"
                  stdDeviation="2.5"
                  floodColor="#0857C3"
                  floodOpacity="0.2"
                />
              </filter>

              {/* 3D Neumorphic Dome Node Filter */}
              <filter
                id={nodeShadowId}
                x="-50%"
                y="-50%"
                width="200%"
                height="200%"
              >
                <feDropShadow
                  dx="2"
                  dy="3"
                  stdDeviation="3"
                  floodColor="#0857C3"
                  floodOpacity="0.28"
                />
              </filter>
            </defs>

            {/* Carved Horizontal Reference Grooves (Double-line Neumorphic Etch) */}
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

            {/* Recessed Vertical Pill Grooves + Sculpted Rounded Vertical Pillar Bars */}
            {coords.map(({ x, y, pt, idx }) => {
              const isSelected = idx === activeIndex;
              const grooveHeight = Math.max(12, plotHeight);
              const barHeight = Math.max(10, baselineY - y);
              return (
                <g key={`pillar-${pt.label}`}>
                  {/* Recessed vertical track slot carved into the chart well */}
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
                  {/* Sculpted extruded vertical pillar bar inside the groove */}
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

            {/* Gradient Area Fill */}
            <path d={areaPath} fill={`url(#${areaGradId})`} />

            {/* 3D Floating Cobalt Spline Curve with SVG Drop Shadow + Specular Top Highlight */}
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

            {/* Active Vertical Telemetry Guideline */}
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

            {/* Sculpted 3D Neumorphic Dome Nodes & X-Axis Pill Labels */}
            {coords.map(({ x, y, pt, idx }) => {
              const isSelected = idx === activeIndex;
              return (
                <g key={pt.label}>
                  {isSelected ? (
                    <>
                      {/* Outer pulsing cobalt glow halo */}
                      <circle
                        cx={x}
                        cy={y}
                        r={15}
                        fill="#0857C3"
                        fillOpacity="0.16"
                      />
                      {/* Extruded Cobalt Medallion Dome */}
                      <circle
                        cx={x}
                        cy={y}
                        r={9.5}
                        fill={`url(#${activePillarGradId})`}
                        stroke="#FFFFFF"
                        strokeWidth="2.5"
                        filter={`url(#${nodeShadowId})`}
                      />
                      {/* Crisp White Core Dot */}
                      <circle cx={x} cy={y} r={3.5} fill="#FFFFFF" />
                    </>
                  ) : (
                    <>
                      {/* Extruded White Neumorphic Dome Ring */}
                      <circle
                        cx={x}
                        cy={y}
                        r={7}
                        fill="#F4F8FD"
                        stroke="#FFFFFF"
                        strokeWidth="2"
                        filter={`url(#${nodeShadowId})`}
                      />
                      {/* Cobalt Core */}
                      <circle cx={x} cy={y} r={3.2} fill="#0857C3" />
                    </>
                  )}

                  {/* X-Axis Label (Sculpted Cobalt Pill when Active) */}
                  {isSelected && (
                    <rect
                      x={x - 20}
                      y={height - 26}
                      width={40}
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

                  {/* Accessible Hit Target */}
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
        </div>
      </CardContent>
    </Card>
  );
}

export function MetricsOverview({
  ordersCount,
  extraRevenue,
  customersCount,
  activities = RECENT_ACTIVITY,
}: {
  ordersCount?: number;
  extraRevenue?: number;
  customersCount?: number;
  activities?: ActivityItem[];
}) {
  const dynamicRevenue = Math.max(0, BASE_REVENUE + (extraRevenue ?? 0));
  const dynamicOrders =
    ordersCount !== undefined
      ? Math.max(0, BASE_ORDERS + (ordersCount - INITIAL_ORDERS_COUNT))
      : BASE_ORDERS;
  const dynamicUsers =
    customersCount !== undefined
      ? Math.max(0, BASE_USERS + (customersCount - INITIAL_CUSTOMERS_COUNT))
      : BASE_USERS;

  return (
    <section aria-label="Key Performance Metrics" className="space-y-6">
      {/* 4 Sculpted Neumorphic KPI Cards */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {KPI_METRICS.map((metric) => {
          const Icon = KPI_ICONS[metric.id] ?? Sparkles;
          const isUp = metric.trend === "up";
          const TrendIcon = isUp ? ArrowUpRight : ArrowDownRight;

          let displayValue = metric.value;
          if (metric.id === "revenue") {
            displayValue = formatCurrency(dynamicRevenue);
          } else if (metric.id === "active-users") {
            displayValue = dynamicUsers.toLocaleString("en-US");
          } else if (metric.id === "total-orders") {
            displayValue = dynamicOrders.toLocaleString("en-US");
          }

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
                      {displayValue}
                    </p>
                  </div>
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-full border border-white/25 bg-[#0648A5]/55 text-white shadow-[inset_4px_4px_9px_rgba(3,32,79,0.42),inset_-3px_-3px_7px_rgba(88,164,255,0.34)]">
                    <Icon className="size-5" />
                  </span>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 pt-1">
                  <span className="inline-flex items-center rounded-full border border-white/35 bg-white/18 px-3 py-1 text-xs font-bold text-white shadow-[4px_4px_10px_rgba(3,32,79,0.28),-2px_-2px_6px_rgba(88,164,255,0.28),inset_1px_1px_2px_rgba(255,255,255,0.35)]">
                    <TrendIcon className="mr-1 size-3.5" />
                    {metric.delta}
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
                    {displayValue}
                  </p>
                </div>
                <span className="neu-inset-deep flex size-12 shrink-0 items-center justify-center rounded-full text-[#0857C3]">
                  <Icon className="size-5" />
                </span>
              </div>

              <div className="mt-5 flex items-center justify-between gap-2 pt-1">
                <span
                  className={
                    isUp
                      ? "neu-badge inline-flex items-center rounded-full px-3 py-1 text-xs font-bold text-[#0857C3]"
                      : "neu-badge inline-flex items-center rounded-full px-3 py-1 text-xs font-bold text-[#3B5175]"
                  }
                >
                  <TrendIcon className="mr-1 size-3.5" />
                  {metric.delta}
                </span>
                <span className="text-xs font-semibold text-[#5B6E8C]">
                  {metric.subtitle}
                </span>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Interactive Revenue Chart + Side-by-Side System Quotas & Recent Activity */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <RevenueChartCard extraRevenue={extraRevenue} />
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
                    System Quotas &amp; Activity
                  </CardTitle>
                  <CardDescription className="text-xs font-medium text-[#5B6E8C]">
                    Cluster allocation &amp; live audit feed
                  </CardDescription>
                </div>
              </div>
              <span className="neu-badge inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold text-[#0857C3]">
                <span className="size-2 rounded-full bg-[#0857C3] shadow-[0_0_8px_rgba(8,87,195,0.65)]" />
                Healthy
              </span>
            </div>
          </CardHeader>

          <CardContent className="space-y-5 px-0 pb-0">
            {/* System Quotas with deep carved .neu-inset-deep channels and glossy .neu-bar-fill cobalt tubes */}
            <div className="space-y-4">
              {SYSTEM_QUOTAS.map((quota) => {
                const pct = Math.min(
                  100,
                  Math.round((quota.value / quota.max) * 100)
                );
                return (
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
                          {pct}%
                        </span>
                      </div>
                    </div>
                    <div className="neu-inset-deep h-3.5 w-full overflow-hidden rounded-full p-[2px]">
                      <div
                        className="neu-bar-fill h-full rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <Separator className="bg-[#D5E0EE]" />

            {/* Extruded Tactile Recent Activity Cards */}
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
                {activities.slice(0, 4).map((item) => (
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
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

export function AnalyticsView({
  extraRevenue = 0,
}: {
  extraRevenue?: number;
}) {
  return (
    <section aria-label="Deep Analytics Overview" className="space-y-6">
      {/* SYSTEM_QUOTAS Sculpted Summary Cards */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {SYSTEM_QUOTAS.map((quota) => {
          const pct = Math.min(
            100,
            Math.round((quota.value / quota.max) * 100)
          );
          return (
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
                  {pct}% used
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
                  style={{ width: `${pct}%` }}
                />
              </div>
            </Card>
          );
        })}
      </div>

      {/* Expanded Native SVG Revenue Chart + Channel Performance Breakdown */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <RevenueChartCard
            defaultRange="12M"
            extraRevenue={extraRevenue}
            subtitle="Annualized revenue curve & order velocity across all billing cohorts"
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
                    Channel Performance
                  </CardTitle>
                  <CardDescription className="text-xs font-medium text-[#5B6E8C]">
                    Attribution share &amp; conversion velocity
                  </CardDescription>
                </div>
              </div>
              <span className="neu-badge inline-flex items-center rounded-full px-3 py-1 text-xs font-bold text-[#0857C3]">
                <Layers className="mr-1 size-3.5" />4 Channels
              </span>
            </div>
          </CardHeader>

          <CardContent className="space-y-4 px-0 pb-0">
            {CHANNEL_BREAKDOWN.map((channel) => (
              <div
                key={channel.id}
                className="neu-raised-sm space-y-2.5 rounded-2xl p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#0F1F3D]">
                      {channel.name}
                    </p>
                    <p className="text-[11px] font-medium text-[#5B6E8C]">
                      {channel.subtitle}
                    </p>
                  </div>
                  <span className="neu-badge inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold text-[#0857C3]">
                    {channel.delta}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="font-extrabold text-[#0F1F3D]">
                    {formatCurrency(channel.revenue)}
                  </span>
                  <span className="font-semibold text-[#5B6E8C]">
                    {channel.orders} orders &bull;{" "}
                    <strong className="font-bold text-[#0857C3]">
                      {channel.share}%
                    </strong>
                  </span>
                </div>

                <div className="neu-inset-deep h-3.5 w-full overflow-hidden rounded-full p-[2px]">
                  <div
                    className="neu-bar-fill h-full rounded-full transition-all"
                    style={{ width: `${channel.share}%` }}
                  />
                </div>
              </div>
            ))}

            <div className="neu-inset flex items-center justify-between rounded-2xl px-4 py-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#5B6E8C]">
                <ShieldCheck className="size-4 text-[#0857C3]" />
                <span>Net Attribution Integrity</span>
              </div>
              <span className="neu-badge-primary rounded-full px-3 py-1 text-xs font-bold text-white">
                99.8% SLA
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
