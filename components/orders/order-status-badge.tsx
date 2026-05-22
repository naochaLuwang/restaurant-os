import { cn } from "@/lib/utils";

type OrderStatus = "new" | "preparing" | "served" | "closed" | "cancelled";

const statusConfig: Record<OrderStatus, { label: string; className: string }> = {
  new: {
    label: "New",
    className: "bg-primary/10 text-primary",
  },
  preparing: {
    label: "Preparing",
    className: "bg-amber-50 text-amber-800",
  },
  served: {
    label: "Served",
    className: "bg-emerald-50 text-emerald-700",
  },
  closed: {
    label: "Closed",
    className: "bg-muted text-muted-foreground",
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-red-50 text-red-700",
  },
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const config = statusConfig[status] || statusConfig.new;

  return (
    <span className={cn(config.className, "inline-flex items-center px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded")}>
      {config.label}
    </span>
  );
}
