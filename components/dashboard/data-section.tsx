"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Check, RefreshCw, Trash2, TriangleAlert } from "lucide-react";
import { cn } from "cn";

import {
  CUSTOMERS,
  type CustomerRecord,
  type CustomersListResponse,
  formatCurrency,
  type OrderRecord,
  type OrdersListResponse,
  type OrderStatus,
  type WorkspaceSettings,
} from "@/lib/dashboard-data";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const STATUS_FILTERS: Array<"All" | OrderStatus> = [
  "All",
  "Completed",
  "Pending",
  "Processing",
  "Flagged",
];

const NEXT_STATUS: Record<OrderStatus, OrderStatus> = {
  Pending: "Processing",
  Processing: "Completed",
  Completed: "Flagged",
  Flagged: "Pending",
};

const STATUS_BADGE_CLASSES: Record<OrderStatus, string> = {
  Completed: "neu-badge-primary neu-pressable border-0",
  Processing: "neu-badge neu-pressable border-0 text-[#0857C3]",
  Pending: "neu-badge-inset neu-pressable border-0 text-[#3B5175]",
  Flagged: "neu-badge neu-pressable border-0 text-destructive",
};

type AmountSort = "default" | "desc" | "asc";

// Overview and Directory mount separate tables while sharing the same order rows.
const initialOrderCountSnapshot = { pendingChanges: 0, generation: 0, flaggedOffset: 0 };
let orderCountSnapshot = initialOrderCountSnapshot;
const orderCountListeners = new Set<() => void>();

function subscribeToOrderCount(listener: () => void) {
  orderCountListeners.add(listener);
  return () => {
    orderCountListeners.delete(listener);
  };
}

function getOrderCountSnapshot() {
  return orderCountSnapshot;
}

function getInitialOrderCountSnapshot() {
  return initialOrderCountSnapshot;
}

function updateOrderCountSnapshot(update: Partial<typeof initialOrderCountSnapshot>) {
  orderCountSnapshot = { ...orderCountSnapshot, ...update };
  orderCountListeners.forEach((listener) => listener());
}

