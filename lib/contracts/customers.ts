export type CustomerPlan = "Enterprise" | "Growth" | "Starter";
export interface CustomersSummary { activeCount: number; inactiveCount: number }
export interface CustomersListResponse { data: import("@/lib/dashboard-data").CustomerRecord[]; summary: CustomersSummary }
export interface CustomersQuery { q?: string; plan?: CustomerPlan; active?: boolean }
