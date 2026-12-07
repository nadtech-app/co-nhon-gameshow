"use client";

import { useEffect, useRef, useState } from "react";
import { LoadingOverlay } from "./loading-overlay";

/** Nén ảnh xuống ≤ 1600px JPEG trước khi gửi (ảnh điện thoại thường 5–10MB, Vercel giới hạn 4.5MB). */
async function compress(file: File): Promise<File> {
  if (!file.type.startsWith("image/") && file.type) return file;
  // <img> thay createImageBitmap: Safari iOS cũ không có/lỗi với File → trước đây ảnh không hiện, phải chọn lại.
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.8));
    return blob ? new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function ImageInput({ name, required, label }: { name: string; required?: boolean; label: string }) {
  const [preview, setPreview] = useState<string>();
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const kept = useRef<File>(undefined);

  /** Gắn lại ảnh đã chọn vào input (input.files bị xoá khi huỷ chọn lại, hoặc khi React reset form sau lần nộp lỗi). */
  function restore() {
    if (!kept.current || !input.current) return;
    const dt = new DataTransfer();
    dt.items.add(kept.current);
    input.current.files = dt.files;
  }

  useEffect(() => {
    const form = input.current?.form;
    // sự kiện reset chạy trước khi form xoá giá trị → gắn lại ở tick sau
    const onReset = () => setTimeout(restore);
    form?.addEventListener("reset", onReset);
    return () => form?.removeEventListener("reset", onReset);
  }, []);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.currentTarget.files?.[0];
    e.currentTarget.setCustomValidity("");
    if (!f) return restore(); // huỷ hộp chọn ảnh: giữ ảnh cũ
    setBusy(true);
    try {
      kept.current = await compress(f);
      restore();
      setPreview((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(kept.current!);
      });
    } finally {
      setBusy(false);
    }
  }

  // overlay nằm ngoài <label>: bấm vào overlay không mở lại hộp chọn ảnh
  return (
    <>
      {busy && <LoadingOverlay />}
      <label className="block cursor-pointer rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-3 text-center text-sm text-slate-600">
      <input ref={input} type="file" name={name} accept="image/*" capture="environment" required={required} onChange={onChange}
        // thay câu mặc định khó hiểu của trình duyệt ("Please select a file")
        onInvalid={(e) => e.currentTarget.setCustomValidity("Bạn chưa chụp ảnh. Bấm vào khung có hình máy ảnh để chụp rồi nộp lại.")} className="sr-only" />
      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="Ảnh đã chọn" className="mx-auto max-h-56 rounded-lg" />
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
