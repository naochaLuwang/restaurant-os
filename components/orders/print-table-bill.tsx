"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Printer } from "lucide-react";

interface OrderItem {
  id: string;
  quantity: number;
  unit_price: number;
  modifiers_json: { name: string; price: number }[];
  notes: string | null;
  menu_items?: { name: string } | null;
}

interface BillOrder {
  id: string;
  status: string;
  subtotal: number;
  tax: number;
  total: number;
  created_at: string;
  order_items?: OrderItem[];
}

interface PrintTableBillProps {
  orders: BillOrder[];
  tableNumber: string;
  restaurantName?: string;
  currency?: string;
}

export function PrintTableBill({
  orders,
  tableNumber,
  restaurantName = "Mise en Place",
  currency = "₹",
}: PrintTableBillProps) {
  const printRef = useRef<HTMLDivElement>(null);

  function handlePrint() {
    const content = printRef.current;
    if (!content) return;

    const printWindow = window.open("", "_blank", "width=400,height=600");
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Bill - Table ${tableNumber}</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body {
            font-family: 'Courier New', monospace;
            font-size: 12px;
            line-height: 1.4;
            padding: 8px;
            color: #000;
            max-width: 300px;
            margin: 0 auto;
          }
          .header { text-align: center; margin-bottom: 8px; padding-bottom: 8px; border-bottom: 1px dashed #000; }
          .header h1 { font-size: 16px; font-weight: bold; margin-bottom: 2px; }
          .header p { font-size: 10px; color: #555; }
          .info { margin-bottom: 8px; padding-bottom: 8px; border-bottom: 1px dashed #000; }
          .info-row { display: flex; justify-content: space-between; font-size: 11px; }
          .order-sep { text-align: center; font-size: 10px; color: #555; margin: 6px 0; border-top: 1px dotted #ccc; padding-top: 4px; }
          .items { margin-bottom: 8px; }
          .item { margin-bottom: 4px; }
          .item-row { display: flex; justify-content: space-between; }
          .item-name { font-weight: bold; }
          .item-qty { font-weight: bold; margin-right: 4px; }
          .item-mod { font-size: 10px; color: #555; margin-left: 16px; }
          .totals { border-top: 1px dashed #000; padding-top: 8px; margin-top: 8px; }
          .total-row { display: flex; justify-content: space-between; font-size: 11px; margin-bottom: 2px; }
          .total-row.grand { font-size: 14px; font-weight: bold; border-top: 1px dashed #000; padding-top: 4px; margin-top: 4px; }
          .footer { text-align: center; margin-top: 12px; padding-top: 8px; border-top: 1px dashed #000; font-size: 10px; color: #555; }
          @media print {
            body { padding: 0; }
            @page { margin: 0; size: 80mm auto; }
          }
        </style>
      </head>
      <body>
        ${content.innerHTML}
        <script>
          window.onload = function() { window.print(); window.close(); };
        <\/script>
      </body>
      </html>
    `);
    printWindow.document.close();
  }

  // Combine all items from all orders
  const allItems = orders.flatMap((o) => o.order_items || []);
  const totalAmount = orders.reduce((sum, o) => sum + o.total, 0);
  const totalSubtotal = orders.reduce((sum, o) => sum + o.subtotal, 0);
  const totalTax = orders.reduce((sum, o) => sum + o.tax, 0);
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const dateStr = now.toLocaleDateString();

  return (
    <>
      <Button variant="ghost" size="sm" onClick={handlePrint} className="text-muted-foreground hover:text-foreground h-7 px-2">
        <Printer className="h-3.5 w-3.5 mr-1" />
        Bill
      </Button>

      <div ref={printRef} style={{ display: "none" }}>
        <div className="header">
          <h1>{restaurantName}</h1>
          <p>{dateStr} {timeStr}</p>
        </div>
        <div className="info">
          <div className="info-row">
            <span>Table {tableNumber}</span>
            <span>{orders.length} order{orders.length > 1 ? "s" : ""}</span>
          </div>
        </div>
        <div className="items">
          {orders.map((order, oi) => (
            <div key={order.id}>
              {orders.length > 1 && (
                <div className="order-sep">Order #{oi + 1} — {new Date(order.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
              )}
              {order.order_items?.map((item) => (
                <div key={item.id} className="item">
                  <div className="item-row">
                    <span>
                      <span className="item-qty">{item.quantity}x</span>
                      <span className="item-name">{item.menu_items?.name || "Unknown"}</span>
                    </span>
                    <span>{currency}{(item.unit_price * item.quantity).toFixed(2)}</span>
                  </div>
                  {item.modifiers_json?.length > 0 && (
                    <div className="item-mod">
                      {item.modifiers_json.map((m) => m.name).join(", ")}
                    </div>
                  )}
                  {item.notes && <div className="item-mod" style={{ fontStyle: "italic" }}>{item.notes}</div>}
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="totals">
          <div className="total-row">
            <span>Subtotal</span>
            <span>{currency}{totalSubtotal.toFixed(2)}</span>
          </div>
          {totalTax > 0 && (
            <div className="total-row">
              <span>Tax</span>
              <span>{currency}{totalTax.toFixed(2)}</span>
            </div>
          )}
          <div className="total-row grand">
            <span>TOTAL</span>
            <span>{currency}{totalAmount.toFixed(2)}</span>
          </div>
        </div>
        <div className="footer">
          <p>Thank you! Visit again!</p>
        </div>
      </div>
    </>
  );
}
