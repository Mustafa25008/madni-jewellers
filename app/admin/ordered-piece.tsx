import { useRef } from "react";
import { X } from "lucide-react";
import { ProductImage, productPhotoUrl } from "../../components/product-image";
import { type Order, type Item, money, purityOf, weightOf } from "./shared";

export function OrderedPiece({ item, current }: { item: Order["items"][number]; current?: Item }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const piece = item.kind ? item : { ...current, ...item };
  const design = item.design;
  const specs = [piece.sku, piece.purity ?? (current && !item.kind ? purityOf(current) : ""),
    piece.weight ? piece.weight + " g" : current && !item.kind ? weightOf(current) : ""]
    .filter(v => v && v !== "—").join(" · ");
  const photos = [...new Set([piece.imageUrl, ...(piece.images ?? []), ...(design?.references ?? [])]
    .map(productPhotoUrl).filter((url): url is string => !!url))];
  const details = [
    ["Category", piece.category], ["Material", piece.material], ["Stone / gem", piece.stone],
    ["Stone price", piece.stonePrice ? money(piece.stonePrice) : undefined],
    ["Making charges", piece.charges != null ? money(piece.charges) : undefined],
    ["Size", design?.size], ["Dimensions", design?.dimensions], ["Gold colour", design?.colour],
    ["Engraving", design?.engraving], ["Included pieces", design?.included?.join(", ")],
    ["Description", piece.description], ["Custom instructions", design?.instructions],
    ["Unit price", money(item.price)], ["Quantity", item.quantity ?? 1],
    ["Line total", money((item.price ?? 0) * (item.quantity ?? 1))],
  ];
  return <div className="orderPiece">
    <ProductImage product={piece} width={160} />
    <div><strong>{item.name}</strong>{specs && <p>{specs}</p>}
      <button type="button" className="pieceLink" aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}>View details</button>
    </div>
    <span>Qty {item.quantity ?? 1}</span>
    <strong>{money((item.price ?? 0) * (item.quantity ?? 1))}</strong>
    <dialog className="staffDialog orderedPiece" ref={dialog} aria-label={item.name}
      onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
      <div className="mjHead">
        <h2>{item.name}</h2>
        <button type="button" className="square" aria-label="Close" onClick={() => dialog.current?.close()}><X /></button>
      </div>
      <p>{item.kind ? item.kind + " · Recorded at checkout" : "Older order · Missing specifications may reflect the current catalogue."}</p>
      <strong>{specs}</strong>
      {photos.length > 0 && <div className="orderedPhotos">{photos.map((url,index) =>
        <a key={url} href={url} target="_blank" rel="noreferrer" aria-label={"Open photo " + (index+1)}>
          <ProductImage product={{ ...piece, imageUrl: url }} width={320} />
        </a>)}</div>}
      {design?.references?.filter(url=>/^\/api\/inquiries\/[a-f0-9]{24}$/.test(url)).map(url=><a key={url} href={url} target="_blank" rel="noreferrer">View design reference</a>)}
      <dl>{details.map(([label,value]) => value != null && value !== "" &&
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    </dialog>
  </div>;
}
