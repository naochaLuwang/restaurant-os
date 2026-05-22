"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

const tableSchema = z.object({
  table_number: z.string().min(1, "Table number is required"),
  zone: z.string().optional(),
});

type TableFormValues = z.infer<typeof tableSchema>;

interface TableFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: TableFormValues) => Promise<void>;
  defaultValues?: Partial<TableFormValues>;
  title: string;
}

export function TableForm({
  open,
  onOpenChange,
  onSubmit,
  defaultValues,
  title,
}: TableFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<TableFormValues>({
    resolver: zodResolver(tableSchema),
    defaultValues: defaultValues || { table_number: "", zone: "" },
  });

  async function onSubmitForm(data: TableFormValues) {
    await onSubmit(data);
    reset();
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-none">
        <DialogHeader>
          <DialogTitle className="font-semibold text-base">{title}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmitForm)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="table_number" className="text-xs uppercase tracking-widest text-muted-foreground font-medium">
              Table Number
            </Label>
            <Input
              id="table_number"
              {...register("table_number")}
              placeholder="e.g., 1, A1, Patio-3"
              className="h-9 rounded-sm"
            />
            {errors.table_number && (
              <p className="text-xs text-destructive">{errors.table_number.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="zone" className="text-xs uppercase tracking-widest text-muted-foreground font-medium">
              Zone / Section <span className="normal-case tracking-normal font-normal">(optional)</span>
            </Label>
            <Input
              id="zone"
              {...register("zone")}
              placeholder="e.g., Patio, Bar, Main Floor"
              className="h-9 rounded-sm"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="rounded-none text-xs">
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} className="rounded-none text-xs">
              {isSubmitting ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
