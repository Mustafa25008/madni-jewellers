export type Product = {
  sku?: string;
  weight?: number;
  purity?: string;
  stone?: string;
  charges?: number;
  stonePrice?: number;
  autoPrice?: boolean;
  createdAt?: string;
  featured?: boolean;
  images?: string[];
  name: string;
  category?: string;
  material?: string;
  price?: number;
  quantity?: number;
  slug: string;
  description?: string;
  imageUrl?: string;
  demo?: boolean;
  arrival?: boolean;
  allowCod?: boolean;
  photoSource?: string;
};

export const productSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isProduct(value: unknown): value is Product {
  if (!value || typeof value !== "object") return false;
  const product = value as Partial<Product>;
  return (
    typeof product.name === "string" &&
    (product.price === undefined || Number.isSafeInteger(product.price)) &&
    (product.category === undefined || typeof product.category === "string") &&
    (product.material === undefined || typeof product.material === "string") &&
    typeof product.slug === "string" &&
    product.slug.length <= 100 &&
    productSlug.test(product.slug) &&
    (product.description === undefined || typeof product.description === "string") &&
    (product.imageUrl === undefined || typeof product.imageUrl === "string")
  );
}
