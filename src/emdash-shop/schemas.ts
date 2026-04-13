import { z } from "zod";

export const productVariantSchema = z.object({
  id: z.string().min(1).optional(),
  productId: z.string().min(1).optional(),
  sku: z.string().min(1),
  title: z.string().min(1),
  priceCents: z.number().int().nonnegative(),
  compareAtCents: z.number().int().nonnegative().optional(),
  stock: z.number().int().nonnegative(),
  weightGrams: z.number().nonnegative().optional(),
  lengthCm: z.number().nonnegative().optional(),
  widthCm: z.number().nonnegative().optional(),
  heightCm: z.number().nonnegative().optional(),
  options: z.record(z.string()).optional(),
});

export const productSchema = z.object({
  id: z.string().min(1).optional(),
  slug: z.string().min(1),
  type: z.enum(["physical", "service"]),
  status: z.enum(["draft", "published", "archived"]),
  title: z.string().min(2),
  description: z.string().min(2),
  shortDescription: z.string().optional(),
  category: z.string().optional(),
  tags: z.array(z.string()).default([]),
  visibility: z.enum(["public", "private"]).default("public"),
  featuredImage: z.string().url().optional(),
  variants: z.array(productVariantSchema).min(1),
});

export const bulkProductActionSchema = z.object({
  action: z.enum(["publish", "archive", "draft", "delete"]),
  ids: z.array(z.string().min(1)).min(1),
});

export const shippingQuoteSchema = z.object({
  destinationCountry: z.string().min(2),
  destinationPostcode: z.string().min(2),
  cartWeightGrams: z.number().positive(),
  cartValueCents: z.number().int().nonnegative(),
});

export const checkoutItemSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().min(1),
  quantity: z.number().int().positive(),
});

export const createOrderSchema = z.object({
  customerEmail: z.string().email(),
  customerName: z.string().min(1),
  shippingCountry: z.string().min(2),
  shippingPostcode: z.string().min(2),
  shippingAddress1: z.string().min(2),
  shippingAddress2: z.string().optional(),
  shippingService: z.string().min(1),
  shippingCostCents: z.number().int().nonnegative(),
  items: z.array(checkoutItemSchema).min(1),
});
