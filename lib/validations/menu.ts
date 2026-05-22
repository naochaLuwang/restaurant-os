import * as z from "zod";

export const categorySchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
});

export const menuItemSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  price: z.coerce.number().min(0, "Price must be positive"),
  category_id: z.string().min(1, "Category is required"),
  food_type: z.enum(["veg", "non-veg"]).default("veg"),
  dietary_tags: z.array(z.string()).default([]),
  image_url: z.string().nullable().optional(),
  model_url: z.string().nullable().optional(),
});

export const modifierGroupSchema = z.object({
  name: z.string().min(1, "Name is required"),
  min_selection: z.coerce.number().min(0).default(0),
  max_selection: z.coerce.number().min(1).default(1),
});

export const modifierSchema = z.object({
  name: z.string().min(1, "Name is required"),
  price_adjustment: z.coerce.number().default(0),
});

export type CategoryFormValues = z.infer<typeof categorySchema>;
export type MenuItemFormValues = z.infer<typeof menuItemSchema>;
export type ModifierGroupFormValues = z.infer<typeof modifierGroupSchema>;
export type ModifierFormValues = z.infer<typeof modifierSchema>;
