"use client";

import { useEffect, useRef } from "react";
import QRCode from "qrcode";
import { Button } from "@/components/ui/button";
import { Download, Pencil, Trash2 } from "lucide-react";

interface Table {
  id: string;
  table_number: string;
  zone: string | null;
  active: boolean;
  merged_group?: string | null;
}

interface QRCardProps {
  table: Table;
  menuBaseUrl: string;
  onEdit: (table: Table) => void;
  onDelete: (id: string) => void;
}

export function QRCard({ table, menuBaseUrl, onEdit, onDelete }: QRCardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvasRef.current) {
      const url = `${menuBaseUrl}?table=${table.id}`;
      QRCode.toCanvas(canvasRef.current, url, {
        width: 130,
        margin: 2,
        color: { dark: "#1a1612", light: "#ffffff" },
      });
    }
  }, [table.id, menuBaseUrl]);

  function downloadQR() {
    if (!canvasRef.current) return;
    const link = document.createElement("a");
    link.download = `table-${table.table_number}-qr.png`;
    link.href = canvasRef.current.toDataURL("image/png");
    link.click();
  }

  return (
    <div className="bg-card border border-border rounded-lg card-hover">
      <div className="p-4 space-y-1">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-base text-foreground tracking-tight">
            Table {table.table_number}
          </h3>
          <div className="flex items-center gap-0.5">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onEdit(table)}>
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onDelete(table.id)}>
              <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
            </Button>
          </div>
        </div>
        {table.zone && (
          <span className="text-[10px] font-medium text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
            {table.zone}
          </span>
        )}
      </div>
      <div className="flex flex-col items-center gap-3 pb-4 px-4">
        <div className="p-3 bg-white rounded-lg ring-1 ring-border/30">
          <canvas ref={canvasRef} />
        </div>
        <Button variant="outline" size="sm" onClick={downloadQR} className="w-full">
          <Download className="h-3.5 w-3.5 mr-1.5" />
          Download QR
        </Button>
      </div>
    </div>
  );
}
