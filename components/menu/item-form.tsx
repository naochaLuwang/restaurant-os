"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { menuItemSchema, type MenuItemFormValues } from "@/lib/validations/menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ImageUpload } from "./image-upload";
import { ModelUpload } from "./model-upload";
import { X, ArrowLeft, Leaf, Beef, ImageIcon, Box } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const DIETARY_OPTIONS = [
  "vegetarian",
  "vegan",
  "gluten-free",
  "nut-free",
  "spicy",
  "halal",
] as const;

interface Category {
  id: string;
  name: string;
}

interface ItemFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: MenuItemFormValues) => Promise<void>;
  defaultValues?: Partial<MenuItemFormValues> & { id?: string };
  categories: Category[];
  title: string;
}

export function ItemForm({
  open,
  onOpenChange,
  onSubmit,
  defaultValues,
  categories,
  title,
}: ItemFormProps) {
  const [selectedTags, setSelectedTags] = useState<string[]>(
    defaultValues?.dietary_tags || []
  );
  const [imageUrl, setImageUrl] = useState<string | null>(
    defaultValues?.image_url ?? null
  );
  const [modelUrl, setModelUrl] = useState<string | null>(
    defaultValues?.model_url ?? null
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    reset,
    watch,
  } = useForm<MenuItemFormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(menuItemSchema) as any,
    defaultValues: defaultValues || {
      name: "",
      description: "",
      price: 0,
      category_id: "",
      food_type: "veg",
      dietary_tags: [],
    },
  });

  const foodType = watch("food_type");

  function toggleTag(tag: string) {
    const newTags = selectedTags.includes(tag)
      ? selectedTags.filter((t) => t !== tag)
      : [...selectedTags, tag];
    setSelectedTags(newTags);
    setValue("dietary_tags", newTags);
  }

  function handleImageChange(url: string | null) {
    setImageUrl(url);
    setValue("image_url", url);
  }

  function handleModelChange(url: string | null) {
    setModelUrl(url);
    setValue("model_url", url);
  }

  async function onSubmitForm(data: MenuItemFormValues) {
    data.dietary_tags = selectedTags;
    data.image_url = imageUrl;
    data.model_url = modelUrl;
    await onSubmit(data);
    reset();
    setSelectedTags([]);
    setImageUrl(null);
    setModelUrl(null);
    onOpenChange(false);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      <form id="menu-item-form" onSubmit={handleSubmit(onSubmitForm)} className="flex flex-col flex-1 min-h-0">
        <header className="flex items-center justify-between h-16 px-6 border-b border-border shrink-0 bg-white">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Cancel</span>
            </button>
            <span className="w-px h-6 bg-border" />
            <h2 className="text-base font-semibold tracking-tight">{title}</h2>
          </div>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="h-9 px-5 text-sm"
          >
            {isSubmitting ? "Saving..." : "Save Item"}
          </Button>
        </header>

        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-6xl px-6 py-10">
            <div className="grid grid-cols-12 gap-10">
              {/* ───── Left Column ───── */}
              <div className="col-span-12 lg:col-span-7 space-y-10">
                <section>
                  <div className="flex items-center gap-3 mb-6">
                    <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-primary/10 text-primary text-[11px] font-bold">
                      1
                    </span>
                    <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      Basic Information
                    </h3>
                  </div>

                  <div className="space-y-2.5">
                    <Label htmlFor="name" className="text-sm font-medium text-foreground">
                      Dish Name
                    </Label>
                    <Input
                      id="name"
                      {...register("name")}
                      placeholder="e.g., Butter Chicken"
                      className="h-12 text-base px-4"
                    />
                    {errors.name && (
                      <p className="text-xs text-destructive flex items-center gap-1 mt-1">{errors.name.message}</p>
                    )}
                  </div>

                  <div className="mt-5 space-y-2.5">
                    <Label htmlFor="description" className="text-sm font-medium text-foreground">
                      Description
                    </Label>
                    <Textarea
                      id="description"
                      {...register("description")}
                      placeholder="Describe the dish — ingredients, taste, serving suggestions..."
                      rows={3}
                      className="text-base px-4 py-3"
                    />
                  </div>

                  <div className="mt-5 space-y-2.5">
                    <Label htmlFor="category_id" className="text-sm font-medium text-foreground">
                      Category
                    </Label>
                    <select
                      id="category_id"
                      {...register("category_id")}
                      className="flex h-12 w-full rounded-md border border-input bg-background px-4 text-base ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                      <option value="">Select a category</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                    {errors.category_id && (
                      <p className="text-xs text-destructive flex items-center gap-1 mt-1">{errors.category_id.message}</p>
                    )}
                  </div>
                </section>

                <section>
                  <div className="flex items-center gap-3 mb-6">
                    <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-primary/10 text-primary text-[11px] font-bold">
                      2
                    </span>
                    <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      Pricing & Type
                    </h3>
                  </div>

                  <div className="grid grid-cols-5 gap-5">
                    <div className="col-span-2 space-y-2.5">
                      <Label htmlFor="price" className="text-sm font-medium text-foreground">
                        Price (₹)
                      </Label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg text-muted-foreground font-semibold">
                          ₹
                        </span>
                        <Input
                          id="price"
                          type="number"
                          step="0.01"
                          {...register("price")}
                          placeholder="0.00"
                          className="h-12 pl-10 pr-4 font-mono text-lg"
                        />
                      </div>
                      {errors.price && (
                        <p className="text-xs text-destructive flex items-center gap-1 mt-1">{errors.price.message}</p>
                      )}
                    </div>
                  </div>

                  <div className="mt-6 space-y-3">
                    <Label className="text-sm font-medium text-foreground">
                      Food Type
                    </Label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setValue("food_type", "veg")}
                        className={cn(
                          "flex items-center gap-3 rounded-xl border-2 p-4 transition-all",
                          foodType === "veg"
                            ? "border-emerald-500 bg-emerald-50 shadow-sm shadow-emerald-200/50"
                            : "border-border hover:border-muted-foreground/30"
                        )}
                      >
                        <span
                          className={cn(
                            "flex items-center justify-center w-10 h-10 rounded-lg transition-colors",
                            foodType === "veg"
                              ? "bg-emerald-500 text-white"
                              : "bg-muted text-muted-foreground"
                          )}
                        >
                          <Leaf className="h-5 w-5" />
                        </span>
                        <div className="text-left">
                          <p
                            className={cn(
                              "text-sm font-semibold",
                              foodType === "veg" ? "text-emerald-800" : "text-foreground"
                            )}
                          >
                            Vegetarian
                          </p>
                          <p className="text-xs text-muted-foreground">
                            No meat, no fish
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setValue("food_type", "non-veg")}
                        className={cn(
                          "flex items-center gap-3 rounded-xl border-2 p-4 transition-all",
                          foodType === "non-veg"
                            ? "border-orange-500 bg-orange-50 shadow-sm shadow-orange-200/50"
                            : "border-border hover:border-muted-foreground/30"
                        )}
                      >
                        <span
                          className={cn(
                            "flex items-center justify-center w-10 h-10 rounded-lg transition-colors",
                            foodType === "non-veg"
                              ? "bg-orange-500 text-white"
                              : "bg-muted text-muted-foreground"
                          )}
                        >
                          <Beef className="h-5 w-5" />
                        </span>
                        <div className="text-left">
                          <p
                            className={cn(
                              "text-sm font-semibold",
                              foodType === "non-veg" ? "text-orange-800" : "text-foreground"
                            )}
                          >
                            Non-Vegetarian
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Contains meat or fish
                          </p>
                        </div>
                      </button>
                    </div>
                  </div>
                </section>

                <section>
                  <div className="flex items-center gap-3 mb-6">
                    <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-primary/10 text-primary text-[11px] font-bold">
                      3
                    </span>
                    <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      Dietary Labels
                    </h3>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {DIETARY_OPTIONS.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className={cn(
                          "text-sm px-4 py-2.5 border-2 rounded-xl transition-all",
                          selectedTags.includes(tag)
                            ? "border-primary bg-primary/10 text-primary font-semibold shadow-sm"
                            : "border-muted-foreground/20 text-muted-foreground hover:border-muted-foreground/40 hover:text-foreground"
                        )}
                      >
                        {tag}
                        {selectedTags.includes(tag) && (
                          <X className="ml-2 h-3.5 w-3.5 inline align-text-bottom" />
                        )}
                      </button>
                    ))}
                  </div>
                </section>
              </div>

              {/* ───── Right Column ───── */}
              <div className="col-span-12 lg:col-span-5 space-y-10">
                <section>
                  <div className="flex items-center gap-3 mb-6">
                    <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-primary/10 text-primary text-[11px] font-bold">
                      <ImageIcon className="h-3.5 w-3.5" />
                    </span>
                    <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      Photo
                    </h3>
                  </div>

                  <div className="bg-muted/30 rounded-2xl border border-border/60 p-5">
                    <ImageUpload
                      currentImage={defaultValues?.image_url}
                      onImageChange={handleImageChange}
                    />
                  </div>
                </section>

                <section>
                  <div className="flex items-center gap-3 mb-6">
                    <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-primary/10 text-primary text-[11px] font-bold">
                      <Box className="h-3.5 w-3.5" />
                    </span>
                    <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      3D Model <span className="font-normal normal-case">(optional)</span>
                    </h3>
                  </div>

                  <div className="bg-muted/30 rounded-2xl border border-border/60 p-5">
                    <ModelUpload
                      currentModel={defaultValues?.model_url}
                      onModelChange={handleModelChange}
                    />
                  </div>
                </section>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
