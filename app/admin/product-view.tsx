import { toast } from "../../components/feedback";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Banknote, ChevronLeft, ChevronRight, House, ImageOff, Pencil, Sparkles, X } from "lucide-react";
import { ProductImage, productPhotoUrl } from "../../components/product-image";
import { useExclusiveTransition } from "../../components/submission";
import { changeProduct } from "./actions";
import { type Item, Tag, money, purityOf, statusOf, weightOf } from "./shared";

function Gallery({ product }: { product: Item }) {
  const [index, setIndex] = useState(0);
  const photos = Array.from(new Set(
    [product.imageUrl, ...(product.images ?? [])].map(productPhotoUrl)
      .filter((url): url is string => !!url),
  ));
  const current = photos[index];
  const move = (step: number) => setIndex(i => (i + step + photos.length) % photos.length);
  if (!current) return <div className="emptyPhoto"><ImageOff /> No photo available</div>;
  return (
    <div className="pieceGallery" role="group" aria-label="Product photos"
      onKeyDown={e => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          move(e.key === "ArrowLeft" ? -1 : 1);
        }
      }}>
      <div className="photoStage">
        <a href={current} target="_blank" rel="noopener noreferrer" className="fullPhoto"
          aria-label="Open original photo in a new tab">
          <ProductImage product={{ ...product, imageUrl: current }} priority />
        </a>
        {photos.length > 1 && <>
          <button type="button" aria-label="Previous photo" onClick={() => move(-1)}><ChevronLeft /></button>
          <button type="button" aria-label="Next photo" onClick={() => move(1)}><ChevronRight /></button>
          <span aria-live="polite">{index + 1} / {photos.length}</span>
        </>}
      </div>
      {photos.length > 1 && (
        <div className="photoChoices">
          {photos.map((imageUrl, i) => (
            <button key={imageUrl} type="button" aria-pressed={i === index}
              aria-label={"Show photo " + (i + 1)} onClick={() => setIndex(i)}>
              <ProductImage product={{ ...product, imageUrl }} width={160} />
            </button>
          ))}
        </div>
      )}
      {product.demo && <small>Illustrative photo{product.photoSource?.startsWith("https://unsplash.com/photos/") &&
        <> · <a href={product.photoSource} target="_blank" rel="noopener noreferrer">Photo credit ↗</a></>}</small>}
    </div>
  );
}

const choices = [
  ["featured", "Featured on home page", House],
  ["arrival", "New arrival", Sparkles],
  ["allowCod", "Cash on delivery", Banknote],
] as const;

export function ProductView({ product, editHref, onClose, onSaved }: {
  product: Item; editHref: string; onClose: () => void; onSaved: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [busy, start] = useExclusiveTransition();
  const [error, setError] = useState("");
  function report(text:string){ setError(text); if(text) toast(text,true,dialog.current); }
  const [settings, setSettings] = useState({
    featured: !!product.featured, arrival: !!product.arrival, allowCod: !!product.allowCod,
  });
  const dirty = choices.some(([key]) => settings[key] !== !!product[key]);
  const making = product.charges ?? 0;
  const stone = product.stonePrice ?? 0;
  const gold = product.autoPrice && product.price != null ? product.price - making - stone : null;
  const purity = purityOf(product);
  const weight = weightOf(product);
  useEffect(() => { dialog.current?.showModal(); }, []);

  function save() {
    if (!dirty || busy) return;
    report("");
    start(async () => {
      const status = await changeProduct(product._id, "settings", product.updatedAt, settings).catch(() => 503);
      if (status !== 200) {
        report(status === 409 ? "This product changed. Reload the list before editing." : "Could not save settings. Please try again.");
        return;
      }
      dialog.current?.close();
      onSaved();
    });
  }

  return (
    <dialog ref={dialog} className="productView" aria-labelledby="productViewTitle"
      onClose={onClose} onCancel={e => { if (busy || dirty) e.preventDefault(); }}
      onClick={e => { if (!busy && !dirty && e.target === e.currentTarget) dialog.current?.close(); }}>
      <div className="productViewHead">
        <div>
          <div className="pieceMeta">{product.category}{product.sku && <span>SKU {product.sku}</span>}</div>
          <h2 id="productViewTitle">{product.name}</h2>
        </div>
        <Tag value={statusOf(product)} />
        <button className="square" type="button" aria-label="Close product details" disabled={busy || dirty}
          onClick={() => dialog.current?.close()}><X /></button>
      </div>
      <div className="productViewBody">
        <Gallery product={product} />
        <div className="pieceInfo">
          <div className="piecePrice">
            <div><span>Selling price</span><span>{product.autoPrice ? "Auto pricing" : "Manual price"}</span></div>
            <strong>{money(product.price)}</strong>
            {(gold !== null || making > 0 || stone > 0) && <dl>
              {gold !== null && <div><dt>Gold value</dt><dd>{money(gold)}</dd></div>}
              {(product.autoPrice || making > 0) && <div><dt>Making charges</dt><dd>{money(making)}</dd></div>}
              {stone > 0 && <div><dt>Stone price</dt><dd>{money(stone)}</dd></div>}
            </dl>}
          </div>
          <dl className="pieceSpecs">
            {purity !== "—" ? <div><dt>Gold purity</dt><dd>{purity}</dd></div> :
              product.material && <div><dt>Material</dt><dd>{product.material}</dd></div>}
            {weight !== "—" && <div><dt>Weight</dt><dd>{weight}</dd></div>}
            {product.stone && <div><dt>Stone / gem</dt><dd>{product.stone}</dd></div>}
          </dl>
          <div className="pieceDescription">
            <h3>Description</h3>
            <p>{product.description?.trim() || "No description added yet."}</p>
          </div>
          <div className="pieceOptions">
            <h3>Store settings</h3>
            {choices.map(([key, label, Icon]) => (
              <label key={key} className="toggle">
                <Icon aria-hidden="true" />{label}
                <input type="checkbox" role="switch" disabled={busy} checked={settings[key]}
                  onChange={e => setSettings({ ...settings, [key]: e.target.checked })} />
              </label>
            ))}
          </div>
        </div>
      </div>
      <div className="pieceFooter">
        {error && <p role="alert">{error}</p>}
        {dirty ? <>
          <button disabled={busy} onClick={() => dialog.current?.close()}>Discard changes</button>
          <button disabled={busy} className="primary" onClick={save}>{busy ? "Saving…" : "Save changes"}</button>
        </> : <>
          <button type="button" disabled={busy} onClick={() => dialog.current?.close()}>Close</button>
          <button type="button" className="primary" disabled={busy} aria-busy={busy}
            onClick={() => start(async () => { router.push(editHref); })}>
            <Pencil /> {busy ? "Opening…" : "Edit product"}
          </button>
        </>}
      </div>
    </dialog>
  );
}
