export type NavSection =
  | "overview"
  | "orders"
  | "customers"
  | "analytics"
  | "settings";

export type OrderStatus = "Completed" | "Pending" | "Processing" | "Flagged";

export type ChartRange = "7D" | "30D" | "12M";

export interface KpiMetric {
  id: string;
  label: string;
  value: string;
  delta: string;
  trend: "up" | "down";
  subtitle: string;
  featured?: boolean;
}

export interface RevenuePoint {
  label: string;
  revenue: number;
  orders: number;
}

export interface OrderRecord {
  id: string;
  customer: string;
  email: string;
  service: string;
  date: string;
  amount: number;
  status: OrderStatus;
}

export interface CustomerRecord {
  id: string;
  name: string;
  email: string;
  plan: "Enterprise" | "Growth" | "Starter";
  spent: number;
  joined: string;
  active: boolean;
}

export interface CustomersListResponse {
  data: CustomerRecord[];
  summary: { activeCount: number; inactiveCount: number };
}

export interface ActivityItem {
  id: string;
  title: string;
  detail: string;
  time: string;
}

export interface SystemQuota {
  id: string;
  label: string;
  value: number;
  max: number;
  unit: string;
}

export interface WorkspaceSettings {
  workspaceName: string;
  adminEmail: string;
  orderAlerts: boolean;
  weeklyDigest: boolean;
  flaggedReview: boolean;
}

export const KPI_METRICS: KpiMetric[] = [
  {
    id: "revenue",
    label: "Total Revenue",
    value: "$148,920",
    delta: "+14.2%",
    trend: "up",
    subtitle: "vs. last 30 days",
    featured: true,
  },
  {
    id: "active-users",
    label: "Active Users",
    value: "12,480",
    delta: "+8.6%",
    trend: "up",
    subtitle: "2,140 online today",
  },
  {
    id: "total-orders",
    label: "Total Orders",
    value: "1,842",
    delta: "+5.1%",
    trend: "up",
    subtitle: "96.4% fulfilled on time",
  },
  {
    id: "conversion-rate",
    label: "Conversion Rate",
    value: "4.38%",
    delta: "-0.3%",
    trend: "down",
    subtitle: "Checkout to paid",
  },
];

export const REVENUE_SERIES: Record<ChartRange, RevenuePoint[]> = {
  "7D": [
    { label: "Mon", revenue: 18400, orders: 212 },
    { label: "Tue", revenue: 21200, orders: 248 },
    { label: "Wed", revenue: 19650, orders: 229 },
    { label: "Thu", revenue: 24800, orders: 286 },
    { label: "Fri", revenue: 27900, orders: 318 },
    { label: "Sat", revenue: 20150, orders: 241 },
    { label: "Sun", revenue: 16820, orders: 198 },
  ],
  "30D": [
    { label: "Wk 1", revenue: 31200, orders: 368 },
    { label: "Wk 2", revenue: 35800, orders: 412 },
    { label: "Wk 3", revenue: 33400, orders: 389 },
    { label: "Wk 4", revenue: 41600, orders: 482 },
    { label: "Wk 5", revenue: 38900, orders: 451 },
    { label: "Wk 6", revenue: 44100, orders: 514 },
    { label: "Wk 7", revenue: 46800, orders: 540 },
    { label: "Wk 8", revenue: 49200, orders: 571 },
  ],
  "12M": [
    { label: "Jan", revenue: 94200, orders: 1120 },
    { label: "Feb", revenue: 98600, orders: 1185 },
    { label: "Mar", revenue: 106400, orders: 1260 },
    { label: "Apr", revenue: 112800, orders: 1340 },
    { label: "May", revenue: 118500, orders: 1410 },
    { label: "Jun", revenue: 124900, orders: 1495 },
    { label: "Jul", revenue: 121300, orders: 1442 },
    { label: "Aug", revenue: 130400, orders: 1560 },
    { label: "Sep", revenue: 136200, orders: 1624 },
    { label: "Oct", revenue: 141800, orders: 1705 },
    { label: "Nov", revenue: 145100, orders: 1780 },
    { label: "Dec", revenue: 148920, orders: 1842 },
  ],
};

