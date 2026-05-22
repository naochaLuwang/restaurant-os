"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Save, Store, FileText, Clock, MapPin } from "lucide-react";

interface Settings {
  id: string;
  name: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  logo_url: string | null;
  tax_rate: number;
  currency: string;
  gst_number: string | null;
  receipt_message: string | null;
  opening_time: string | null;
  closing_time: string | null;
}

function SectionHeader({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary/10 shrink-0">
        <Icon className="h-4 w-4 text-primary" />
      </div>
      <div>
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

function Card({ children, span }: { children: React.ReactNode; span?: string }) {
  return (
    <div className={`bg-card border border-border rounded-xl p-5 space-y-2 ${span || ""}`}>
      {children}
    </div>
  );
}

export default function SettingsPage() {
  const supabase = createClient();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  async function fetchSettings() {
    const { data, error } = await supabase
      .from("restaurant_settings")
      .select("*")
      .limit(1)
      .maybeSingle();

    if (error) {
      toast.error(error.message);
    } else if (data) {
      setSettings(data);
    } else {
      const { data: inserted, error: insertError } = await supabase
        .from("restaurant_settings")
        .insert({ name: "My Restaurant", tax_rate: 0, currency: "₹" })
        .select()
        .single();

      if (insertError) {
        toast.error(insertError.message);
      } else if (inserted) {
        setSettings(inserted);
      }
    }
    setLoading(false);
  }

  async function handleSave() {
    if (!settings) return;
    setSaving(true);
    const { error } = await supabase
      .from("restaurant_settings")
      .update({
        name: settings.name,
        address: settings.address,
        phone: settings.phone,
        email: settings.email,
        website: settings.website,
        tax_rate: settings.tax_rate,
        currency: settings.currency,
        gst_number: settings.gst_number,
        receipt_message: settings.receipt_message,
        opening_time: settings.opening_time,
        closing_time: settings.closing_time,
      })
      .eq("id", settings.id);

    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Settings saved");
    }
    setSaving(false);
  }

  function update(field: keyof Settings, value: string | number | null) {
    if (!settings) return;
    setSettings({ ...settings, [field]: value });
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3 text-muted-foreground text-sm">
          <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
          Loading settings...
        </div>
      </div>
    );
  }

  if (!settings) {
    return <div className="text-center p-8 text-muted-foreground text-sm">No settings found</div>;
  }

  return (
    <div className="h-full overflow-y-auto p-5 lg:p-6 xl:p-8 space-y-8">

      {/* ——— Restaurant Info ——— */}
      <section>
        <SectionHeader icon={Store} title="Restaurant Info" description="Basic details about your restaurant" />
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <Card>
            <Label htmlFor="name" className="text-xs font-medium text-muted-foreground">Restaurant Name</Label>
            <Input id="name" value={settings.name} onChange={(e) => update("name", e.target.value)} className="h-10" />
          </Card>
          <Card>
            <Label htmlFor="phone" className="text-xs font-medium text-muted-foreground">Phone Number</Label>
            <Input id="phone" value={settings.phone || ""} onChange={(e) => update("phone", e.target.value || null)} placeholder="+91 98765 43210" className="h-10" />
          </Card>
          <Card>
            <Label htmlFor="email" className="text-xs font-medium text-muted-foreground">Email Address</Label>
            <Input id="email" type="email" value={settings.email || ""} onChange={(e) => update("email", e.target.value || null)} placeholder="info@restaurant.com" className="h-10" />
          </Card>
          <Card>
            <Label htmlFor="website" className="text-xs font-medium text-muted-foreground">Website</Label>
            <Input id="website" value={settings.website || ""} onChange={(e) => update("website", e.target.value || null)} placeholder="www.restaurant.com" className="h-10" />
          </Card>
          <Card>
            <Label htmlFor="gst" className="text-xs font-medium text-muted-foreground">GST / Tax Number</Label>
            <Input id="gst" value={settings.gst_number || ""} onChange={(e) => update("gst_number", e.target.value || null)} placeholder="22AAAAA0000A1Z5" className="h-10 font-mono" />
          </Card>
        </div>
      </section>

      {/* ——— Address ——— */}
      <section>
        <SectionHeader icon={MapPin} title="Address" description="Location of your restaurant" />
        <div className="grid grid-cols-1 gap-4">
          <Card>
            <Label htmlFor="address" className="text-xs font-medium text-muted-foreground">Full Address</Label>
            <Textarea id="address" value={settings.address || ""} onChange={(e) => update("address", e.target.value || null)} placeholder="123 Main Street, City, State, PIN" rows={2} className="text-sm resize-none" />
          </Card>
        </div>
      </section>

      {/* ——— Billing & Tax ——— */}
      <section>
        <SectionHeader icon={FileText} title="Billing & Tax" description="Currency, tax rate, and receipt settings" />
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <Card>
            <Label htmlFor="currency" className="text-xs font-medium text-muted-foreground">Currency Symbol</Label>
            <Input id="currency" value={settings.currency} onChange={(e) => update("currency", e.target.value)} placeholder="₹" className="h-10" />
          </Card>
          <Card>
            <Label htmlFor="tax_rate" className="text-xs font-medium text-muted-foreground">Tax Rate (%)</Label>
            <Input id="tax_rate" type="number" step="0.01" value={settings.tax_rate} onChange={(e) => update("tax_rate", parseFloat(e.target.value) || 0)} className="h-10 font-mono" />
          </Card>
          <Card>
            <Label htmlFor="receipt_msg" className="text-xs font-medium text-muted-foreground">Receipt Footer Message</Label>
            <Input id="receipt_msg" value={settings.receipt_message || ""} onChange={(e) => update("receipt_message", e.target.value || null)} placeholder="Thank you! Visit again!" className="h-10" />
          </Card>
        </div>
      </section>

      {/* ——— Operating Hours ——— */}
      <section>
        <SectionHeader icon={Clock} title="Operating Hours" description="Opening and closing times" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <Label htmlFor="opening" className="text-xs font-medium text-muted-foreground">Opens At</Label>
            <Input id="opening" type="time" value={settings.opening_time || ""} onChange={(e) => update("opening_time", e.target.value || null)} className="h-10 font-mono" />
          </Card>
          <Card>
            <Label htmlFor="closing" className="text-xs font-medium text-muted-foreground">Closes At</Label>
            <Input id="closing" type="time" value={settings.closing_time || ""} onChange={(e) => update("closing_time", e.target.value || null)} className="h-10 font-mono" />
          </Card>
        </div>
      </section>

      {/* Save */}
      <div className="flex justify-end pb-4">
        <Button onClick={handleSave} disabled={saving} className="h-10 px-6">
          {saving ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
              Saving...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <Save className="h-4 w-4" />
              Save Changes
            </span>
          )}
        </Button>
      </div>
    </div>
  );
}