async function trackOrderChange(change: () => void | Promise<void>) {
  updateOrderCountSnapshot({
    pendingChanges: orderCountSnapshot.pendingChanges + 1,
    generation: orderCountSnapshot.generation + 1,
  });
  try {
    await change();
  } finally {
    updateOrderCountSnapshot({ pendingChanges: orderCountSnapshot.pendingChanges - 1 });
  }
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function OrdersTableSection({
  orders,
  searchQuery,
  onStatusChange,
  onDeleteOrder,
  compact,
}: {
  orders: OrderRecord[];
  searchQuery: string;
  onStatusChange?: (id: string, status: OrderStatus) => void | Promise<void>;
  onDeleteOrder?: (id: string) => void | Promise<void>;
  compact?: boolean;
}) {
  const [statusFilter, setStatusFilter] = React.useState<"All" | OrderStatus>("All");
  const [amountSort, setAmountSort] = React.useState<AmountSort>("default");

  const { pendingChanges, generation, flaggedOffset } = React.useSyncExternalStore(
    subscribeToOrderCount,
    getOrderCountSnapshot,
    getInitialOrderCountSnapshot,
  );
  const localFlaggedCount = orders.filter((order) => order.status === "Flagged").length;
  const flaggedCount = Math.max(0, localFlaggedCount + flaggedOffset);

  React.useEffect(() => {
    if (compact || pendingChanges > 0) return;
    const controller = new AbortController();

    async function refreshFlaggedCount() {
      try {
        const response = await fetch("/api/orders", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Orders summary unavailable");
        const payload: OrdersListResponse = await response.json();
        const count = payload?.summary?.flaggedCount;
        if (!Number.isSafeInteger(count) || count < 0) throw new Error("Invalid flagged count");
        if (
          !controller.signal.aborted &&
          orderCountSnapshot.pendingChanges === 0 &&
          orderCountSnapshot.generation === generation
        ) {
          // Preserve the global total as optimistic updates change the local rows.
          updateOrderCountSnapshot({ flaggedOffset: count - localFlaggedCount });
        }
      } catch {
        // Keep the last valid offset, or fall back to the local count on initial failure.
      }
    }

    void refreshFlaggedCount();
    return () => controller.abort();
  }, [compact, generation, localFlaggedCount, pendingChanges]);

  const filteredOrders = React.useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = orders.filter((order) => {
      if (statusFilter !== "All" && order.status !== statusFilter) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        order.id.toLowerCase().includes(query) ||
        order.customer.toLowerCase().includes(query) ||
        order.email.toLowerCase().includes(query) ||
        order.service.toLowerCase().includes(query)
      );
    });

    const sorted =
      amountSort === "default"
        ? filtered
        : [...filtered].sort((a, b) =>
            amountSort === "asc" ? a.amount - b.amount : b.amount - a.amount
          );

    return compact ? sorted.slice(0, 5) : sorted;
  }, [orders, searchQuery, statusFilter, amountSort, compact]);

  const cycleSort = () => {
    setAmountSort((prev) =>
      prev === "default" ? "desc" : prev === "desc" ? "asc" : "default"
    );
  };

  const SortIcon =
    amountSort === "asc" ? ArrowUp : amountSort === "desc" ? ArrowDown : ArrowUpDown;

  return (
    <Card className="neu-raised-lg rounded-3xl border-0 ring-0 py-5 gap-4">
      <CardHeader className="px-5 sm:px-6 gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-base font-semibold text-foreground">
                {compact ? "Recent Orders" : "Orders Directory"}
              </CardTitle>
              {!compact && (
                <Badge
                  variant="outline"
                  role="status"
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-xs tabular-nums",
                    flaggedCount > 0
                      ? "border-amber-300 bg-amber-50 text-amber-900"
                      : "border-border text-muted-foreground"
                  )}
                >
                  <TriangleAlert aria-hidden="true" className="size-3.5" />
                  {flaggedCount} flagged {flaggedCount === 1 ? "order" : "orders"}
                </Badge>
              )}
            </div>
            <CardDescription className="text-xs text-muted-foreground mt-0.5">
              {filteredOrders.length} {filteredOrders.length === 1 ? "order" : "orders"} shown
              {compact ? " (top 5)" : ""}
            </CardDescription>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={cycleSort}
            className="neu-raised-sm neu-pressable rounded-xl px-3 text-xs font-medium text-foreground self-start sm:self-auto"
          >
            <SortIcon className="size-3.5 text-[#0857C3]" />
            <span>
              Amount
              {amountSort === "desc"
                ? ": High–Low"
                : amountSort === "asc"
                  ? ": Low–High"
                  : ""}
            </span>
          </Button>
        </div>

        <div className="neu-inset inline-flex flex-wrap items-center gap-1.5 rounded-2xl p-1.5 w-fit">
          {STATUS_FILTERS.map((status) => {
            const isActive = statusFilter === status;
            const isFlaggedToggle = !compact && status === "Flagged";
            return (
              <Button
                key={status}
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => setStatusFilter(isFlaggedToggle && isActive ? "All" : status)}
                aria-pressed={isActive}
                className={cn(
                  "neu-pressable rounded-xl px-3 h-7 text-xs font-medium transition-all",
                  isActive
                    ? "neu-primary text-white hover:text-white"
                    : "neu-raised-sm text-muted-foreground hover:text-foreground"
                )}
              >
                {isFlaggedToggle ? "Flagged Only" : status}
              </Button>
            );
          })}
        </div>
      </CardHeader>

      <CardContent className="px-3 sm:px-5">
        <div className="neu-inset rounded-2xl p-2 sm:p-3">
          <Table>
          <TableHeader>
            <TableRow className="border-b border-border/70 hover:bg-transparent">
              <TableHead className="px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Order ID
              </TableHead>
              <TableHead className="px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Customer
              </TableHead>
              <TableHead className="px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Service
              </TableHead>
              <TableHead className="px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Date
              </TableHead>
              <TableHead className="px-3 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Amount
              </TableHead>
              <TableHead className="px-3 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Status
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {filteredOrders.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={6} className="py-10 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <p className="text-sm font-medium text-foreground">
                      No matching orders found
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Try adjusting your search query or clearing the status filter.
                    </p>
                    {statusFilter !== "All" && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={() => setStatusFilter("All")}
                        className="neu-raised-sm neu-pressable mt-1 rounded-full px-3 text-xs text-[#0857C3]"
                      >
                        Show all statuses
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filteredOrders.map((order) => {
                const nextStatus = NEXT_STATUS[order.status];
                const badge = (
                  <Badge
                    variant="outline"
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-xs font-medium",
                      STATUS_BADGE_CLASSES[order.status],
                      onStatusChange && "gap-1.5 pr-2"
                    )}
                  >
                    <span>{order.status}</span>
                    {onStatusChange && <RefreshCw className="size-2.5 opacity-70" />}
                  </Badge>
                );

                return (
                  <TableRow
                    key={order.id}
                    className="border-b border-border/50 hover:bg-[#F4F8FE]/80 hover:shadow-[4px_4px_10px_rgba(8,87,195,0.12),-4px_-4px_10px_#FFFFFF] transition-all"
                  >
                    <TableCell className="px-3 py-3 font-mono text-xs font-semibold text-[#0857C3]">
                      {order.id}
                    </TableCell>
                    <TableCell className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar
                          size="default"
                          className="neu-raised-sm rounded-full p-0.5 after:border-[#C5DCFA]"
                        >
                          <AvatarFallback className="bg-[#E8F0FC] text-[#0857C3] text-xs font-semibold">
                            {getInitials(order.customer)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-foreground truncate">
                            {order.customer}
                          </div>
                          <div className="text-xs text-muted-foreground truncate">
                            {order.email}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="px-3 py-3 text-sm text-foreground">
                      {order.service}
                    </TableCell>
                    <TableCell className="px-3 py-3 text-xs text-muted-foreground">
                      {order.date}
                    </TableCell>
                    <TableCell className="px-3 py-3 text-right font-medium tabular-nums text-foreground">
                      {formatCurrency(order.amount)}
                    </TableCell>
                    <TableCell className="px-3 py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        {onStatusChange ? (
                          <button
                            type="button"
                            onClick={() => {
                              void trackOrderChange(() => onStatusChange(order.id, nextStatus));
                            }}
                            aria-label={`Cycle status for ${order.id} from ${order.status} to ${nextStatus}`}
                            title={`Click to set status to ${nextStatus}`}
                            className="inline-flex cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0857C3]"
                          >
                            {badge}
                          </button>
                        ) : (
                          badge
                        )}
                        {onDeleteOrder && (
                          <button
                            type="button"
                            onClick={() => {
                              void trackOrderChange(() => onDeleteOrder(order.id));
                            }}
                            aria-label={`Delete order ${order.id}`}
                            title={`Delete ${order.id}`}
                            className="neu-raised-sm neu-pressable inline-flex size-7 items-center justify-center rounded-full text-muted-foreground hover:text-destructive cursor-pointer"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
        </div>
      </CardContent>
    </Card>
  );
}

const CUSTOMER_PLAN_FILTERS = ["Enterprise", "Growth", "Starter"] as const;

export function CustomersView({
  searchQuery,
  customers = CUSTOMERS,
  onToggleActive,
  onDeleteCustomer,
  useApiSummary = false,
}: {
  searchQuery: string;
  customers?: CustomerRecord[];
  onToggleActive?: (id: string, active: boolean) => void | Promise<void>;
  onDeleteCustomer?: (id: string) => void | Promise<void>;
  useApiSummary?: boolean;
}) {
  const [planFilter, setPlanFilter] = React.useState("");
  const [inactiveOnly, setInactiveOnly] = React.useState(false);
  const [pendingChanges, setPendingChanges] = React.useState(0);
  const [inactiveCount, setInactiveCount] = React.useState<number | null>(null);
  const localInactiveCount = customers.filter((customer) => !customer.active).length;

  React.useEffect(() => {
    if (!useApiSummary || pendingChanges > 0) return;
    const controller = new AbortController();

    async function refreshInactiveCount() {
      try {
        const response = await fetch("/api/customers", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Customers summary unavailable");
        const payload: CustomersListResponse = await response.json();
        const count = payload?.summary?.inactiveCount;
        if (!Number.isSafeInteger(count) || count < 0) {
          throw new Error("Invalid inactive customer count");
        }
        if (!controller.signal.aborted) setInactiveCount(count);
      } catch {
        if (!controller.signal.aborted) setInactiveCount(null);
      }
    }

    void refreshInactiveCount();
    return () => controller.abort();
  }, [customers, pendingChanges, useApiSummary]);

  async function trackCustomerChange(change: () => void | Promise<void>) {
    setPendingChanges((count) => count + 1);
    try {
      await change();
    } finally {
      setPendingChanges((count) => count - 1);
    }
  }

  const filteredCustomers = React.useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return customers.filter((customer) => {
      if (planFilter && customer.plan !== planFilter) return false;
      if (inactiveOnly && customer.active) return false;
      return (
        !query ||
        customer.name.toLowerCase().includes(query) ||
        customer.email.toLowerCase().includes(query) ||
        customer.plan.toLowerCase().includes(query)
      );
    });
  }, [customers, searchQuery, planFilter, inactiveOnly]);
  const badgeCount = useApiSummary ? inactiveCount ?? localInactiveCount : localInactiveCount;

  const controls = (
    <div className="flex flex-wrap items-center gap-3">
      <label className="flex items-center gap-2 text-sm font-medium">
        Plan
        <select
          className="neu-raised-sm h-8 rounded-xl px-2 text-sm"
          value={planFilter}
          onChange={(event) => setPlanFilter(event.target.value)}
        >
          <option value="">All plans</option>
          {CUSTOMER_PLAN_FILTERS.map((plan) => (
            <option key={plan} value={plan}>{plan}</option>
          ))}
        </select>
      </label>
      <Button
        type="button"
        variant={inactiveOnly ? "default" : "outline"}
        size="sm"
        aria-pressed={inactiveOnly}
        onClick={() => setInactiveOnly((value) => !value)}
      >
        Inactive Only
      </Button>
      <Badge variant="outline" role="status" className="tabular-nums">
        {badgeCount} inactive {badgeCount === 1 ? "customer" : "customers"}
      </Badge>
    </div>
  );
  const directory = filteredCustomers.length === 0 ? (
    <Card className="neu-raised rounded-3xl border-0 ring-0 py-12 text-center">
      <CardContent className="flex flex-col items-center gap-1.5">
        <p className="text-sm font-medium text-foreground">No matching customers</p>
        <p className="text-xs text-muted-foreground">
          Try a different search or change the filters.
        </p>
      </CardContent>
    </Card>
  ) : (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
      {filteredCustomers.map((customer) => (
        <Card
          key={customer.id}
          className="neu-raised rounded-3xl border-0 ring-0 py-5 gap-4"
        >
          <CardHeader className="px-5 flex flex-row items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Avatar
                size="lg"
                className="neu-raised-sm rounded-full p-0.5 after:border-[#C5DCFA]"
              >
                <AvatarFallback className="bg-[#E8F0FC] text-[#0857C3] font-semibold">
                  {getInitials(customer.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <CardTitle className="text-sm font-semibold text-foreground truncate">
                  {customer.name}
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground truncate">
                  {customer.email}
                </CardDescription>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <Badge
                variant="outline"
                className={cn(
                  "rounded-full border-0 px-2.5 py-0.5 text-xs font-medium",
                  customer.plan === "Enterprise"
                    ? "neu-badge-primary"
                    : "neu-badge text-[#3B5175]"
                )}
              >
                {customer.plan}
              </Badge>
              {onDeleteCustomer && (
                <button
                  type="button"
                  onClick={() => void trackCustomerChange(() => onDeleteCustomer(customer.id))}
                  aria-label={`Delete customer ${customer.name}`}
                  title={`Delete ${customer.name}`}
                  className="neu-raised-sm neu-pressable inline-flex size-7 items-center justify-center rounded-full text-muted-foreground hover:text-destructive cursor-pointer"
                >
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </div>
          </CardHeader>

          <Separator className="bg-border/60" />

          <CardContent className="px-5 flex items-center justify-between gap-4 text-sm">
            <div className="neu-inset rounded-2xl px-3.5 py-2">
              <p className="text-[11px] font-medium text-muted-foreground">Lifetime Spend</p>
              <p className="text-base font-semibold tabular-nums text-foreground">
                {formatCurrency(customer.spent)}
              </p>
            </div>

            <div className="text-right">
              <p className="text-xs text-muted-foreground">Joined {customer.joined}</p>
              {onToggleActive ? (
                <button
                  type="button"
                  onClick={() => void trackCustomerChange(() => onToggleActive(customer.id, !customer.active))}
                  aria-label={`Toggle ${customer.name} status`}
                  title="Click to toggle Active / Inactive"
                  className={cn(
                    "neu-pressable mt-1 inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
                    customer.active
                      ? "neu-badge text-[#0857C3]"
                      : "neu-badge-inset text-muted-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      customer.active ? "bg-[#0857C3]" : "bg-muted-foreground"
                    )}
                  />
                  {customer.active ? "Active" : "Inactive"}
                </button>
              ) : (
                <span
                  className={cn(
                    "mt-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
                    customer.active
                      ? "neu-badge text-[#0857C3]"
                      : "neu-badge-inset text-muted-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      customer.active ? "bg-[#0857C3]" : "bg-muted-foreground"
                    )}
                  />
                  {customer.active ? "Active" : "Inactive"}
                </span>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );

  return <div className="space-y-4">{controls}{directory}</div>;
}

interface NotificationToggleProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}

function NotificationToggle({
  id,
  label,
  description,
  checked,
  onToggle,
}: NotificationToggleProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <div>
        <label htmlFor={id} className="text-sm font-medium text-foreground cursor-pointer">
          {label}
        </label>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={onToggle}
        className={cn(
          "neu-inset-deep relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-1 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0857C3]",
          checked && "bg-[#0857C3]/15"
        )}
      >
        <span
          className={cn(
            "neu-raised-sm size-5 rounded-full bg-white transition-transform",
            checked ? "translate-x-5" : "translate-x-0"
          )}
        />
      </button>
    </div>
  );
}

export function SettingsView({
  initialSettings,
  onSaveSettings,
}: {
  initialSettings?: WorkspaceSettings | null;
  onSaveSettings?: (settings: WorkspaceSettings) => Promise<boolean>;
}) {
  const [workspaceName, setWorkspaceName] = React.useState(
    initialSettings?.workspaceName ?? "KiroCloud Operations"
  );
  const [adminEmail, setAdminEmail] = React.useState(
    initialSettings?.adminEmail ?? "admin@kirocloud.io"
  );
  const [orderAlerts, setOrderAlerts] = React.useState(
    initialSettings?.orderAlerts ?? true
  );
  const [weeklyDigest, setWeeklyDigest] = React.useState(
    initialSettings?.weeklyDigest ?? true
  );
  const [flaggedReview, setFlaggedReview] = React.useState(
    initialSettings?.flaggedReview ?? true
  );
  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setSaveError(null);
    try {
      const payload: WorkspaceSettings = {
        workspaceName,
        adminEmail,
        orderAlerts,
        weeklyDigest,
        flaggedReview,
      };
      const ok = onSaveSettings ? await onSaveSettings(payload) : true;
      if (ok) {
        setSaved(true);
      } else {
        setSaved(false);
        setSaveError("Failed to persist settings to Supabase");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="neu-raised-lg rounded-3xl border-0 ring-0 py-6 gap-6 max-w-3xl">
      <CardHeader className="px-6">
        <CardTitle className="text-base font-semibold text-foreground">
          Workspace Settings
        </CardTitle>
        <CardDescription className="text-xs text-muted-foreground">
          Manage your organization profile, brand theme preview, and notification preferences.
        </CardDescription>
      </CardHeader>

      <CardContent className="px-6">
        <form onSubmit={handleSave} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label
                htmlFor="workspace-name"
                className="text-xs font-medium text-foreground"
              >
                Workspace Name
              </label>
              <Input
                id="workspace-name"
                value={workspaceName}
                onChange={(e) => {
                  setWorkspaceName(e.target.value);
                  setSaved(false);
                }}
                className="neu-inset-deep h-10 rounded-xl border-0 px-3.5 text-sm text-foreground focus-visible:ring-[#0857C3]/40"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="admin-email"
                className="text-xs font-medium text-foreground"
              >
                Admin Email
              </label>
              <Input
                id="admin-email"
                type="email"
                value={adminEmail}
                onChange={(e) => {
                  setAdminEmail(e.target.value);
                  setSaved(false);
                }}
                className="neu-inset-deep h-10 rounded-xl border-0 px-3.5 text-sm text-foreground focus-visible:ring-[#0857C3]/40"
              />
            </div>
          </div>

          <Separator className="bg-border/60" />

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Theme &amp; Neumorphic Surface Preview
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <div className="neu-raised-sm flex items-center gap-2.5 rounded-xl px-3 py-2">
                <span
                  className="neu-primary size-6 rounded-lg"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs font-semibold text-foreground">Brand Accent</p>
                  <p className="font-mono text-[11px] text-muted-foreground">#0857C3</p>
                </div>
              </div>

              <div className="neu-raised rounded-xl px-3.5 py-2 text-xs font-medium text-foreground">
                Raised
              </div>
              <div className="neu-raised-sm rounded-xl px-3.5 py-2 text-xs font-medium text-foreground">
                Raised Sm
              </div>
              <div className="neu-inset rounded-xl px-3.5 py-2 text-xs font-medium text-muted-foreground">
                Inset
              </div>
              <div className="neu-primary rounded-xl px-3.5 py-2 text-xs font-medium">
                Primary
              </div>
            </div>
          </div>

          <Separator className="bg-border/60" />

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Notifications
            </p>
            <div className="space-y-3">
              <NotificationToggle
                id="toggle-order-alerts"
                label="Order Alerts"
                description="Notify admins when high-value enterprise orders arrive."
                checked={orderAlerts}
                onToggle={() => {
                  setOrderAlerts((v) => !v);
                  setSaved(false);
                }}
              />
              <NotificationToggle
                id="toggle-weekly-digest"
                label="Weekly Digest"
                description="Send a Monday morning summary of revenue and quotas."
                checked={weeklyDigest}
                onToggle={() => {
                  setWeeklyDigest((v) => !v);
                  setSaved(false);
                }}
              />
              <NotificationToggle
                id="toggle-flagged-review"
                label="Flagged Billing Review"
                description="Require manual sign-off for flagged payment verifications."
                checked={flaggedReview}
                onToggle={() => {
                  setFlaggedReview((v) => !v);
                  setSaved(false);
                }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button
              type="submit"
              variant="ghost"
              disabled={saving}
              className="neu-primary neu-pressable rounded-xl px-5 h-9 text-sm font-medium text-white hover:text-white"
            >
              {saving ? "Saving..." : "Save Changes"}
            </Button>

            {saved && (
              <span
                role="status"
                className="neu-badge inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-[#0857C3]"
              >
                <Check className="size-3.5" />
                Settings saved
              </span>
            )}

            {saveError && (
              <span
                role="alert"
                className="neu-badge-inset inline-flex items-center rounded-full px-3 py-1 text-xs font-medium text-destructive"
              >
                {saveError}
              </span>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
