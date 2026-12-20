import type { Product } from "../lib/catalog";

export function Specs({ item: p }: { item: Product }) {
  return (
    <dl className="specs">
      {Object.entries({
        Purity: p.purity,
        Weight: p.weight ? p.weight + " g" : null,
        Material: p.purity ? null : p.material,
        Category: p.category,
        Stone: p.stone,
        SKU: p.sku,
      }).map(([key, value]) =>
        value ? (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{value}</dd>
          </div>
        ) : null,
      )}
    </dl>
  );
}
export function PieceInfo({ item }: { item: Product }) {
  return (
    <section className="pieceInfo">
      <h2>Description</h2>
      <p>{item.description || [item.name, item.material].filter(Boolean).join(" · ")}</p>
    </section>
  );
}
