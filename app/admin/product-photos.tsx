import { toast } from "../../components/feedback";
import { imageError } from "../../lib/images";
import { useEffect, useRef, useState } from "react";
import { Upload, X } from "lucide-react";
import { ProductImage } from "../../components/product-image";
import type { Item } from "./shared";

type Photo = string | File;
// Keep six prepared files inside the 13 MB server action request budget.
const limit = 2_000_000;

async function prepare(file: File) {
  if (imageError(file)) throw Error();
  const bitmap = await createImageBitmap(file);
  try {
    if (file.size <= limit) return file;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error();
    for (const edge of [1800, 1500, 1200]) {
      const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.93, 0.84, 0.75]) {
        const blob = await new Promise<Blob | null>(resolve =>
          canvas.toBlob(resolve, "image/webp", quality));
        if (blob && blob.size <= limit) {
          return new File([blob], blob.type === "image/webp" ? "photo.webp" : "photo.png", { type: blob.type });
        }
        if (blob?.type !== "image/webp") break;
      }
    }
    throw Error();
  } finally {
    bitmap.close();
  }
}

function LocalPhoto({ file }: { file: File }) {
  const input = useRef<HTMLInputElement>(null);
  const [src, setSrc] = useState("");
  useEffect(() => {
    const transfer = new DataTransfer();
    transfer.items.add(file);
    if (input.current) input.current.files = transfer.files;
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return <>
    <input hidden type="file" name="image" ref={input} />
    {src && <img src={src} alt="Upload preview" />}
  </>;
}

export function ProductPhotos({ item, onPreparing }: { item?: Item; onPreparing: (value: boolean) => void }) {
  const [photos, setPhotos] = useState<Photo[]>(() =>
    Array.from(new Set([item?.imageUrl, ...(item?.images ?? [])].filter((url): url is string => !!url))));
  const [busy, setBusy] = useState(false);
  const [error, showError] = useState("");
  function setError(text:string) { showError(text); if(text) toast(text,true); }
  const picker = useRef<HTMLInputElement>(null);

  async function add(files: File[]) {
    if (!files.length || busy) return;
    if (photos.length + files.length > 6) {
      setError("Choose up to six photos in total.");
      return;
    }
    onPreparing(true);
    setBusy(true);
    picker.current?.setCustomValidity("Please wait for photos to finish processing.");
    setError("");
    const added: File[] = [];
    const failed: string[] = [];
    for (const file of files) {
      try { added.push(await prepare(file)); }
      catch { failed.push(file.name); }
    }
    if (failed.length) setError("Could not prepare " + failed.join(", ") + ". Try a smaller JPEG, PNG or WebP up to 10 MB.");
    setPhotos(current => [...current, ...added]);
    picker.current?.setCustomValidity("");
    onPreparing(false);
    setBusy(false);
  }

  return <section className="box">
    <h2>Product images</h2>
    <p>{photos.length} of 6 images</p>
    <label className="drop" onDragOver={e => e.preventDefault()}
      onDrop={e => { e.preventDefault(); void add(Array.from(e.dataTransfer.files)); }}>
      <Upload />
      {busy ? "Preparing photos…" : "Drag & drop or click to upload"}
      <p>JPEG, PNG or WebP · Up to 10 MB each</p>
      <input ref={picker} type="file" multiple accept="image/jpeg,image/png,image/webp"
        onClick={e => { if (busy) e.preventDefault(); }}
        onChange={e => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          void add(files);
        }} />
    </label>
    {error && <p role="alert">{error}</p>}
    <div className="thumbs">
      {photos.map((photo, i) => <div className="photoTile" key={i}>
        {typeof photo === "string" ? <>
          <input type="hidden" name="image" value={photo} />
          <ProductImage product={{name: "Product", slug: "", imageUrl: photo}} />
        </> : <LocalPhoto file={photo} />}
        <button type="button" className="removePhoto" aria-label={"Remove photo " + (i + 1)}
          title="Remove photo" onClick={() => {
            setError("");
            setPhotos(photos.filter((_, n) => n !== i));
          }}><X size={16} /></button>
        <button type="button" className="mainPhoto" aria-pressed={i === 0}
          title={i ? "Set as cover image" : "Cover image"}
          aria-label={i ? "Set photo " + (i + 1) + " as cover" : "Cover image"}
          onClick={() => setPhotos([photo, ...photos.filter((_, n) => n !== i)])}>
          {i ? "Set cover" : "Cover"}
        </button>
      </div>)}
    </div>
  </section>;
}
