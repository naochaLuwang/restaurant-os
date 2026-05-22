"use client";

import { useEffect } from "react";
import { createClient } from "@/utils/supabase/client";
import { toast } from "sonner";

interface OrderListenerProps {
  onNewOrder: () => void;
}

export function OrderListener({ onNewOrder }: OrderListenerProps) {
  const supabase = createClient();

  useEffect(() => {
    const channel = supabase
      .channel("realtime-orders")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "orders" },
        (payload) => {
          toast.success("New order received!", {
            description: `Order #${payload.new.id.slice(0, 8)}`,
          });
          onNewOrder();

          // Play sound
          try {
            const audio = new Audio("/order-alert.mp3");
            audio.play().catch(() => {});
          } catch {}
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "orders" },
        () => {
          onNewOrder();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, onNewOrder]);

  return null;
}
