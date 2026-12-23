import "server-only";
import { backendGet } from "./backend";
import { isProduct, type Product } from "./catalog";

const samples: Product[] = [
  {
    arrival: true,
    name: "Noor Bridal Necklace Set",
    slug: "noor-bridal-necklace-set",
    category: "Necklaces",
    material: "22K Gold · 48.5 g",
    price: 1725000,
  },
  {
    name: "Mehrab Gold Ring",
    slug: "mehrab-gold-ring",
    category: "Rings",
    material: "22K Gold · 6.2 g",
    price: 228500,
  },
  {
    name: "Zeba Diamond Earrings",
    slug: "zeba-diamond-earrings",
    category: "Earrings",
    material: "18K Gold · 4.8 g",
    price: 196000,
  },
  {
    featured: true,
    name: "Sitara Gold Bangles (Pair)",
    slug: "sitara-gold-bangles-pair",
    category: "Bangles",
    material: "22K Gold · 36.0 g",
    price: 1284000,
  },
  {
    name: "Hina Pendant Set",
    slug: "hina-pendant-set",
    category: "Sets",
    material: "21K Gold · 14.3 g",
    price: 512000,
  },
  {
    name: "Laiba Kundan Jhumkay",
    slug: "laiba-kundan-jhumkay",
    category: "Earrings",
    material: "22K Gold · 11.4 g",
    price: 408500,
  },
  {
    name: "Aleena Solitaire Ring",
    slug: "aleena-solitaire-ring",
    category: "Rings",
    material: "18K Gold · 3.9 g",
    price: 342000,
  },
  {
    name: "Ruby Bridal Tikka",
    slug: "ruby-bridal-tikka",
    category: "Bridal",
    material: "22K Gold · 17.8 g",
    price: 642000,
  },
  {
    name: "Classic Gold Chain",
    slug: "classic-gold-chain",
    category: "Chains",
    material: "22K Gold · 12.0 g",
    price: 438000,
  },
];

export async function getCollection(page = 1) {
  const response = await backendGet(`/api/products?page=${page}`);
  const data = response?.ok ? await response.json().catch(() => null) : null;
  if (Array.isArray(data?.items)) {
    const items: Product[] = data.items.filter(isProduct);
    return { items, preview: false, unavailable: false, hasNextPage: data.hasNextPage === true };
  }
  const preview = process.env.NODE_ENV === "development";
  return {
    items: preview && page === 1 ? samples : [],
    preview,
    unavailable: !preview,
    hasNextPage: false,
  };
}

export async function getPiece(slug: string) {
  const response = await backendGet(`/api/products/${slug}`);
  if (response?.status === 404) return null;
  if (response?.ok) {
    const product = await response.json().catch(() => null);
    if (isProduct(product)) return { product, preview: false };
  }
  if (process.env.NODE_ENV === "development") {
    const product = samples.find((item) => item.slug === slug);
    return product ? { product, preview: true } : null;
  }
  return undefined;
}

type Category = {name:string; original?:string; imageUrl?:string; fallbackUrl?:string; count?:number};
export async function getCategories():Promise<Category[]>{
  const result=await backendGet("/api/products/info/categories");
  const list=result?.ok?await result.json().catch(()=>null):null;
  return Array.isArray(list)?list:["Necklaces","Rings","Bangles","Earrings","Bridal","Nosepin"].map(name=>({name,original:name}));
}
