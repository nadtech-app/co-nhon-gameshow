"use client";

import { useRef, useState } from "react";
import { btnGhost } from "./ui";

// img.vietqr.io trả SVG (có CORS) → vẽ ra canvas thành PNG để lưu được vào thư viện ảnh cho app ngân hàng quét.
async function toPng(src: string) {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = src;
  await img.decode();
  const c = document.createElement("canvas");
  c.width = img.naturalWidth || 540;
  c.height = img.naturalHeight || 640;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return new Promise<Blob>((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail(new Error("toBlob"))), "image/png"));
}

export function QrDownloadButton({ src, fileName }: { src: string; fileName: string }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  async function download() {
    setBusy(true);
    try {
      const file = new File([await toPng(src)], fileName, { type: "image/png" });
      // iOS Safari không lưu được file tải về vào Ảnh → dùng menu chia sẻ ("Lưu hình ảnh").
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] }).catch(() => {});
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(file);
        a.download = fileName;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      }
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  if (failed)
    return (
      <>
        <button
          ref={ref}
          type="button"
          // Web không tự chụp màn hình được → đưa mã QR vào giữa màn hình để đại lý tự chụp.
          onClick={() => ref.current?.previousElementSibling?.scrollIntoView({ behavior: "smooth", block: "center" })}
          className={`${btnGhost} mt-3 w-full`}
        >
          <i className="fa-solid fa-camera" aria-hidden="true" /> Chụp màn hình mã QR
        </button>
        <p className="mt-2 text-center text-xs text-slate-500">
          iPhone: nút nguồn + tăng âm lượng · Android: nút nguồn + giảm âm lượng. Sau đó mở app ngân hàng, quét ảnh vừa chụp.
        </p>
      </>
    );
  return (
    <button type="button" onClick={download} disabled={busy} className={`${btnGhost} mt-3 w-full`}>
      <i className={`fa-solid ${busy ? "fa-spinner fa-spin" : "fa-download"}`} aria-hidden="true" /> Tải mã QR về máy
    </button>
  );
}
