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

interface ReceiptOrder {
  id: string;
  status: string;
  subtotal: number;
  tax: number;
  total: number;
  notes: string | null;
  created_at: string;
  tables?: { table_number: string; zone: string | null } | null;
  order_items?: OrderItem[];
}

interface PrintReceiptProps {
  order: ReceiptOrder;
  restaurantName?: string;
  currency?: string;
  type?: "bill" | "kot";
}

export function PrintReceipt({
  order,
  restaurantName = "Mise en Place",
  currency = "₹",
  type = "bill",
}: PrintReceiptProps) {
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
        <title>${type === "kot" ? "KOT" : "Receipt"} - ${order.tables?.table_number || ""}</title>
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
          .items { margin-bottom: 8px; }
          .item { margin-bottom: 4px; }
          .item-row { display: flex; justify-content: space-between; }
          .item-name { font-weight: bold; }
          .item-qty { font-weight: bold; margin-right: 4px; }
          .item-mod { font-size: 10px; color: #555; margin-left: 16px; }
          .item-note { font-size: 10px; color: #555; font-style: italic; margin-left: 16px; }
          .totals { border-top: 1px dashed #000; padding-top: 8px; margin-top: 8px; }
          .total-row { display: flex; justify-content: space-between; font-size: 11px; margin-bottom: 2px; }
          .total-row.grand { font-size: 14px; font-weight: bold; border-top: 1px dashed #000; padding-top: 4px; margin-top: 4px; }
          .footer { text-align: center; margin-top: 12px; padding-top: 8px; border-top: 1px dashed #000; font-size: 10px; color: #555; }
          .kot-header { background: #000; color: #fff; text-align: center; padding: 4px 8px; font-size: 14px; font-weight: bold; margin-bottom: 8px; }
          .kot-status { text-align: center; font-size: 10px; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 8px; }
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

  const orderDate = new Date(order.created_at);
  const timeStr = orderDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const dateStr = orderDate.toLocaleDateString();

  return (
    <>
      <Button variant="ghost" size="sm" onClick={handlePrint} className="text-muted-foreground hover:text-foreground h-7 px-2">
        <Printer className="h-3.5 w-3.5 mr-1" />
        {type === "kot" ? "KOT" : "Bill"}
      </Button>

      {/* Hidden receipt content for printing */}
      <div ref={printRef} style={{ display: "none" }}>
        {type === "kot" ? (
          <>
            <div className="kot-header">KITCHEN ORDER</div>
            <div className="kot-status">{order.status}</div>
            <div className="info">
              <div className="info-row">
                <span>Table {order.tables?.table_number || "?"}</span>
                <span>{timeStr}</span>
              </div>
              {order.tables?.zone && (
                <div className="info-row"><span>{order.tables.zone}</span></div>
              )}
              <div className="info-row"><span>Order #{order.id.slice(-6).toUpperCase()}</span></div>
            </div>
            <div className="items">
              {order.order_items?.map((item) => (
                <div key={item.id} className="item">
                  <div className="item-row">
                    <span>
                      <span className="item-qty">{item.quantity}x</span>
                      <span className="item-name">{item.menu_items?.name || "Unknown"}</span>
                    </span>
                  </div>
                  {item.modifiers_json?.length > 0 && (
                    <div className="item-mod">
                      {item.modifiers_json.map((m) => m.name).join(", ")}
                    </div>
                  )}
                  {item.notes && <div className="item-note">{item.notes}</div>}
                </div>
              ))}
            </div>
            {order.notes && (
              <div style={{ marginTop: "8px", padding: "4px 8px", border: "1px solid #000", fontSize: "11px" }}>
                <strong>Note:</strong> {order.notes}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="header">
              <h1>{restaurantName}</h1>
              <p>{dateStr} {timeStr}</p>
            </div>
            <div className="info">
              <div className="info-row">
                <span>Table {order.tables?.table_number || "?"}</span>
                <span>#{order.id.slice(-6).toUpperCase()}</span>
              </div>
              {order.tables?.zone && (
                <div className="info-row"><span>{order.tables.zone}</span></div>
              )}
            </div>
            <div className="items">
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
                  {item.notes && <div className="item-note">{item.notes}</div>}
                </div>
              ))}
            </div>
            <div className="totals">
              <div className="total-row">
                <span>Subtotal</span>
                <span>{currency}{order.subtotal.toFixed(2)}</span>
              </div>
              {order.tax > 0 && (
                <div className="total-row">
                  <span>Tax</span>
                  <span>{currency}{order.tax.toFixed(2)}</span>
                </div>
              )}
              <div className="total-row grand">
                <span>TOTAL</span>
                <span>{currency}{order.total.toFixed(2)}</span>
              </div>
            </div>
            {order.notes && (
              <div style={{ marginTop: "8px", padding: "4px 8px", border: "1px dashed #000", fontSize: "10px" }}>
                <strong>Note:</strong> {order.notes}
              </div>
            )}
            <div className="footer">
              <p>Thank you!</p>
            </div>
          </>
        )}
      </div>
    </>
  );
}
