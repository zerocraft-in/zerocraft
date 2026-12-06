import type { Metadata } from "next";
import { createCommerceAdminClient } from "@zerocraft/database/commerce";
import {
  ClipboardText,
  Money,
  Package,
  ShoppingBag,
} from "@phosphor-icons/react/ssr";
import { StatCards, type Stat } from "@/components/store/StatCards";

export const metadata: Metadata = { title: "Store Dashboard" };
export const dynamic = "force-dynamic";

/** Start of the current month, for month-to-date queries. */
function getStartOfMonth(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), 1).toISOString();
}

export default async function StoreDashboardPage() {
  const commerce = createCommerceAdminClient();
  const monthStart = getStartOfMonth();

  const [products, lowStock, orders, paidOrders] = await Promise.all([
    commerce
      .from("products")
      .select("*", { count: "exact", head: true })
      .eq("status", "active"),
    commerce
      .from("products")
      .select("*", { count: "exact", head: true })
      .eq("status", "active")
      .lte("stock_quantity", 5),
    commerce
      .from("orders")
      .select("*", { count: "exact", head: true })
      .gte("created_at", monthStart),
    commerce
      .from("orders")
      .select("total_paise")
      .eq("payment_status", "paid")
      .gte("created_at", monthStart),
  ]);

  // Amounts are stored in paise; show rupees.
  const revenueRupees =
    (paidOrders.data ?? []).reduce(
      (sum, order) => sum + (order.total_paise ?? 0),
      0,
    ) / 100;

  const lowStockCount = lowStock.count ?? 0;

  const stats: Stat[] = [
    {
      label: "This month's revenue",
      value: revenueRupees,
      format: "currency",
      hint: "Paid orders, month to date",
      icon: <Money size={16} weight="bold" aria-hidden="true" />,
    },
    {
      label: "This month's orders",
      value: orders.count ?? 0,
      format: "number",
      hint: "Placed since the 1st",
      icon: <ClipboardText size={16} weight="bold" aria-hidden="true" />,
    },
    {
      label: "Active products",
      value: products.count ?? 0,
      format: "number",
      hint: "Currently on sale",
      icon: <ShoppingBag size={16} weight="bold" aria-hidden="true" />,
    },
    {
      label: "Low stock",
      value: lowStockCount,
      format: "number",
      hint: "5 or fewer in stock",
      warn: lowStockCount > 0,
      icon: <Package size={16} weight="bold" aria-hidden="true" />,
    },
  ];

  return (
    <div className="zc-page">
      <header>
        <h1 className="zc-page__title">Store overview</h1>
        <p className="zc-page__lede">How the Zerocraft store is doing this month.</p>
      </header>

      <StatCards stats={stats} />
    </div>
  );
}
