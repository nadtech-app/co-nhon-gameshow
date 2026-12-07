"use client";

import { useState } from "react";
import { LoadingOverlay } from "./loading-overlay";

/** Nén ảnh xuống ≤ 1600px JPEG trước khi gửi (ảnh điện thoại thường 5–10MB, Vercel giới hạn 4.5MB). */
async function compress(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((r) =>
    canvas.toBlob(r, "image/jpeg", 0.8),
  );
  return blob
    ? new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", {
        type: "image/jpeg",
      })
    : file;
}

export function ImageInput({
  name,
  required,
  label,
}: {
  name: string;
  required?: boolean;
  label: string;
}) {
  const [preview, setPreview] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const el = e.currentTarget;
    const f = el.files?.[0];
    if (!f) return setPreview(undefined);
    setBusy(true);
    try {
      const small = await compress(f);
      const dt = new DataTransfer();
      dt.items.add(small);
      el.files = dt.files;
      setPreview(URL.createObjectURL(small));
    } finally {
      setBusy(false);
    }
  }

  // overlay nằm ngoài <label>: bấm vào overlay không mở lại hộp chọn ảnh
  return (
    <>
      {busy && <LoadingOverlay />}
      <label className="block cursor-pointer rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-3 text-center text-sm text-slate-600">
        <input
          type="file"
          name={name}
          accept="image/*"
          capture="environment"
          required={required}
          onChange={onChange}
          className="sr-only"
        />
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={preview}
            alt="Ảnh đã chọn"
            className="mx-auto max-h-56 rounded-lg"
          />
        ) : (
          <span className="flex flex-col items-center gap-1 py-4">
            <i className="fa-solid fa-camera text-2xl" aria-hidden="true" />
            {label}
          </span>
        )}
      </label>
    </>
  );
}
