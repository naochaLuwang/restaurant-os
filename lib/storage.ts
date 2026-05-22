import { createClient } from "@/utils/supabase/client";

const MENU_IMAGES_BUCKET = "menu-images";

export async function uploadMenuImage(file: File): Promise<string> {
  const supabase = createClient();

  const ext = file.name.split(".").pop();
  const fileName = `${crypto.randomUUID()}.${ext}`;
  const filePath = `menu-items/${fileName}`;

  const { error } = await supabase.storage
    .from(MENU_IMAGES_BUCKET)
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
    });

  if (error) throw error;

  const { data: publicUrl } = supabase.storage
    .from(MENU_IMAGES_BUCKET)
    .getPublicUrl(filePath);

  return publicUrl.publicUrl;
}

export async function uploadMenuModel(file: File): Promise<string> {
  const supabase = createClient();

  const ext = file.name.split(".").pop();
  const fileName = `${crypto.randomUUID()}.${ext}`;
  const filePath = `models/${fileName}`;

  const { error } = await supabase.storage
    .from(MENU_IMAGES_BUCKET)
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
    });

  if (error) throw error;

  const { data: publicUrl } = supabase.storage
    .from(MENU_IMAGES_BUCKET)
    .getPublicUrl(filePath);

  return publicUrl.publicUrl;
}

export async function deleteMenuFile(fileUrl: string): Promise<void> {
  const supabase = createClient();

  try {
    const { pathname } = new URL(fileUrl);
    const segments = pathname.split("/");
    const bucketIndex = segments.findIndex((s) => s === MENU_IMAGES_BUCKET);
    if (bucketIndex === -1) return;

    const filePath = segments.slice(bucketIndex + 1).join("/");

    await supabase.storage.from(MENU_IMAGES_BUCKET).remove([filePath]);
  } catch {
    // Invalid URL or already removed
  }
}
