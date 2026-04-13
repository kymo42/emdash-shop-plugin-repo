export type ProductType = "physical" | "service";
export type ProductStatus = "draft" | "published" | "archived";

export interface ProductVariant {
  id?: string;
  productId?: string;
  sku: string;
  title: string;
  priceCents: number;
  compareAtCents?: number;
  stock: number;
  weightGrams?: number;
  lengthCm?: number;
  widthCm?: number;
  heightCm?: number;
  options?: Record<string, string>;
}

export interface Product {
  id: string;
  slug: string;
  type: ProductType;
  status: ProductStatus;
  title: string;
  description: string;
  shortDescription?: string;
  category?: string;
  tags: string[];
  visibility: "public" | "private";
  featuredImage?: string;
  createdAt: string;
  updatedAt: string;
  variants: ProductVariant[];
}

export interface ShippingQuoteRequest {
  destinationCountry: string;
  destinationPostcode: string;
  cartWeightGrams: number;
  cartValueCents: number;
}

export interface ShippingQuote {
  carrier: string;
  serviceCode: string;
  serviceName: string;
  amountCents: number;
  etaDays?: string;
}

export type OrderStatus = "pending" | "paid" | "fulfilled" | "cancelled";

export interface OrderItem {
  productId: string;
  variantId: string;
  title: string;
  sku: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
}

export interface Order {
  id: string;
  status: OrderStatus;
  customerEmail: string;
  customerName: string;
  shippingCountry: string;
  shippingPostcode: string;
  shippingAddress1: string;
  shippingAddress2?: string;
  shippingService: string;
  shippingCostCents: number;
  subtotalCents: number;
  totalCents: number;
  createdAt: string;
  items: OrderItem[];
}

export interface CarrierSettings {
  adapterName: "auspost" | "generic";
  enabled: boolean;
  apiKey?: string;
  endpoint?: string;
  originPostcode?: string;
  fallbackRateCents?: number;
}

export interface ShopSettings {
  currency: string;
  storeName: string;
  stripePublishableKey?: string;
  stripeSecretKey?: string;
  taxMode: "simple";
  flatTaxRatePercent: number;
  carriers: CarrierSettings[];
}
