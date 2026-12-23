import type { Product } from "../lib/catalog";

export function productPhotoUrl(value?: string) {
  if (value) {
    try {
      const url = new URL(value);
      if (
        url.origin === "https://res.cloudinary.com" &&
        !url.username &&
        !url.password &&
        /^\/[^/]+\/image\/upload\//.test(url.pathname)
      ) {
        return url.href;
      }
    } catch {
      // Unusable media is displayed with the same fallback as missing media.
    }
  }
}

export function ProductImage({
  product,
  priority = false,
  width = 1000,
  sizes,
}: {
  product: Pick<Product,"name"|"imageUrl">;
  priority?: boolean;
  width?: number;
  sizes?: string;
}) {
  const privatePhoto=product.imageUrl&&/^\/api\/inquiries\/[a-f0-9]{24}$/.test(product.imageUrl);
  const src = privatePhoto?product.imageUrl:productPhotoUrl(product.imageUrl);
  const url = (w: number) =>
    src?.replace("/image/upload/", "/image/upload/f_auto,q_auto,c_limit,w_" + w + "/");
  const widths = [128, 256, 384, 640, 800, 1000, 1280].filter((w) => w <= width);
  return (
    <div className="product-image">
      {src ? (
        <img
          alt={product.name}
          src={url(width)}
          width={width}
          height={width}
          srcSet={privatePhoto?undefined:widths.map((w) => url(w) + " " + w + "w").join(", ")}
          sizes={
            sizes ??
            (width <= 128
              ? "96px"
              : width <= 640
                ? "(max-width:760px) 46vw, 300px"
                : "(max-width:760px) 92vw, 560px")
          }
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
          decoding="async"
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
        />
      ) : (
        <img src="/icons/Gem3.svg" alt="" />
      )}
    </div>
  );
}
