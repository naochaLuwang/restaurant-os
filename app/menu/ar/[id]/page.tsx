import { createClient } from "@/utils/supabase/server";
import { notFound } from "next/navigation";
import { ARViewer } from "@/components/menu/ar-viewer";
import type { Metadata } from "next";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("menu_items")
    .select("name, description, image_url, model_url, categories!inner(name)")
    .eq("menu_items.id", id)
    .single();

  if (!data) return { title: "Menu Item" };

  return {
    title: `${data.name} — ${(data.categories as unknown as { name: string }).name} | Mise en Place`,
    description: data.description || `View ${data.name} in AR`,
    openGraph: data.image_url ? { images: [data.image_url] } : undefined,
  };
}

export default async function ARPreviewPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: item, error } = await supabase
    .from("menu_items")
    .select(`
      id, name, description, price, image_url, model_url, dietary_tags,
      categories!inner(name)
    `)
    .eq("menu_items.id", id)
    .single();

  if (error || !item) notFound();

  const category = item.categories as unknown as { name: string };

  return (
    <div className="min-h-dvh bg-background">
      <ARViewer
        item={{
          id: item.id,
          name: item.name,
          description: item.description,
          price: item.price,
          imageUrl: item.image_url,
          modelUrl: item.model_url,
          dietaryTags: item.dietary_tags,
          category: category.name,
        }}
      />
    </div>
  );
}
