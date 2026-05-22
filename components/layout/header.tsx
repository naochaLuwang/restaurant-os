"use client";

import { createClient } from "@/utils/supabase/client";
import { useRouter, usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  LogOut,
  Menu,
  Flame,
  CreditCard,
  ClipboardList,
  ChefHat,
  UtensilsCrossed,
  QrCode,
  Settings,
  BarChart3,
  type LucideIcon,
} from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Sidebar } from "./sidebar";

const pageMeta: Record<string, { label: string; subtitle: string; icon: LucideIcon }> = {
  "/dashboard/pos": { label: "Point of Sale", subtitle: "Select items to create an order", icon: CreditCard },
  "/dashboard": { label: "Orders", subtitle: "Manage and track orders", icon: ClipboardList },
  "/dashboard/menu": { label: "Menu", subtitle: "Manage categories, items, and pricing", icon: UtensilsCrossed },
  "/dashboard/kitchen": { label: "Kitchen", subtitle: "Active orders for preparation", icon: ChefHat },
  "/dashboard/tables": { label: "Tables", subtitle: "Manage tables and QR codes", icon: QrCode },
  "/dashboard/settings": { label: "Settings", subtitle: "Restaurant configuration", icon: Settings },
  "/dashboard/reports": { label: "Reports", subtitle: "Sales and performance analytics", icon: BarChart3 },
};

interface HeaderProps {
  userName: string;
}

export function Header({ userName }: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createClient();

  const meta = pageMeta[pathname] || pageMeta["/dashboard"];
  const Icon = meta.icon;

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-10 flex items-center h-14 px-4 bg-background/95 backdrop-blur-sm border-b border-border lg:px-6">
      {/* Mobile menu */}
      <Sheet>
        <SheetTrigger
          render={
            <Button variant="ghost" size="icon" className="lg:hidden" />
          }
        >
          <Menu className="h-4 w-4" />
        </SheetTrigger>
        <SheetContent side="left" className="p-0 w-56 bg-sidebar">
          <Sidebar />
        </SheetContent>
      </Sheet>

      {/* Mobile logo */}
      <div className="flex items-center gap-2 lg:hidden ml-2">
        <Flame className="h-4 w-4 text-primary" />
        <span className="text-sm font-semibold text-foreground">Mise en Place</span>
      </div>

      {/* Page title */}
      <div className="hidden lg:flex items-center gap-3 ml-2">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary/10">
          <Icon className="h-4 w-4 text-primary" />
        </div>
        <div>
          <h1 className="text-sm font-semibold text-foreground tracking-tight">
            {meta.label}
          </h1>
          <p className="text-[11px] text-muted-foreground">{meta.subtitle}</p>
        </div>
      </div>

      <div className="flex-1" />

      <div className="flex items-center gap-3">
        <div className="text-right hidden sm:block">
          <p className="text-sm font-medium text-foreground">{userName}</p>
          <p className="text-[10px] text-muted-foreground uppercase tracking-widest">Staff</p>
        </div>
        <div className="w-7 h-7 bg-primary/10 flex items-center justify-center rounded-md">
          <span className="text-[11px] font-medium text-primary">
            {userName.charAt(0).toUpperCase()}
          </span>
        </div>
        <div className="w-px h-5 bg-border" />
        <Button variant="ghost" size="icon" onClick={handleLogout} className="text-muted-foreground hover:text-foreground">
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}
