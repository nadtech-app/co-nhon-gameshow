import { test, expect, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { existsSync, mkdirSync, rmSync } from "node:fs";

/**
 * Chạy lại docs/checklist (PHẦN 1 Admin, 2 Moderator, 3 Đại lý) trên DB SQLite trống.
 * Mỗi vai 1 browser context → 1 video riêng (e2e-report/videos/*.webm).
 * Không tự động được: thông báo push trên máy thật, máy in thật, chuyển khoản thật (giả bằng webhook ngân hàng).
 */
const ADMIN = { user: "admin@gmail.com", pass: "E2e@chi-de-test-1" };
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
const plusDays = (d: string, n: number) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
// PNG 1x1 làm ảnh tờ tịch / CCCD
const PNG = { name: "tich.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") };

/** 1 mục checklist: lỗi được ghi lại nhưng không dừng các mục sau. */
async function item(title: string, fn: () => Promise<void>) {
  await test.step(title, async () => {
    try {
      await fn();
    } catch (e) {
      expect.soft(null, (e as Error).message.split("\n")[0]).toBeTruthy();
    }
  });
}

async function newRole(browser: Browser, name: string, mobile = false) {
  const dir = `e2e-report/videos/${name}-raw`;
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 };
  const ctx = await browser.newContext({ viewport, recordVideo: { dir, size: viewport }, isMobile: mobile, hasTouch: mobile });
  const page = await ctx.newPage();
  page.on("dialog", (d) => d.accept()); // ConfirmButton dùng confirm()
  return { ctx, page, name };
}

async function login(page: Page, user: string, pass: string) {
  await page.context().clearCookies(); // đang đăng nhập thì /login tự chuyển đi
  await page.goto("/login");
  await page.fill("#username", user);
  await page.fill("#password", pass);
  await page.press("#password", "Enter");
  await page.waitForURL((u) => !u.pathname.startsWith("/login") || u.search.includes("err"));
}

/** Xoá cả lưới 36 con rồi điền giá trị (nghìn đồng). */
async function fillGrid(page: Page, values: Record<number, number>) {
  for (let n = 1; n <= 36; n++) await page.fill(`input[name=a${n}]`, values[n] ? String(values[n]) : "");
}

/** Tick "Tôi đã kiểm tra và đồng ý"; bị che thì chụp màn hình làm bằng chứng rồi tick bằng JS để chạy tiếp. */
async function agree(page: Page) {
  const box = page.locator("input[name=agree]");
  try {
    await page.getByText("Tôi đã kiểm tra và đồng ý").click({ timeout: 5_000 });
    await expect(box).toBeChecked({ timeout: 2_000 });
  } catch {
    await test.info().attach("o-dong-y-bi-che.png", { body: await page.screenshot(), contentType: "image/png" });
    expect.soft(null, "Ô \"Tôi đã kiểm tra và đồng ý\" bị che, không bấm được").toBeTruthy();
    await box.evaluate((el: HTMLInputElement) => (el.checked = true));
  }
}

async function genPassword(page: Page, scope = page.locator("body")) {
  await scope.getByRole("button", { name: /Tạo (lại mật khẩu|tài khoản đăng nhập)/ }).first().click();
  const status = scope.getByRole("status").filter({ hasText: "Mật khẩu" });
  await expect(status).toBeVisible();
  return (await status.textContent())!.match(/Mật khẩu:\s*(\S+)/)![1];
}

async function setHours(page: Page, slot: "S" | "C", start: string, end: string) {
  await page.goto("/admin/cai-dat");
  const f = page.locator("form:has(input[name=start])");
  await f.locator("input[name=date]").fill(today);
  await f.locator("select[name=slot]").selectOption(slot);
  await f.locator("input[name=start]").fill(start);
  await f.locator("input[name=end]").fill(end);
  await f.getByRole("button", { name: "Lưu" }).click();
  await expect(page.getByText(`${start}`).filter({ visible: true }).first()).toBeVisible();
}

