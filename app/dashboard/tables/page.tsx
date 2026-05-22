"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/utils/supabase/client";
import { Button } from "@/components/ui/button";
import { TableForm } from "@/components/table/table-form";
import { QRCard } from "@/components/table/qr-card";
import { TableFloorCard, type TableWithStatus } from "@/components/table/table-floor-card";
import { TableMergeDialog } from "@/components/table/table-merge-dialog";
import { toast } from "sonner";
import { Plus, QrCode, LayoutGrid, Users, Split, Pencil, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface Table {
  id: string;
  table_number: string;
  zone: string | null;
  active: boolean;
  merged_group: string | null;
}

interface OpenOrder {
  id: string;
  table_id: string;
  status: string;
  total: number;
  created_at: string;
}

type ViewTab = "floor" | "qr";

export default function TablesPage() {
  const supabase = createClient();
  const [tables, setTables] = useState<Table[]>([]);
  const [openOrders, setOpenOrders] = useState<OpenOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewTab, setViewTab] = useState<ViewTab>("floor");
  const [formOpen, setFormOpen] = useState(false);
  const [mergeOpen, setMergeOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<Table | null>(null);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [currency, setCurrency] = useState("₹");

  const menuBaseUrl =
    typeof window !== "undefined" ? `${window.location.origin}/menu` : "/menu";

  const fetchData = useCallback(async () => {
    const [tableResult, orderResult, settingsResult] = await Promise.all([
      supabase.from("tables").select("*").order("table_number"),
      supabase
        .from("orders")
        .select("id, table_id, status, total, created_at")
        .in("status", ["new", "preparing", "served"]),
      supabase.from("restaurant_settings").select("currency").limit(1).maybeSingle(),
    ]);

    if (tableResult.data) setTables(tableResult.data);
    if (orderResult.data) setOpenOrders(orderResult.data);
    if (settingsResult.data?.currency) setCurrency(settingsResult.data.currency);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Refresh orders every 30 seconds for live timers
  useEffect(() => {
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  // Build table status data
  const tablesWithStatus: TableWithStatus[] = tables.map((table) => {
    const tableOrders = openOrders.filter((o) => o.table_id === table.id);
    const hasNewPreparing = tableOrders.some(
      (o) => o.status === "new" || o.status === "preparing"
    );

    let status: "free" | "occupied" | "busy" = "free";
    if (hasNewPreparing) status = "busy";
    else if (tableOrders.length > 0) status = "occupied";

    const totalAmount = tableOrders.reduce((sum, o) => sum + o.total, 0);

    // Elapsed time from oldest order
    let elapsedMinutes: number | null = null;
    if (tableOrders.length > 0) {
      const oldest = tableOrders.reduce((min, o) =>
        new Date(o.created_at) < new Date(min.created_at) ? o : min
      );
      elapsedMinutes = Math.floor(
        (Date.now() - new Date(oldest.created_at).getTime()) / 60000
      );
    }

    // Merged tables
    const mergedWith: string[] = [];
    if (table.merged_group) {
      mergedWith.push(
        ...tables
          .filter(
            (t) =>
              t.merged_group === table.merged_group && t.id !== table.id
          )
          .map((t) => t.table_number)
      );
    }

    return {
      id: table.id,
      table_number: table.table_number,
      zone: table.zone,
      merged_group: table.merged_group,
      status,
      openOrderCount: tableOrders.length,
      totalAmount,
      elapsedMinutes,
      mergedWith,
    };
  });

  // Group merged tables together for display
  const displayTables: TableWithStatus[] = [];
  const processedGroups = new Set<string>();

  for (const table of tablesWithStatus) {
    if (table.merged_group) {
      if (processedGroups.has(table.merged_group)) continue;
      processedGroups.add(table.merged_group);

      // Find all tables in this group
      const groupTables = tablesWithStatus.filter(
        (t) => t.merged_group === table.merged_group
      );

      // Use the first table as the representative, combine stats
      const representative = { ...table };
      representative.openOrderCount = groupTables.reduce(
        (sum, t) => sum + t.openOrderCount,
        0
      );
      representative.totalAmount = groupTables.reduce(
        (sum, t) => sum + t.totalAmount,
        0
      );
      representative.mergedWith = groupTables
        .filter((t) => t.id !== table.id)
        .map((t) => t.table_number);

      // Use the most urgent status
      if (groupTables.some((t) => t.status === "busy")) {
        representative.status = "busy";
      } else if (groupTables.some((t) => t.status === "occupied")) {
        representative.status = "occupied";
      }

      displayTables.push(representative);
    } else {
      displayTables.push(table);
    }
  }

  // Orders for selected table
  const selectedTableOrders = selectedTable
    ? openOrders.filter((o) => o.table_id === selectedTable)
    : [];

  async function handleCreate(data: { table_number: string; zone?: string }) {
    const { error } = await supabase.from("tables").insert(data);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Table created");
    fetchData();
  }

  async function handleUpdate(data: { table_number: string; zone?: string }) {
    if (!editingTable) return;
    const { error } = await supabase
      .from("tables")
      .update(data)
      .eq("id", editingTable.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Table updated");
    setEditingTable(null);
    fetchData();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this table?")) return;
    const { error } = await supabase.from("tables").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Table deleted");
    fetchData();
  }

  async function handleMerge(tableIds: string[]) {
    const groupId = crypto.randomUUID();
    const { error } = await supabase
      .from("tables")
      .update({ merged_group: groupId })
      .in("id", tableIds);

    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`${tableIds.length} tables merged`);
    fetchData();
  }

  async function handleSplit(tableId: string) {
    const table = tables.find((t) => t.id === tableId);
    if (!table?.merged_group) return;

    const { error } = await supabase
      .from("tables")
      .update({ merged_group: null })
      .eq("merged_group", table.merged_group);

    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Tables split");
    setSelectedTable(null);
    fetchData();
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3 text-muted-foreground text-sm">
          <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
          Loading tables...
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-5 lg:p-6 xl:p-8 space-y-5">
      {/* Header row */}
      <div className="flex items-center justify-between gap-4 animate-fade-slide-up">
        <div className="flex gap-1 bg-muted p-1 rounded-full">
          <button
            onClick={() => setViewTab("floor")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full transition-all",
              viewTab === "floor"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Floor
          </button>
          <button
            onClick={() => setViewTab("qr")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full transition-all",
              viewTab === "qr"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <QrCode className="h-3.5 w-3.5" />
            QR Codes
          </button>
        </div>

        <div className="flex items-center gap-2">
          {viewTab === "floor" && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setMergeOpen(true)}
              >
                <Users className="h-3.5 w-3.5 mr-1.5" />
                Merge
              </Button>
              {selectedTable &&
                tables.find((t) => t.id === selectedTable)?.merged_group && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleSplit(selectedTable)}
                  >
                    <Split className="h-3.5 w-3.5 mr-1.5" />
                    Split
                  </Button>
                )}
            </>
          )}
          <Button
            size="sm"
            onClick={() => {
              setEditingTable(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5 mr-1.5" />
            Add Table
          </Button>
        </div>
      </div>

      {/* Summary bar */}
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          {displayTables.filter((t) => t.status === "free").length} Free
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-amber-500" />
          {displayTables.filter((t) => t.status === "occupied").length} Occupied
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-red-500" />
          {displayTables.filter((t) => t.status === "busy").length} Busy
        </span>
      </div>

      {/* Floor View */}
      {viewTab === "floor" && (
        <>
          {displayTables.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
              <LayoutGrid className="h-8 w-8 mb-3 opacity-30" />
              <p className="text-sm font-medium">No tables yet</p>
              <p className="text-xs">Add your first table to get started</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
              {displayTables.map((table, index) => (
                <div
                  key={table.id}
                  className="animate-fade-slide-up"
                  style={{ animationDelay: `${index * 40}ms` }}
                >
                  <TableFloorCard
                    table={table}
                    currency={currency}
                    onSelect={(t) =>
                      setSelectedTable(
                        selectedTable === t.id ? null : t.id
                      )
                    }
                    selected={selectedTable === table.id}
                  />
                </div>
              ))}
            </div>
          )}

          {/* Selected table details */}
          {selectedTable && (
            <div className="bg-card border border-border rounded-lg p-4 animate-fade-slide-up space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    Table{" "}
                    {tables.find((t) => t.id === selectedTable)?.table_number}
                  </h3>
                  {tables.find((t) => t.id === selectedTable)?.zone && (
                    <span className="text-xs text-muted-foreground">
                      (
                      {tables.find((t) => t.id === selectedTable)?.zone})
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => {
                      const t = tables.find((t) => t.id === selectedTable);
                      if (t) {
                        setEditingTable(t);
                        setFormOpen(true);
                      }
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => handleDelete(selectedTable)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                  </Button>
                </div>
              </div>

              {selectedTableOrders.length > 0 ? (
                <div className="space-y-2">
                  {selectedTableOrders.map((order) => (
                    <div
                      key={order.id}
                      className="flex items-center justify-between py-2 px-3 bg-muted/50 rounded-lg text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">
                          #{order.id.slice(-6).toUpperCase()}
                        </span>
                        <span
                          className={cn(
                            "px-1.5 py-0.5 rounded-full font-medium",
                            order.status === "new"
                              ? "bg-blue-100 text-blue-700"
                              : order.status === "preparing"
                                ? "bg-amber-100 text-amber-700"
                                : "bg-emerald-100 text-emerald-700"
                          )}
                        >
                          {order.status}
                        </span>
                      </div>
                      <span className="font-semibold tabular-nums">
                        {currency}
                        {order.total.toFixed(0)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No open orders
                </p>
              )}
            </div>
          )}
        </>
      )}

      {/* QR Codes View */}
      {viewTab === "qr" && (
        <>
          {tables.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
              <QrCode className="h-8 w-8 mb-3 opacity-30" />
              <p className="text-sm font-medium">No tables yet</p>
              <p className="text-xs">Add your first table to generate QR codes</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {tables.map((table, index) => (
                <div
                  key={table.id}
                  className="animate-fade-slide-up"
                  style={{ animationDelay: `${index * 60}ms` }}
                >
                  <QRCard
                    table={table}
                    menuBaseUrl={menuBaseUrl}
                    onEdit={(t) => {
                      setEditingTable({ ...t, merged_group: t.merged_group ?? null });
                      setFormOpen(true);
                    }}
                    onDelete={handleDelete}
                  />
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Dialogs */}
      <TableForm
        open={formOpen}
        onOpenChange={setFormOpen}
        onSubmit={editingTable ? handleUpdate : handleCreate}
        defaultValues={
          editingTable
            ? { ...editingTable, zone: editingTable.zone ?? undefined }
            : undefined
        }
        title={editingTable ? "Edit Table" : "New Table"}
      />

      <TableMergeDialog
        open={mergeOpen}
        onOpenChange={setMergeOpen}
        tables={tables}
        onMerge={handleMerge}
      />
    </div>
  );
}
