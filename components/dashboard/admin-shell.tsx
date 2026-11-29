"use client";

import React, { useEffect, useState } from "react";
import {
  BarChart3,
  Bell,
  LayoutDashboard,
  Menu,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import {
  MetricsOverview,
  AnalyticsView,
} from "@/components/dashboard/metrics-overview";
import {
  OrdersTableSection,
  CustomersView,
  SettingsView,
} from "@/components/dashboard/data-section";
import {
  type ActivityItem,
  CUSTOMERS,
  type CustomerRecord,
  INITIAL_ORDERS,
  NavSection,
  OrderRecord,
  OrderStatus,
  RECENT_ACTIVITY,
  type WorkspaceSettings,
} from "@/lib/dashboard-data";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

interface NavItemConfig {
  id: NavSection;
  label: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItemConfig[] = [
  {
    id: "overview",
    label: "Overview",
    title: "Executive Overview",
    subtitle: "Real-time telemetry, revenue velocity, and system quotas",
    icon: LayoutDashboard,
  },
  {
    id: "orders",
    label: "Orders",
    title: "Order Management",
    subtitle: "Track fulfillment status, settlements, and enterprise billing",
    icon: ShoppingBag,
  },
  {
    id: "customers",
    label: "Customers",
    title: "Customer Directory",
    subtitle: "Active accounts, subscription tiers, and lifetime spend",
    icon: Users,
  },
  {
    id: "analytics",
    label: "Analytics",
    title: "Revenue & Channel Analytics",
    subtitle: "Deep-dive revenue attribution and infrastructure utilization",
    icon: BarChart3,
  },
  {
    id: "settings",
    label: "Settings",
    title: "Workspace Settings",
    subtitle: "Configure brand aesthetics, alerts, and administrative defaults",
    icon: Settings,
  },
];

const ORDER_STATUSES: OrderStatus[] = [
  "Completed",
  "Processing",
  "Pending",
  "Flagged",
];

export function AdminShell() {
  const [activeSection, setActiveSection] = useState<NavSection>("overview");
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [settings, setSettings] = useState<WorkspaceSettings | null>(null);
  const [dbMode, setDbMode] = useState<"loading" | "supabase" | "fallback">(
    "loading"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [orderSheetOpen, setOrderSheetOpen] = useState(false);
  const [customerSheetOpen, setCustomerSheetOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // New Order form state
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [serviceName, setServiceName] = useState("");
  const [orderAmount, setOrderAmount] = useState("");
  const [orderStatus, setOrderStatus] = useState<OrderStatus>("Completed");
  const [orderFormError, setOrderFormError] = useState<string | null>(null);
  const [orderSubmitting, setOrderSubmitting] = useState(false);

  // New Customer form state
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerEmail, setNewCustomerEmail] = useState("");
  const [newCustomerPlan, setNewCustomerPlan] = useState<
    CustomerRecord["plan"]
  >("Growth");
  const [newCustomerSpent, setNewCustomerSpent] = useState("");
  const [customerFormError, setCustomerFormError] = useState<string | null>(
    null
  );
  const [customerSubmitting, setCustomerSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/dashboard")
      .then(async (res) => {
        if (!res.ok) throw new Error("not-ready");
        return res.json();
      })
      .then((payload) => {
        if (!active || !payload?.connected) return;
        if (Array.isArray(payload.orders)) setOrders(payload.orders);
        if (Array.isArray(payload.customers)) setCustomers(payload.customers);
        if (Array.isArray(payload.activities)) {
          setActivities(payload.activities);
          setUnreadCount(payload.activities.length);
        }
        if (payload.settings) setSettings(payload.settings);
        setDbMode("supabase");
      })
      .catch(() => {
        if (!active) return;
        setOrders(INITIAL_ORDERS);
        setCustomers(CUSTOMERS);
        setActivities(RECENT_ACTIVITY);
        setUnreadCount(RECENT_ACTIVITY.length);
        setDbMode("fallback");
      });
    return () => {
      active = false;
    };
  }, []);

  const activeNav =
    NAV_ITEMS.find((item) => item.id === activeSection) ?? NAV_ITEMS[0];

  function handleSelectSection(section: NavSection) {
    setActiveSection(section);
    setMobileNavOpen(false);
  }

  async function handleStatusChange(id: string, status: OrderStatus) {
    const previous = orders;
    setOrders((prev) =>
      prev.map((order) => (order.id === id ? { ...order, status } : order))
    );

    if (dbMode !== "supabase") return;
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        setOrders(previous);
      }
    } catch {
      setOrders(previous);
    }
  }

  async function handleDeleteOrder(id: string) {
    const previous = orders;
    setOrders((prev) => prev.filter((order) => order.id !== id));

    if (dbMode !== "supabase") return;
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setOrders(previous);
      }
    } catch {
      setOrders(previous);
    }
  }

  async function handleCreateOrder(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedCustomer = customerName.trim();
    const trimmedEmail = customerEmail.trim();
    const trimmedService = serviceName.trim();
    const parsedAmount = Math.max(1, Number(orderAmount) || 0);

    if (!trimmedCustomer || !trimmedEmail || !trimmedService || !parsedAmount) {
      return;
    }

    const maxOrderNum = orders.reduce((max, item) => {
      const n = Number(item.id.replace(/\D/g, ""));
      return Number.isFinite(n) && n > max ? n : max;
    }, 8421);
    const requestOrder: OrderRecord = {
      id: `ORD-${maxOrderNum + 1}`,
      customer: trimmedCustomer,
      email: trimmedEmail,
      service: trimmedService,
      date: "Nov 28, 2026",
      amount: parsedAmount,
      status: orderStatus,
    };

    setOrderSubmitting(true);
    setOrderFormError(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestOrder),
      });
      const payload = await res.json();
      if (!res.ok) {
        setOrderFormError(payload?.error ?? "Failed to create order");
        return;
      }

      const createdOrder: OrderRecord = payload?.data ?? requestOrder;
      setOrders((prev) => [createdOrder, ...prev]);
      setDbMode("supabase");

      if (payload?.customer) {
        const nextCustomer: CustomerRecord = payload.customer;
        setCustomers((prev) => {
          const exists = prev.some(
            (c) => c.id === nextCustomer.id || c.email === nextCustomer.email
          );
          return exists
            ? prev.map((c) =>
                c.id === nextCustomer.id || c.email === nextCustomer.email
                  ? nextCustomer
                  : c
              )
            : [nextCustomer, ...prev];
        });
      }
      if (payload?.activity) {
        setActivities((prev) => [payload.activity, ...prev]);
        setUnreadCount((c) => c + 1);
      }

      setOrderSheetOpen(false);
      setCustomerName("");
      setCustomerEmail("");
      setServiceName("");
      setOrderAmount("");
      setOrderStatus("Completed");
    } catch {
      setOrderFormError("Network error while creating order");
    } finally {
      setOrderSubmitting(false);
    }
  }

  async function handleCreateCustomer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = newCustomerName.trim();
    const email = newCustomerEmail.trim();
    const spent = Math.max(0, Math.round(Number(newCustomerSpent) || 0));
    if (!name || !email) return;

    setCustomerSubmitting(true);
    setCustomerFormError(null);
    try {
      const res = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          plan: newCustomerPlan,
          spent,
          active: true,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setCustomerFormError(payload?.error ?? "Failed to add customer");
        return;
      }
      if (payload?.data) {
        setCustomers((prev) => [payload.data, ...prev]);
        setDbMode("supabase");
      }
      if (payload?.activity) {
        setActivities((prev) => [payload.activity, ...prev]);
        setUnreadCount((c) => c + 1);
      }
      setCustomerSheetOpen(false);
      setNewCustomerName("");
      setNewCustomerEmail("");
      setNewCustomerPlan("Growth");
      setNewCustomerSpent("");
    } catch {
      setCustomerFormError("Network error while adding customer");
    } finally {
      setCustomerSubmitting(false);
    }
  }

  async function handleToggleCustomerActive(id: string, active: boolean) {
    const previous = customers;
    setCustomers((prev) =>
      prev.map((c) => (c.id === id ? { ...c, active } : c))
    );

    if (dbMode !== "supabase") return;
    try {
      const res = await fetch(`/api/customers/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active }),
      });
      if (!res.ok) {
        setCustomers(previous);
      }
    } catch {
      setCustomers(previous);
    }
  }

  async function handleDeleteCustomer(id: string) {
    const previous = customers;
    setCustomers((prev) => prev.filter((c) => c.id !== id));

    if (dbMode !== "supabase") return;
    try {
      const res = await fetch(`/api/customers/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setCustomers(previous);
      }
    } catch {
      setCustomers(previous);
    }
  }

  async function handleSaveSettings(next: WorkspaceSettings): Promise<boolean> {
    const previous = settings;
    setSettings(next);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (res.ok) {
        setDbMode("supabase");
        return true;
      }
      setSettings(previous);
    } catch {
      setSettings(previous);
    }
    return false;
  }

  function renderSidebarContent() {
    return (
      <>
        <div className="space-y-8">
          {/* Brand Header */}
          <div className="flex items-center gap-3.5 px-1">
            <div className="neu-primary size-12 rounded-2xl flex items-center justify-center shrink-0">
              <Sparkles className="size-5 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-bold tracking-tight text-[#0F1F3D] leading-tight truncate">
                {settings?.workspaceName || "KiroAdmin"}
              </p>
              <span className="neu-badge-inset inline-flex items-center gap-1.5 px-2 py-0.5 mt-1 rounded-full text-[11px] font-semibold text-[#0857C3]">
                <span
                  className={
                    dbMode === "supabase"
                      ? "size-1.5 rounded-full bg-emerald-500"
                      : "size-1.5 rounded-full bg-[#0857C3]"
                  }
                />
                {dbMode === "supabase" ? "Supabase Live" : "Workspace"}
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav aria-label="Main Navigation" className="space-y-3">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectSection(item.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={
                    isActive
                      ? "neu-primary neu-pressable w-full flex items-center justify-between px-4 py-3.5 rounded-2xl text-sm font-semibold text-white"
                      : "neu-raised-sm neu-pressable w-full flex items-center justify-between px-4 py-3.5 rounded-2xl text-sm font-semibold text-[#4F6382] hover:text-[#0857C3]"
                  }
                >
                  <span className="flex items-center gap-3">
                    <Icon
                      className={
                        isActive ? "size-4 text-white" : "size-4 text-[#0857C3]"
                      }
                    />
                    <span>{item.label}</span>
                  </span>
                  {(item.id === "orders" || item.id === "customers") && (
                    <span
                      className={
                        isActive
                          ? "neu-badge-primary px-2.5 py-0.5 text-xs font-bold rounded-full text-white ring-1 ring-white/50"
                          : "neu-badge-inset px-2.5 py-0.5 text-xs font-bold rounded-full text-[#0857C3]"
                      }
                    >
                      {item.id === "orders" ? orders.length : customers.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Admin Profile Card in Recessed Tray */}
        <button
          type="button"
          onClick={() => handleSelectSection("settings")}
          className="neu-inset neu-pressable w-full rounded-2xl p-3.5 flex items-center gap-3.5 text-left mt-6"
        >
          <Avatar className="neu-raised-sm size-11 rounded-full p-0.5 shrink-0">
            <AvatarFallback className="bg-[#EBF0F7] text-[#0857C3] font-bold text-xs rounded-full">
              RJ
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-[#0F1F3D] truncate">
              Reza Julian
            </p>
            <span className="neu-badge inline-flex items-center px-2.5 py-0.5 mt-1 rounded-full text-[11px] font-semibold text-[#0857C3]">
              Lead Admin
            </span>
          </div>
        </button>
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#EBF0F7] text-[#0F1F3D] flex p-4 sm:p-6 lg:p-8 gap-6">
      {/* Desktop Neumorphic Sidebar */}
      <aside className="w-68 shrink-0 hidden lg:flex flex-col justify-between neu-raised-lg rounded-3xl p-6">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Navigation Sheet */}
      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent
          side="left"
          className="bg-[#EBF0F7] border-r border-white/75 p-6 w-72 flex flex-col justify-between"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>KiroAdmin Navigation</SheetTitle>
            <SheetDescription>
              Navigate between dashboard views
            </SheetDescription>
          </SheetHeader>
          {renderSidebarContent()}
        </SheetContent>
      </Sheet>

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 space-y-6">
        {/* Top Neumorphic Header Bar */}
        <header className="neu-raised-lg rounded-3xl p-5 sm:px-7 sm:py-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between relative">
          <div className="flex items-center gap-3.5 min-w-0">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden neu-raised-sm neu-pressable size-11 rounded-2xl text-[#0F1F3D] hover:text-[#0857C3] shrink-0"
            >
              <Menu className="size-5" />
            </Button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[#0F1F3D] truncate">
                {activeNav.title}
              </h1>
              <p className="text-xs sm:text-sm text-[#4F6382] truncate">
                {activeNav.subtitle}
              </p>
            </div>
          </div>

          {/* Global Search, Notifications & + New Order */}
          <div className="flex flex-wrap items-center gap-3.5">
            <div className="relative flex-1 sm:flex-initial sm:w-72">
              <Search className="size-4 text-[#0857C3] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search orders, customers..."
                aria-label="Global search"
                className="neu-inset-deep h-11 pl-10 pr-9 rounded-full border-0 text-sm text-[#0F1F3D] placeholder:text-[#4F6382] focus-visible:ring-2 focus-visible:ring-[#0857C3]/35"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#4F6382] hover:text-[#0857C3]"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            {/* Notification Bell + Toggleable Popover */}
            <div className="relative">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setNotificationsOpen((prev) => !prev)}
                aria-label="Toggle notifications"
                aria-expanded={notificationsOpen}
                className="neu-raised-sm neu-pressable relative size-11 rounded-full text-[#0F1F3D] hover:text-[#0857C3]"
              >
                <Bell className="size-4 text-[#0857C3]" />
                {unreadCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="neu-badge-primary absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full text-[10px] font-bold flex items-center justify-center text-white"
                  >
                    {unreadCount}
                  </span>
                )}
              </Button>

              {notificationsOpen && (
                <div
                  role="dialog"
                  aria-label="Recent activity notifications"
                  className="neu-raised-lg absolute right-0 top-full mt-3.5 w-80 sm:w-96 z-40 rounded-3xl p-5 space-y-4 bg-[#EBF0F7]"
                >
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/70">
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-bold text-[#0F1F3D]">
                        Notifications
                      </span>
                      <Badge className="neu-badge-primary text-white font-semibold border-0">
                        {unreadCount} new
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={() => setUnreadCount(0)}
                          className="neu-badge-inset neu-pressable px-2.5 py-1 rounded-full text-xs font-semibold text-[#0857C3]"
                        >
                          Mark read
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setNotificationsOpen(false)}
                        aria-label="Close notifications"
                        className="neu-raised-sm neu-pressable size-7 rounded-full flex items-center justify-center text-[#4F6382] hover:text-[#0F1F3D]"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3 max-h-80 overflow-y-auto p-1">
                    {activities.map((act) => (
                      <div
                        key={act.id}
                        className="neu-raised-sm rounded-2xl p-3.5 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-[#0F1F3D]">
                            {act.title}
                          </p>
                          <span className="neu-badge-inset px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-[#0857C3] shrink-0">
                            {act.time}
                          </span>
                        </div>
                        <p className="text-xs text-[#4F6382] leading-relaxed">
                          {act.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Primary Action Button */}
            <Button
              type="button"
              onClick={() =>
                activeSection === "customers"
                  ? setCustomerSheetOpen(true)
                  : setOrderSheetOpen(true)
              }
              className="neu-primary neu-pressable h-11 px-5 rounded-2xl text-sm font-semibold text-white border-0"
            >
              <Plus className="size-4 mr-1.5" />
              {activeSection === "customers" ? "New Customer" : "New Order"}
            </Button>
          </div>
        </header>

        {/* Active View Content */}
        <main className="space-y-6">
          {activeSection === "overview" && (
            <div className="space-y-6">
              <MetricsOverview
                orders={orders}
                customers={customers}
                activities={activities}
              />
              <OrdersTableSection
                orders={orders}
                searchQuery={searchQuery}
                onStatusChange={handleStatusChange}
                onDeleteOrder={handleDeleteOrder}
                compact
              />
            </div>
          )}

          {activeSection === "orders" && (
            <OrdersTableSection
              orders={orders}
              searchQuery={searchQuery}
              onStatusChange={handleStatusChange}
              onDeleteOrder={handleDeleteOrder}
            />
          )}

          {activeSection === "customers" && (
            <CustomersView
              searchQuery={searchQuery}
              customers={customers}
              useApiSummary={dbMode === "supabase"}
              onToggleActive={handleToggleCustomerActive}
              onDeleteCustomer={handleDeleteCustomer}
            />
          )}

          {activeSection === "analytics" && (
            <AnalyticsView
              orders={orders}
              customers={customers}
              activities={activities}
            />
          )}

          {activeSection === "settings" && (
            <SettingsView
              key={settings ? `${settings.workspaceName}:${settings.adminEmail}` : "default"}
              initialSettings={settings}
              onSaveSettings={handleSaveSettings}
            />
          )}
        </main>
      </div>

      {/* + New Order Right Sheet */}
      <Sheet open={orderSheetOpen} onOpenChange={setOrderSheetOpen}>
        <SheetContent
          side="right"
          className="bg-[#EBF0F7] border-l border-white/75 p-6 w-full sm:max-w-md overflow-y-auto"
        >
          <SheetHeader className="p-0 space-y-1">
            <SheetTitle className="text-lg font-bold text-[#0F1F3D]">
              Create New Order
            </SheetTitle>
            <SheetDescription className="text-xs text-[#4F6382]">
              Add a new enterprise order record and update dashboard metrics in
              real time.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleCreateOrder} className="space-y-4 mt-5">
            <div className="space-y-1.5">
              <label
                htmlFor="order-customer-name"
                className="text-xs font-semibold text-[#0F1F3D]"
              >
                Customer Name
              </label>
              <Input
                id="order-customer-name"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Elena Rostova"
                className="neu-inset-deep h-11 rounded-xl border-0 text-sm text-[#0F1F3D] placeholder:text-[#4F6382]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="order-customer-email"
                className="text-xs font-semibold text-[#0F1F3D]"
              >
                Email
              </label>
              <Input
                id="order-customer-email"
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="elena@astracloud.io"
                className="neu-inset-deep h-11 rounded-xl border-0 text-sm text-[#0F1F3D] placeholder:text-[#4F6382]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="order-service"
                className="text-xs font-semibold text-[#0F1F3D]"
              >
                Service
              </label>
              <Input
                id="order-service"
                required
                value={serviceName}
                onChange={(e) => setServiceName(e.target.value)}
                placeholder="e.g. Enterprise Cluster"
                className="neu-inset-deep h-11 rounded-xl border-0 text-sm text-[#0F1F3D] placeholder:text-[#4F6382]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="order-amount"
                className="text-xs font-semibold text-[#0F1F3D]"
              >
                Amount (USD)
              </label>
              <Input
                id="order-amount"
                type="number"
                min="1"
                step="1"
                required
                value={orderAmount}
                onChange={(e) => setOrderAmount(e.target.value)}
                placeholder="2400"
                className="neu-inset-deep h-11 rounded-xl border-0 text-sm text-[#0F1F3D] placeholder:text-[#4F6382]"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[#0F1F3D]">
                Status
              </span>
              <div
                role="radiogroup"
                aria-label="Order Status"
                className="grid grid-cols-2 gap-2.5"
              >
                {ORDER_STATUSES.map((status) => {
                  const selected = orderStatus === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setOrderStatus(status)}
                      className={
                        selected
                          ? "neu-primary neu-pressable h-10 rounded-xl px-3 text-xs font-semibold text-white"
                          : "neu-raised-sm neu-pressable h-10 rounded-xl px-3 text-xs font-semibold text-[#4F6382] hover:text-[#0857C3]"
                      }
                    >
                      {status}
                    </button>
                  );
                })}
              </div>
            </div>

            {orderFormError && (
              <p
                role="alert"
                className="neu-badge-inset rounded-xl px-3 py-2 text-xs font-medium text-destructive"
              >
                {orderFormError}
              </p>
            )}

            <SheetFooter className="p-0 pt-4 flex flex-row gap-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setOrderSheetOpen(false)}
                className="neu-raised-sm neu-pressable flex-1 h-11 rounded-xl text-sm font-semibold text-[#4F6382] hover:text-[#0F1F3D] border-0"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={orderSubmitting}
                className="neu-primary neu-pressable flex-1 h-11 rounded-xl text-sm font-semibold text-white border-0"
              >
                {orderSubmitting ? "Creating..." : "Create Order"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      {/* + New Customer Right Sheet */}
      <Sheet open={customerSheetOpen} onOpenChange={setCustomerSheetOpen}>
        <SheetContent
          side="right"
          className="bg-[#EBF0F7] border-l border-white/75 p-6 w-full sm:max-w-md overflow-y-auto"
        >
          <SheetHeader className="p-0 space-y-1">
            <SheetTitle className="text-lg font-bold text-[#0F1F3D]">
              Add New Customer
            </SheetTitle>
            <SheetDescription className="text-xs text-[#4F6382]">
              Save a new customer directly to Supabase.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleCreateCustomer} className="space-y-4 mt-5">
            <div className="space-y-1.5">
              <label
                htmlFor="customer-name"
                className="text-xs font-semibold text-[#0F1F3D]"
              >
                Full Name
              </label>
              <Input
                id="customer-name"
                required
                value={newCustomerName}
                onChange={(e) => setNewCustomerName(e.target.value)}
                placeholder="e.g. Reza Julian"
                className="neu-inset-deep h-11 rounded-xl border-0 text-sm text-[#0F1F3D] placeholder:text-[#4F6382]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="customer-email"
                className="text-xs font-semibold text-[#0F1F3D]"
              >
                Email
              </label>
              <Input
                id="customer-email"
                type="email"
                required
                value={newCustomerEmail}
                onChange={(e) => setNewCustomerEmail(e.target.value)}
                placeholder="reza@kirocloud.io"
                className="neu-inset-deep h-11 rounded-xl border-0 text-sm text-[#0F1F3D] placeholder:text-[#4F6382]"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[#0F1F3D]">
                Plan Tier
              </span>
              <div
                role="radiogroup"
                aria-label="Customer Plan"
                className="grid grid-cols-3 gap-2.5"
              >
                {(["Starter", "Growth", "Enterprise"] as const).map((plan) => {
                  const selected = newCustomerPlan === plan;
                  return (
                    <button
                      key={plan}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setNewCustomerPlan(plan)}
                      className={
                        selected
                          ? "neu-primary neu-pressable h-10 rounded-xl px-3 text-xs font-semibold text-white"
                          : "neu-raised-sm neu-pressable h-10 rounded-xl px-3 text-xs font-semibold text-[#4F6382] hover:text-[#0857C3]"
                      }
                    >
                      {plan}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="customer-spent"
                className="text-xs font-semibold text-[#0F1F3D]"
              >
                Initial Spend (USD)
              </label>
              <Input
                id="customer-spent"
                type="number"
                min="0"
                step="1"
                value={newCustomerSpent}
                onChange={(e) => setNewCustomerSpent(e.target.value)}
                placeholder="0"
                className="neu-inset-deep h-11 rounded-xl border-0 text-sm text-[#0F1F3D] placeholder:text-[#4F6382]"
              />
            </div>

            {customerFormError && (
              <p
                role="alert"
                className="neu-badge-inset rounded-xl px-3 py-2 text-xs font-medium text-destructive"
              >
                {customerFormError}
              </p>
            )}

            <SheetFooter className="p-0 pt-4 flex flex-row gap-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setCustomerSheetOpen(false)}
                className="neu-raised-sm neu-pressable flex-1 h-11 rounded-xl text-sm font-semibold text-[#4F6382] hover:text-[#0F1F3D] border-0"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={customerSubmitting}
                className="neu-primary neu-pressable flex-1 h-11 rounded-xl text-sm font-semibold text-white border-0"
              >
                {customerSubmitting ? "Saving..." : "Add Customer"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
