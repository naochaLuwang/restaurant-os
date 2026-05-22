"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  UtensilsCrossed,
  ClipboardList,
  ChefHat,
  QrCode,
  Settings,
  Flame,
  CreditCard,
  BarChart3,
} from "lucide-react";

const navItems = [
  { href: "/dashboard/pos", label: "POS", icon: CreditCard },
  { href: "/dashboard", label: "Orders", icon: ClipboardList },
  { href: "/dashboard/kitchen", label: "Kitchen", icon: ChefHat },
  { href: "/dashboard/menu", label: "Menu", icon: UtensilsCrossed },
  { href: "/dashboard/tables", label: "Tables", icon: QrCode },
  { href: "/dashboard/reports", label: "Reports", icon: BarChart3 },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden lg:flex lg:flex-col lg:shrink-0 min-h-screen bg-sidebar border-r border-sidebar-border sidebar-group w-16 hover:w-56 transition-all duration-200 ease-in-out">
      {/* Logo */}
      <div className="flex items-center h-16 px-4 border-b border-sidebar-border shrink-0 overflow-hidden">
        <div className="flex items-center justify-center w-8 h-8 bg-primary/10 shrink-0">
          <Flame className="h-4 w-4 text-primary" />
        </div>
        <div className="ml-3 whitespace-nowrap opacity-0 sidebar-group-hover:opacity-100 transition-opacity duration-200">
          <span className="text-sm font-semibold text-foreground tracking-tight">
            Mise en Place
          </span>
          <p className="text-[10px] text-muted-foreground tracking-[0.12em] uppercase">
            Kitchen Admin
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2.5 py-4 space-y-0.5 overflow-y-auto overflow-x-hidden">
        {navItems.map((item, index) => {
          const isActive =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 text-sm font-medium transition-colors duration-150 animate-fade-slide-up rounded-md whitespace-nowrap",
                isActive
                  ? "bg-secondary text-secondary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
              )}
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <item.icon className={cn("h-4 w-4 shrink-0", isActive && "text-primary")} />
              <span className="opacity-0 sidebar-group-hover:opacity-100 transition-opacity duration-200">
                {item.label}
              </span>
              {isActive && (
                <div className="ml-auto w-1 h-1 rounded-full bg-primary opacity-0 sidebar-group-hover:opacity-100 transition-opacity duration-200" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-5 py-4 border-t border-sidebar-border shrink-0 overflow-hidden">
        <p className="text-[10px] text-muted-foreground/50 tracking-wider text-center whitespace-nowrap opacity-0 sidebar-group-hover:opacity-100 transition-opacity duration-200">
          v1.0.0
        </p>
      </div>
    </aside>
  );
}
