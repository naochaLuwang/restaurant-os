import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";

export async function requireAuth() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile || !["owner", "staff"].includes(profile.role)) {
    redirect("/login");
  }

  return { user, profile, supabase };
}

export async function requireOwner() {
  const { user, profile, supabase } = await requireAuth();

  if (profile.role !== "owner") {
    redirect("/dashboard");
  }

  return { user, profile, supabase };
}