export const INITIAL_ORDERS: OrderRecord[] = [
  {
    id: "ORD-8421",
    customer: "Clara Lindqvist",
    email: "clara@nordiccloud.io",
    service: "Enterprise Cluster",
    date: "Nov 28, 2026",
    amount: 4200,
    status: "Completed",
  },
  {
    id: "ORD-8420",
    customer: "Marcus Vance",
    email: "mvance@vergepay.com",
    service: "Dedicated API Gateway",
    date: "Nov 28, 2026",
    amount: 1850,
    status: "Processing",
  },
  {
    id: "ORD-8419",
    customer: "Aiko Takahashi",
    email: "aiko@kurostudio.jp",
    service: "Growth Workspace",
    date: "Nov 27, 2026",
    amount: 640,
    status: "Completed",
  },
  {
    id: "ORD-8418",
    customer: "Devon Brooks",
    email: "devon@fieldops.co",
    service: "Edge Telemetry Pack",
    date: "Nov 27, 2026",
    amount: 920,
    status: "Pending",
  },
  {
    id: "ORD-8417",
    customer: "Soraia Mendes",
    email: "soraia@solaris.pt",
    service: "Enterprise Cluster",
    date: "Nov 26, 2026",
    amount: 4200,
    status: "Completed",
  },
  {
    id: "ORD-8416",
    customer: "Liam O'Connor",
    email: "liam@dublinfintech.ie",
    service: "Compliance Audit Add-on",
    date: "Nov 26, 2026",
    amount: 1490,
    status: "Flagged",
  },
  {
    id: "ORD-8415",
    customer: "Nadia Al-Mansoor",
    email: "nadia@oasisdata.ae",
    service: "Growth Workspace",
    date: "Nov 25, 2026",
    amount: 640,
    status: "Completed",
  },
  {
    id: "ORD-8414",
    customer: "Henrik Solberg",
    email: "henrik@fjordanalytics.no",
    service: "Dedicated API Gateway",
    date: "Nov 25, 2026",
    amount: 1850,
    status: "Processing",
  },
];

export const CUSTOMERS: CustomerRecord[] = [
  {
    id: "CUS-101",
    name: "Clara Lindqvist",
    email: "clara@nordiccloud.io",
    plan: "Enterprise",
    spent: 28400,
    joined: "Jan 14, 2026",
    active: true,
  },
  {
    id: "CUS-102",
    name: "Marcus Vance",
    email: "mvance@vergepay.com",
    plan: "Enterprise",
    spent: 19650,
    joined: "Mar 02, 2026",
    active: true,
  },
  {
    id: "CUS-103",
    name: "Aiko Takahashi",
    email: "aiko@kurostudio.jp",
    plan: "Growth",
    spent: 7680,
    joined: "May 19, 2026",
    active: true,
  },
  {
    id: "CUS-104",
    name: "Devon Brooks",
    email: "devon@fieldops.co",
    plan: "Growth",
    spent: 5420,
    joined: "Jul 08, 2026",
    active: true,
  },
  {
    id: "CUS-105",
    name: "Liam O'Connor",
    email: "liam@dublinfintech.ie",
    plan: "Starter",
    spent: 2190,
    joined: "Sep 21, 2026",
    active: false,
  },
  {
    id: "CUS-106",
    name: "Nadia Al-Mansoor",
    email: "nadia@oasisdata.ae",
    plan: "Enterprise",
    spent: 24900,
    joined: "Feb 11, 2026",
    active: true,
  },
];

export const RECENT_ACTIVITY: ActivityItem[] = [
  {
    id: "ACT-01",
    title: "Enterprise renewal settled",
    detail: "NordicCloud renewed 12-month cluster license ($4,200)",
    time: "12m ago",
  },
  {
    id: "ACT-02",
    title: "Order flagged for review",
    detail: "ORD-8416 triggered manual billing verification",
    time: "44m ago",
  },
  {
    id: "ACT-03",
    title: "API gateway provisioned",
    detail: "Dedicated EU-West endpoint deployed for VergePay",
    time: "2h ago",
  },
  {
    id: "ACT-04",
    title: "New workspace onboarded",
    detail: "KuroStudio added 8 team seats on Growth plan",
    time: "5h ago",
  },
  {
    id: "ACT-05",
    title: "Weekly payout completed",
    detail: "$38,450 transferred to primary settlement account",
    time: "1d ago",
  },
];

export const SYSTEM_QUOTAS: SystemQuota[] = [
  {
    id: "api-requests",
    label: "API Requests",
    value: 742,
    max: 1000,
    unit: "k / mo",
  },
  {
    id: "storage",
    label: "Object Storage",
    value: 318,
    max: 500,
    unit: "GB",
  },
  {
    id: "bandwidth",
    label: "Edge Bandwidth",
    value: 1.8,
    max: 3.0,
    unit: "TB",
  },
  {
    id: "seats",
    label: "Admin Seats",
    value: 14,
    max: 20,
    unit: "seats",
  },
];

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

/** POST /api/orders accepts finite numbers or numeric strings that round to a positive PostgreSQL integer. */
export type CreateOrderRequest = Pick<OrderRecord, "customer" | "email" | "service"> &
  Partial<Pick<OrderRecord, "id" | "date" | "status">> & {
    amount: number | string;
  };

/** GET /api/orders applies status and q to data only. */
export interface OrdersListResponse {
  data: OrderRecord[];
  summary: {
    /** Exact count of all Flagged orders visible to the caller. */
    flaggedCount: number;
  };
}
