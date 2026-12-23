"use client";
import { useRef } from "react";
import { checkImage, imageTypes, uploadHint } from "../lib/images";
import { toast } from "./feedback";

export function ProofInput({ name, kind="receipt" }: { name: "image" | "proof"; kind?:"receipt"|"reference" }) {
  const version = useRef(0);
  return <><input type="file" required={name === "image"} name={name} accept={imageTypes}
    onChange={async event => {
      const input = event.currentTarget;
      const selected = input.files?.[0];
      const request = ++version.current;
      input.setCustomValidity(selected ? "Please wait while the image is checked." : "");
      if (!selected) return;
      const error = await checkImage(selected);
      if (request !== version.current || !input.isConnected) return;
      input.setCustomValidity("");
      if (error) {
        input.value = "";
        toast(error, true);
      }
    }}
  /><small className="uploadHint">{uploadHint(kind)}</small></>;
}
