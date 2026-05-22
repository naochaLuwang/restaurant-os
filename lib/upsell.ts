"use client";

import { createClient } from "@/utils/supabase/client";

interface Pairing {
  itemId: string;
  itemName: string;
  count: number;
  confidence: number; // % of orders with A that also had B
}

// Cache pairings in memory
let pairingCache: Map<string, Pairing[]> | null = null;
let cacheTime = 0;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

export async function fetchPairings(): Promise<Map<string, Pairing[]>> {
  if (pairingCache && Date.now() - cacheTime < CACHE_TTL) {
    return pairingCache;
  }

  const supabase = createClient();

  // Get order items grouped by order
  const { data: orderItems } = await supabase
    .from("order_items")
    .select("order_id, menu_item_id, menu_items(name)")
    .limit(5000);

  if (!orderItems) {
    pairingCache = new Map();
    cacheTime = Date.now();
    return pairingCache;
  }

  // Group items by order
  const orderMap = new Map<string, Set<string>>();
  const itemNames = new Map<string, string>();

  for (const item of orderItems) {
    if (!orderMap.has(item.order_id)) {
      orderMap.set(item.order_id, new Set());
    }
    orderMap.get(item.order_id)!.add(item.menu_item_id);

    const name = (item.menu_items as unknown as { name: string })?.name;
    if (name) {
      itemNames.set(item.menu_item_id, name);
    }
  }

  // Count co-occurrences
  const coOccurrence = new Map<string, Map<string, number>>();
  const itemCounts = new Map<string, number>();

  for (const items of orderMap.values()) {
    const itemArray = Array.from(items);

    for (const item of itemArray) {
      itemCounts.set(item, (itemCounts.get(item) || 0) + 1);

      if (!coOccurrence.has(item)) {
        coOccurrence.set(item, new Map());
      }

      for (const other of itemArray) {
        if (other !== item) {
          const map = coOccurrence.get(item)!;
          map.set(other, (map.get(other) || 0) + 1);
        }
      }
    }
  }

  // Build pairing suggestions
  const pairings = new Map<string, Pairing[]>();

  for (const [itemId, coItems] of coOccurrence) {
    const totalOrders = itemCounts.get(itemId) || 1;
    const suggestions: Pairing[] = [];

    for (const [otherId, count] of coItems) {
      const confidence = Math.round((count / totalOrders) * 100);
      if (confidence >= 10 && count >= 2) {
        suggestions.push({
          itemId: otherId,
          itemName: itemNames.get(otherId) || "Unknown",
          count,
          confidence,
        });
      }
    }

    // Sort by confidence, take top 5
    suggestions.sort((a, b) => b.confidence - a.confidence);
    pairings.set(itemId, suggestions.slice(0, 5));
  }

  pairingCache = pairings;
  cacheTime = Date.now();
  return pairings;
}

export function clearPairingCache() {
  pairingCache = null;
  cacheTime = 0;
}

export type { Pairing };