async function expectDownload(page: Page) {
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Xuất Excel" }).first().click()]);
  expect(dl.suggestedFilename()).toMatch(/\.xlsx$/);
}

test("Checklist kiểm thử: Admin, Moderator, Đại lý", async ({ browser }) => {
  // Chặn chạy nhầm lên D1 production: server test phải tạo file SQLite riêng.
  expect(existsSync(".data/e2e.sqlite"), "server test không dùng SQLite .data/e2e.sqlite → dừng").toBeTruthy();

  const A = await newRole(browser, "admin");
  const M = await newRole(browser, "moderator");
  const D = await newRole(browser, "dai-ly", true);
  const a = A.page, m = M.page, d = D.page;
  let agentPw = "", agent2Id = "", agent1Id = "", modPw = "";

  // ───────── PHẦN 1 — ADMIN (thiết lập) ─────────
  await item("Admin · Đăng nhập sai mật khẩu → báo lỗi", async () => {
    await login(a, ADMIN.user, "sai-mat-khau");
    await expect(a).toHaveURL(/\/login\?err=/);
  });
  await item("Admin · Đăng nhập đúng → vào Tổng quan", async () => {
    await login(a, ADMIN.user, ADMIN.pass);
    await expect(a).toHaveURL(/\/admin$/);
  });
  await item("Admin · Đăng xuất → về trang đăng nhập", async () => {
    await a.getByRole("button", { name: "Đăng xuất" }).click();
    await expect(a).toHaveURL(/\/login/);
    await login(a, ADMIN.user, ADMIN.pass);
  });
  await item("Admin · Cài đặt mùa gameshow, mở lại vẫn đúng ngày", async () => {
    await a.goto("/admin/cai-dat");
    await a.fill("#season_start", today);
    await a.fill("#season_end", plusDays(today, 10));
    await a.getByRole("button", { name: "Lưu mùa" }).click();
    await a.waitForLoadState();
    await a.reload();
    await expect(a.locator("#season_start")).toHaveValue(today);
    await expect(a.locator("#season_end")).toHaveValue(plusDays(today, 10));
  });
  await item("Admin · Sửa giờ mở bán 1 ngày (mở Sáng cả ngày để test)", async () => {
    await setHours(a, "S", "00:00", "23:58");
    await setHours(a, "C", "23:58", "23:59");
  });
  await item("Admin · Nhập tài khoản ngân hàng nhận tiền", async () => {
    await a.goto("/admin/cai-dat");
    const bin = await a.locator("#bank_bin option:not([value=''])").first().getAttribute("value");
    await a.selectOption("#bank_bin", bin!);
    await a.fill("#account_no", "0123456789");
    await a.fill("#account_name", "CO NHON TEST");
    await a.getByRole("button", { name: "Lưu tài khoản" }).click();
    await a.waitForLoadState();
    await a.reload();
    await expect(a.locator("#account_no")).toHaveValue("0123456789");
  });
  await item("Admin · Tạo đại lý mới → hiện trong danh sách", async () => {
    for (const [code, name] of [["000001", "Đại lý Test 1"], ["000002", "Đại lý Test 2"]]) {
      await a.goto("/admin/dai-ly");
      await a.fill("#agent_code", code);
      await a.fill("#name", name);
      await a.fill("#phone", "0900000000");
      await a.getByRole("button", { name: "Tạo đại lý" }).click();
      await a.waitForURL(/\/admin\/dai-ly\/\d+/);
      if (code === "000001") agent1Id = a.url().split("/").pop()!.split("?")[0]; else agent2Id = a.url().split("/").pop()!.split("?")[0];
    }
    await a.goto("/admin/dai-ly");
    await expect(a.getByRole("link", { name: /000001.*Đại lý Test 1/ })).toBeVisible();
    await expect(a.getByRole("link", { name: /000002.*Đại lý Test 2/ })).toBeVisible();
  });
  let firstPw = "";
  await item("Admin · Tạo tên đăng nhập + mật khẩu, xem lại ở trang chi tiết", async () => {
    await a.goto(`/admin/dai-ly/${agent1Id}`);
    firstPw = await genPassword(a);
    await a.reload();
    await expect(a.getByText(firstPw)).toBeVisible();
  });
  await item("Admin · Tạo lại mật khẩu → mật khẩu cũ hết dùng, mới dùng được", async () => {
    agentPw = await genPassword(a);
    expect(agentPw).not.toBe(firstPw);
    await login(d, "000001", firstPw);
    await expect(d).toHaveURL(/err=/);
    await login(d, "000001", agentPw);
    await expect(d).toHaveURL(/\/dai-ly/);
  });
  await item("Admin · Tạo moderator + mật khẩu", async () => {
    await a.goto("/admin/moderator");
    await a.fill("#name", "Mod Test");
    await a.fill("#username", "modtest");
    await a.getByRole("button", { name: "Tạo moderator" }).click();
    const card = a.locator("section, div").filter({ has: a.getByText("@modtest") }).filter({ has: a.locator("input[name=agent]") }).last();
    modPw = await genPassword(a, card);
  });
  await item("Admin · Giao đại lý 000001 cho moderator", async () => {
    await a.reload();
    const form = a.locator("form:has(input[name=agent])").first();
    await form.locator("details").evaluate((el: HTMLDetailsElement) => (el.open = true));
    await form.locator(`input[name=agent][value="${agent1Id}"]`).check();
    await form.getByRole("button", { name: "Lưu" }).click();
    await a.waitForLoadState();
    await a.reload();
    await expect(a.locator(`input[name=agent][value="${agent1Id}"]`).first()).toBeChecked();
  });

  // ───────── PHẦN 3 — ĐẠI LÝ (bán, nộp tịch) ─────────
  await item("Đại lý · Đăng nhập → Trang chủ báo đang mở bán", async () => {
    await d.goto("/dai-ly");
    await expect(d.getByText(/Đang mở bán đợt/)).toBeVisible();
  });
  await item("Đại lý · Hồ sơ: Zalo, SĐT, email, ngân hàng, STK; bỏ trống CCCD vẫn lưu", async () => {
    await d.goto("/dai-ly/ho-so");
    for (const [id, v] of [["zalo", "0911111111"], ["email", "dl1@test.vn"], ["account_no", "9999888877"]]) if (await d.locator(`#${id}`).count()) await d.fill(`#${id}`, v);
    const bin = await d.locator("#bank_bin option:not([value=''])").first().getAttribute("value");
    await d.selectOption("#bank_bin", bin!);
    await d.getByRole("button", { name: "Lưu thông tin" }).click();
    await d.waitForLoadState();
    await d.reload();
    await expect(d.locator("#account_no")).toHaveValue("9999888877");
  });
  await item("Đại lý · Không nhập tiền con nào → nút Bán mờ", async () => {
    await d.goto("/dai-ly/ghi-cuoc");
    await expect(d.getByRole("button", { name: "Bán" })).toBeDisabled();
  });
  await item("Đại lý · Bán ≥100.000đ → hoá đơn \"Lượt 1\" + 1 mã loto 5 số", async () => {
    await d.fill("#player_name", "Khách 1");
    await d.fill("#player_phone", "0901234567");
    await d.fill("input[name=a1]", "50");
    await d.fill("input[name=a5]", "60");
    await d.getByRole("button", { name: "Bán" }).click();
    const bill = d.getByRole("dialog");
    await expect(bill.getByText("Lượt 1")).toBeVisible();
    await expect(bill.getByText("Mã dự thưởng (1)")).toBeVisible();
    await expect(bill.locator("ol li .font-mono").first()).toHaveText(/^\d{1,2}(-\d{1,2}){4}$/);
  });
  await item("Đại lý · Bấm In trên hoá đơn → gọi in", async () => {
    await d.evaluate(() => ((window as unknown as { printed: number }).printed = 0, (window.print = () => ((window as unknown as { printed: number }).printed = 1))));
    await d.getByRole("dialog").getByRole("button", { name: "In" }).click();
    expect(await d.evaluate(() => (window as unknown as { printed: number }).printed)).toBe(1);
    await d.getByRole("dialog").getByRole("link", { name: "Đóng" }).click();
  });
  await item("Đại lý · Bán dưới 100.000đ → không có mã loto", async () => {
    await d.fill("input[name=a2]", "20");
    await d.getByRole("button", { name: "Bán" }).click();
    await expect(d.getByRole("dialog").getByText("Lượt 2")).toBeVisible();
    await expect(d.getByRole("dialog").getByText(/chưa có mã dự thưởng/)).toBeVisible();
    await d.getByRole("dialog").getByRole("link", { name: "Đóng" }).click();
  });
  await item("Đại lý · Xoá 1 lần bán → lần bán và mã loto bị huỷ", async () => {
    await d.fill("input[name=a3]", "100");
    await d.getByRole("button", { name: "Bán" }).click();
    await d.getByRole("dialog").getByRole("link", { name: "Đóng" }).click();
    await d.getByRole("button", { name: "Xoá" }).first().click();
    await expect(d.locator("li.line-through").first()).toBeVisible();
    await expect(d.locator("#ma-loto").locator("..").getByText("Đã huỷ").filter({ visible: true }).first()).toBeVisible();
  });
  await item("Đại lý · Sửa tên / SĐT trên mã loto", async () => {
    const f = d.locator("form:has(input[name=player_name][aria-label='Tên người nhận'])").first();
    await f.locator("input[name=player_name]").fill("Khách Loto");
    await f.locator("input[name=player_phone]").fill("0988777666");
    await f.getByRole("button", { name: "Lưu người nhận" }).click();
    await d.waitForLoadState();
    await expect(d.locator("input[value='Khách Loto']")).toBeVisible();
  });
  await item("Đại lý · Mở Nộp tịch → bảng 36 con điền sẵn tiền đã bán", async () => {
    await d.goto("/dai-ly/nop-tich");
    await expect(d.locator("input[name=a1]")).toHaveValue("50");
    await expect(d.locator("input[name=a5]")).toHaveValue("60");
  });
  await item("Đại lý · Dưới 21 con → báo trước không được hoa hồng", async () => {
    await expect(d.getByRole("status").filter({ hasText: "mới được hoa hồng" })).toBeVisible();
  });
  await item("Đại lý · Nộp mà không có ảnh → không cho nộp", async () => {
    await agree(d);
    await d.getByRole("button", { name: /Nộp tịch/ }).click();
    await expect(d).toHaveURL(/nop-tich/);
    expect(await d.locator("input[name=photo]").evaluate((el: HTMLInputElement) => el.validity.valid)).toBe(false);
  });
  let tich1 = { url: "", amount: 0, txn: "" };
  await item("Đại lý · Có ảnh, bấm nộp → QR đúng số tiền, nội dung CONHON + mã ĐL + mã 6 số", async () => {
    await d.locator("input[name=photo]").setInputFiles(PNG);
    await expect(d.getByAltText("Ảnh đã chọn")).toBeVisible();
    await d.getByRole("button", { name: /Nộp tịch/ }).click();
    await d.waitForURL(/\/dai-ly\/tich\/\d+/);
    const alt = (await d.locator("img[alt^='QR chuyển']").getAttribute("alt"))!;
    const mt = alt.match(/QR chuyển (.+) nội dung (CONHON 000001 (\d{6}))$/)!;
    expect(mt, alt).toBeTruthy();
    tich1 = { url: d.url(), amount: Number(mt[1].replace(/\D/g, "")), txn: mt[3] };
    expect(tich1.amount).toBe(130000);
  });
  await item("Đại lý · Chuyển tiền xong → tịch tự đổi sang Đã xác nhận", async () => {
    const r = await d.request.post("/api/webhooks/bank", {
      headers: { "x-webhook-secret": "e2e-webhook" },
      data: { ref: `E2E-${Date.now()}`, direction: "in", amount: tich1.amount, content: `CONHON 000001 ${tich1.txn}` },
    });
    expect(r.ok()).toBeTruthy();
    await expect(d.getByText("đã nhận đủ tiền")).toBeVisible({ timeout: 20_000 }); // AutoRefresh 8s
  });
  await item("Đại lý · Thử sửa tịch đã nộp → không có ô sửa", async () => {
    await expect(d.locator("input[name^=a]")).toHaveCount(0);
  });
  await item("Đại lý · Nộp tịch lần 2, 3 trong cùng đợt → nộp được", async () => {
    for (const v of [{ 7: 30 }, { 8: 40 }] as Record<number, number>[]) {
      await d.goto("/dai-ly/nop-tich");
      await fillGrid(d, v);
      await d.locator("input[name=photo]").setInputFiles(PNG);
      await expect(d.getByAltText("Ảnh đã chọn")).toBeVisible();
      await agree(d);
      await d.getByRole("button", { name: /Nộp tịch/ }).click();
      await d.waitForURL(/\/dai-ly\/tich\/\d+/);
    }
  });

  // ───────── PHẦN 1 — ADMIN (tịch, phiên, khoá) ─────────
  await item("Admin · Tịch: hiện mọi đại lý, chưa nộp ghi \"Chưa nộp tịch\"", async () => {
    await a.goto(`/admin/tich?date=${today}&slot=S`);
    await expect(a.getByText("000001").filter({ visible: true }).first()).toBeVisible();
    await expect(a.getByText("000002").filter({ visible: true }).first()).toBeVisible();
    await expect(a.getByText("Chưa nộp tịch").filter({ visible: true }).last()).toBeVisible();
  });
  await item("Admin · Bấm xem ảnh tờ tịch → mở được ảnh", async () => {
    const href = await a.locator("a[href^='/api/files/']").first().getAttribute("href");
    const r = await a.request.get(href!);
    expect(r.status()).toBe(200);
  });
  await item("Admin · Tịch chuyển đúng tiền + mã → tự Đã xác nhận", async () => {
    await expect(a.getByText(tich1.txn).locator("xpath=ancestor::li[1]").getByText("Đã xác nhận").filter({ visible: true }).first()).toBeVisible();
  });
  await item("Admin · Xác nhận tịch bằng tay → Đã xác nhận", async () => {
    const before = await a.getByRole("button", { name: /Xác nhận tịch/ }).count();
    await a.getByRole("button", { name: /Xác nhận tịch/ }).first().click();
    await expect(a.getByRole("button", { name: /Xác nhận tịch/ })).toHaveCount(before - 1);
  });
  await item("Admin · Xuất Excel → tải file .xlsx", () => expectDownload(a));
  await item("Admin · Tổng quan: số liệu ngày/đợt", async () => {
    await a.goto("/admin");
    await expect(a.getByText(/Ngày 1/).filter({ visible: true }).first()).toBeVisible();
  });
  await item("Admin · Đóng phiên → đại lý không Mua / nộp tịch được", async () => {
    await a.getByRole("button", { name: "Đóng phiên" }).click();
    await expect(a.getByRole("button", { name: "Mở lại phiên" })).toBeVisible();
    await d.goto("/dai-ly/ghi-cuoc");
    await expect(d.getByRole("button", { name: "Bán" })).toHaveCount(0);
    await d.goto("/dai-ly/nop-tich");
    await expect(d.getByRole("button", { name: /Nộp tịch/ })).toHaveCount(0);
  });
  await item("Admin · Mở lại phiên → đại lý thao tác lại được", async () => {
    await a.getByRole("button", { name: "Mở lại phiên" }).click();
    await expect(a.getByRole("button", { name: "Đóng phiên" })).toBeVisible();
    await d.goto("/dai-ly/ghi-cuoc");
    await expect(d.getByRole("button", { name: "Bán" })).toBeVisible();
  });
  await item("Admin · Tạm khoá đại lý → vẫn xem, không Mua/nộp tịch", async () => {
    await a.goto(`/admin/dai-ly/${agent1Id}`);
    await a.locator("input[name=paused]").check();
    await a.getByRole("button", { name: "Lưu" }).first().click();
    await a.waitForLoadState();
    await d.goto("/dai-ly/ghi-cuoc");
    await expect(d.getByRole("button", { name: "Bán" })).toHaveCount(0);
    await d.goto("/dai-ly/lich-su");
    await expect(d).toHaveURL(/lich-su/);
  });
  await item("Admin · Mở khoá → đại lý thao tác bình thường", async () => {
    await a.goto(`/admin/dai-ly/${agent1Id}`);
    await a.locator("input[name=paused]").uncheck();
    await a.getByRole("button", { name: "Lưu" }).first().click();
    await a.waitForLoadState();
    await d.goto("/dai-ly/ghi-cuoc");
    await expect(d.getByRole("button", { name: "Bán" })).toBeVisible();
  });
  await item("Admin · Thử công bố khi đợt chưa hết giờ → không cho", async () => {
    await a.goto(`/admin/ket-qua?date=${today}`);
    await expect(a.getByText("Đợt chưa đóng").filter({ visible: true }).first()).toBeVisible();
  });

  // ───────── PHẦN 2 — MODERATOR ─────────
  await item("Moderator · Đăng nhập → vào trang quản lý", async () => {
    await login(m, "modtest", modPw);
    await expect(m).toHaveURL(/\/admin/);
  });
  await item("Moderator · Menu không có mục chỉ admin", async () => {
    const nav = m.locator("aside nav");
    for (const t of ["Tổng quan", "Kết quả", "Loto", "Moderator", "Câu thai", "Cài đặt"]) await expect(nav.getByRole("link", { name: t, exact: true })).toHaveCount(0);
  });
  await item("Moderator · Danh sách Đại lý chỉ có đại lý được giao", async () => {
    await m.goto("/admin/dai-ly");
    await expect(m.getByText("000001").filter({ visible: true }).first()).toBeVisible();
    await expect(m.getByText("000002")).toHaveCount(0);
  });
  await item("Moderator · Tịch, Chi trả, Báo cáo, Hoa hồng, Nhật ký chỉ có ĐL được giao", async () => {
    for (const p of [`/admin/tich?date=${today}&slot=S`, "/admin/chi-tra", "/admin/bao-cao", "/admin/hoa-hong", "/admin/nhat-ky"]) {
      await m.goto(p);
      await expect.soft(m.getByText("Đại lý Test 2"), p).toHaveCount(0);
    }
  });
  await item("Moderator · Dán link đại lý không được giao → không xem được", async () => {
    await m.goto(`/admin/dai-ly/${agent2Id}`);
    await expect(m.locator("input#agent_code")).toHaveCount(0); // notFound (dev stream trả 200 nên không xét status)
    await expect(m.getByText("Đại lý Test 2")).toHaveCount(0);
  });
  await item("Moderator · Xác nhận tịch bằng tay cho ĐL của mình", async () => {
    await m.goto(`/admin/tich?date=${today}&slot=S`);
    await m.getByRole("button", { name: /Xác nhận tịch/ }).first().click();
    await expect(m.getByRole("button", { name: /Xác nhận tịch/ })).toHaveCount(0);
  });
  await item("Moderator · Sửa thông tin đại lý của mình", async () => {
    await m.goto(`/admin/dai-ly/${agent1Id}`);
    await m.fill("#address", "12 Cổ Nhơn");
    await m.getByRole("button", { name: "Lưu" }).first().click();
    await m.waitForLoadState();
    await m.reload();
    await expect(m.locator("#address")).toHaveValue("12 Cổ Nhơn");
  });
  await item("Moderator · Tạo lại mật khẩu đại lý → ĐL đăng nhập bằng mật khẩu mới", async () => {
    agentPw = await genPassword(m);
    await login(d, "000001", agentPw);
    await expect(d).toHaveURL(/\/dai-ly/);
  });
  await item("Moderator · Tạm khoá / mở khoá đại lý của mình", async () => {
    await m.locator("input[name=paused]").check();
    await m.getByRole("button", { name: "Lưu" }).first().click();
    await m.waitForLoadState();
    await d.goto("/dai-ly/nop-tich");
    await expect(d.getByRole("button", { name: /Nộp tịch/ })).toHaveCount(0);
    await m.locator("input[name=paused]").uncheck();
    await m.getByRole("button", { name: "Lưu" }).first().click();
    await m.waitForLoadState();
    await d.goto("/dai-ly/nop-tich");
    await expect(d.getByRole("button", { name: /Nộp tịch/ })).toBeVisible();
  });
  await item("Moderator · Không công bố KQ, xổ loto, đóng phiên, tạo ĐL, sửa cài đặt", async () => {
    await m.goto("/admin/dai-ly");
    await expect(m.getByRole("button", { name: "Tạo đại lý" })).toHaveCount(0);
    for (const p of ["/admin", "/admin/ket-qua", "/admin/loto", "/admin/cai-dat", "/admin/moderator"]) {
      await m.goto(p);
      await expect.soft(m, p).not.toHaveURL(new RegExp(`${p}$`));
    }
  });
  await item("Moderator · Xuất Excel → chỉ dữ liệu ĐL của mình", async () => {
    await m.goto("/admin/dai-ly");
    await expectDownload(m);
  });

  // ───────── PHẦN 1 — ADMIN (kết quả, chi trả, loto, câu thai) ─────────
  await item("Admin · Hết giờ bán (đổi giờ) → đại lý không Mua/nộp, báo lý do", async () => {
    await setHours(a, "S", "00:00", "00:01");
    await setHours(a, "C", "00:01", "00:02");
    await d.goto("/dai-ly/ghi-cuoc");
    await expect(d.getByText("Chưa tới giờ bán").filter({ visible: true }).first()).toBeVisible();
    await expect(d.getByRole("button", { name: "Bán" })).toHaveCount(0);
  });
  await item("Admin · Sau khi đợt đóng, chọn con trúng → công bố được", async () => {
    await a.goto(`/admin/ket-qua?date=${today}`);
    const f = a.locator("form:has(input[name=session_key][value$='_S']):has(input[name=animal])");
    await f.locator("label:has(input[name=animal][value='1'])").click();
    await f.getByRole("button", { name: "Công bố con trúng" }).click();
    await expect(a.getByRole("button", { name: "Đã công bố" }).first()).toBeVisible();
  });
  await item("Admin · Chi trả: hiện mọi ĐL, tiền thưởng = tiền đặt × 28", async () => {
    await a.goto(`/admin/chi-tra?date=${today}&slot=S`);
    await expect(a.getByText("000001").filter({ visible: true }).first()).toBeVisible();
    await expect(a.getByText("000002").filter({ visible: true }).first()).toBeVisible();
    await expect(a.getByText(/1\.400\.000/).filter({ visible: true }).first()).toBeVisible(); // con 1 đặt 50.000 × 28
  });
  await item("Admin · QR khoản chưa chi đúng tài khoản ĐL + số tiền", async () => {
    await expect(a.locator("img[src*='9999888877'][src*='1400000']").first()).toBeVisible();
  });
  await item("Moderator · Đánh dấu \"Đã chi\" cho khoản thưởng", async () => {
    await m.goto(`/admin/chi-tra?date=${today}&slot=S`);
    await m.getByRole("button", { name: "Đã chi" }).first().click();
    await expect(m.getByText("Đã chi").filter({ visible: true }).first()).toBeVisible();
    await expect(m.getByRole("button", { name: "Đã chi" })).toHaveCount(0);
  });
  await item("Admin · Xổ loto → chọn mã dự thưởng", async () => {
    await a.goto(`/admin/loto?date=${today}`);
    await a.getByRole("button", { name: /Xổ loto/ }).click();
    await expect(a.getByRole("button", { name: "Đã xổ" })).toBeVisible();
    await expect(a.locator("input[name=prize]").first()).toBeVisible();
  });
  await item("Admin · Gán giải cho mã trúng → lưu được", async () => {
    await a.locator("input[name=prize]").first().fill("Giải nhất");
    await a.getByRole("button", { name: "Lưu giải" }).first().click();
    await a.waitForLoadState();
    await expect(a.locator("input[name=prize]").first()).toHaveValue("Giải nhất");
  });
  await item("Đại lý · Sau khi xổ, thử sửa tên trên mã → không sửa được", async () => {
    await d.goto("/dai-ly/ghi-cuoc");
    await expect(d.getByRole("button", { name: "Lưu người nhận" })).toHaveCount(0);
    await expect(d.getByText("Giải nhất").filter({ visible: true }).first()).toBeVisible();
  });
  await item("Admin · Sửa nội dung câu thai + gán cho đợt", async () => {
    await a.goto("/admin/cau-thai");
    await a.getByLabel("Câu 1", { exact: true }).fill("Câu thai thử nghiệm tự động");
    await a.getByRole("button", { name: "Lưu câu 1", exact: true }).click();
    await a.waitForLoadState();
    await expect(a.getByLabel("Câu 1", { exact: true })).toHaveValue("Câu thai thử nghiệm tự động");
    await a.goto(`/admin/ket-qua?date=${today}`);
    const sel = a.locator("select[name=cau_id]").first();
    await sel.selectOption("1");
    await sel.locator("xpath=..").getByRole("button", { name: "Lưu câu thai" }).click();
    await a.waitForLoadState();
    await expect(a.locator("select[name=cau_id]").first()).toHaveValue("1");
  });
  await item("Admin · Báo cáo: doanh thu, trả thưởng, hoa hồng, lợi nhuận", async () => {
    await a.goto("/admin/bao-cao");
    for (const t of ["Doanh thu", "Lợi nhuận"]) await expect.soft(a.getByText(new RegExp(t, "i")).filter({ visible: true }).first()).toBeVisible();
  });
  await item("Admin · Hoa hồng: bấm tên ĐL → chi tiết", async () => {
    await a.goto("/admin/hoa-hong");
    await a.locator("a[href^='/admin/hoa-hong/']").first().click();
    await expect(a).toHaveURL(/\/admin\/hoa-hong\/\d+/);
  });
  await item("Admin · Nhật ký mở được", async () => {
    await a.goto("/admin/nhat-ky");
    await expect(a).toHaveURL(/nhat-ky/);
  });

  // ───────── PHẦN 3 — ĐẠI LÝ (ngoài giờ, lịch sử, kết quả) ─────────
  await item("Đại lý · Ngoài giờ: vẫn xem Lịch sử, kết quả, tiền nhận", async () => {
    await d.goto("/dai-ly/lich-su");
    await expect(d.getByText(tich1.txn).filter({ visible: true }).first()).toBeVisible();
  });
  await item("Đại lý · Thấy con trúng + tiền thưởng (× 28)", async () => {
    await d.goto("/dai-ly/lich-su");
    await expect(d.getByText(/1\.400\.000/).filter({ visible: true }).first()).toBeVisible();
  });
  await item("Đại lý · Xem câu thai", async () => {
    await d.goto("/dai-ly");
    await expect(d.getByText("Câu thai thử nghiệm tự động").filter({ visible: true }).first()).toBeVisible();
  });
  await item("Đại lý · Xuất Excel → file của mình", () => expectDownload(d));
  await item("Admin/Moderator/Đại lý · Thông báo push", async () => {
    test.info().annotations.push({ type: "manual", description: "Push FCM cần thiết bị thật + Firebase; server test tắt Firebase → kiểm tay." });
  });

  // ───────── lưu 3 video ─────────
  mkdirSync("e2e-report/videos", { recursive: true });
  for (const r of [A, M, D] as { ctx: BrowserContext; page: Page; name: string }[]) {
    await r.ctx.close();
    await r.page.video()?.saveAs(`e2e-report/videos/${r.name}.webm`);
    rmSync(`e2e-report/videos/${r.name}-raw`, { recursive: true, force: true });
  }
});
