import { writeFileSync, mkdirSync } from "node:fs";
import type { Reporter, TestCase, TestResult, TestStep } from "@playwright/test/reporter";

/** Xuất e2e-report/checklist.html: mỗi test.step (tên "PHẦN · mục") = 1 dòng Đạt/Lỗi như checklist giấy. */
export default class ChecklistReporter implements Reporter {
  rows: { title: string; ok: boolean; err: string; ms: number }[] = [];

  onStepEnd(_t: TestCase, _r: TestResult, step: TestStep) {
    if (step.category !== "test.step" || step.parent?.category === "test.step") return;
    // expect.soft lỗi nằm ở step con, không làm step cha lỗi → gom lại
    const errs: string[] = [];
    const walk = (s: TestStep) => (s.error && errs.push(s.error.message ?? ""), s.steps.forEach(walk));
    walk(step);
    this.rows.push({ title: step.title, ok: !errs.length, err: errs.join("\n"), ms: step.duration });
  }

  onEnd() {
    const esc = (s: string) => s.replace(/\x1b\[[0-9;]*m/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;");
    const pass = this.rows.filter((r) => r.ok).length;
    const trs = this.rows
      .map((r, i) => `<tr class="${r.ok ? "ok" : "bad"}"><td>${i + 1}</td><td>${esc(r.title)}</td><td>${r.ok ? "Đạt" : "Lỗi"}</td><td><pre>${esc(r.err).slice(0, 1500)}</pre></td><td>${(r.ms / 1000).toFixed(1)}s</td></tr>`)
      .join("");
    mkdirSync("e2e-report", { recursive: true });
    writeFileSync(
      "e2e-report/checklist.html",
      `<!DOCTYPE html><html lang="vi"><meta charset="utf-8"><title>Báo cáo kiểm thử tự động</title>
<style>body{font-family:-apple-system,Arial;margin:20px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #94a3b8;padding:4px 6px;vertical-align:top;font-size:13px}
.ok td:nth-child(3){color:#15803d;font-weight:700}.bad{background:#fef2f2}.bad td:nth-child(3){color:#b91c1c;font-weight:700}pre{margin:0;white-space:pre-wrap;font-size:11px}</style>
<h1>Báo cáo kiểm thử tự động — Cổ Nhơn Gameshow</h1>
<p>${new Date().toLocaleString("vi-VN")} · Đạt <b>${pass}</b>/${this.rows.length}. Video: <code>e2e-report/videos/admin.webm, moderator.webm, dai-ly.webm</code></p>
<table><tr><th>#</th><th>Mục checklist</th><th>KQ</th><th>Lỗi</th><th>Thời gian</th></tr>${trs}</table>`,
    );
    console.log(`\nChecklist: ${pass}/${this.rows.length} đạt → e2e-report/checklist.html`);
  }
}
