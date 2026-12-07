// Giờ Việt Nam = UTC+7, không có giờ mùa hè, nên cộng cố định 7 giờ là đúng.
export type Slot = "S" | "C";
export type Override = { date: string; slot: Slot; start: string; end: string };
export type SessionInfo = { key: string; date: string; slot: Slot; start: string; end: string };

export const DEFAULT_SLOTS: Record<Slot, { start: string; end: string }> = {
  S: { start: "08:30", end: "13:30" },
  C: { start: "15:00", end: "20:00" },
};
export const SLOT_LABEL: Record<Slot, string> = { S: "Sáng", C: "Chiều" };

const VN_OFFSET_MS = 7 * 3600 * 1000;

export function vnParts(now: Date) {
  const d = new Date(now.getTime() + VN_OFFSET_MS);
  return { date: d.toISOString().slice(0, 10), minutes: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

export const vnToday = (now = new Date()) => vnParts(now).date;

export const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export const sessionKey = (date: string, slot: Slot) => `${date}_${slot}`;

export function parseSessionKey(key: string): { date: string; slot: Slot } | null {
  const m = /^(\d{4}-\d{2}-\d{2})_([SC])$/.exec(key);
  return m ? { date: m[1], slot: m[2] as Slot } : null;
}

export function sessionsFor(date: string, overrides: Override[]): SessionInfo[] {
  return (["S", "C"] as Slot[]).map((slot) => {
    const o = overrides.find((x) => x.date === date && x.slot === slot);
    return { key: sessionKey(date, slot), date, slot, start: o?.start ?? DEFAULT_SLOTS[slot].start, end: o?.end ?? DEFAULT_SLOTS[slot].end };
  });
}

export function sessionInfo(key: string, overrides: Override[]): SessionInfo | null {
  const p = parseSessionKey(key);
  return p ? (sessionsFor(p.date, overrides).find((s) => s.slot === p.slot) ?? null) : null;
}

/** Đợt đang mở nhận cược, hoặc null. Mở từ start (gồm) tới end (không gồm). Giờ 2 đợt chồng nhau thì đợt chiều thắng (chiều đã bắt đầu = sáng hết). */
export function openSession(now: Date, overrides: Override[]): SessionInfo | null {
  const { date, minutes } = vnParts(now);
  return sessionsFor(date, overrides).reverse().find((s) => minutes >= toMinutes(s.start) && minutes < toMinutes(s.end)) ?? null;
}

/** `closedKey`: đợt admin đã bấm đóng (settings.sessions_closed) → đợt đó coi như kết thúc ngay (được công bố, chi trả). */
export function isSessionClosed(key: string, now: Date, overrides: Override[], closedKey?: string | null): boolean {
  const adminClosed = closedKey === key;
  const s = sessionInfo(key, overrides);
  if (!s) return false;
  const { date, minutes } = vnParts(now);
  return date > s.date || (date === s.date && minutes >= toMinutes(adminClosed ? s.start : s.end));
}

export function prevSessionKey(key: string): string {
  const p = parseSessionKey(key);
  if (!p) throw new Error(`session_key sai: ${key}`);
  return p.slot === "C" ? sessionKey(p.date, "S") : sessionKey(addDays(p.date, -1), "C");
}

/** Câu thai của đợt chỉ hiện cho đại lý khi đợt liền trước đã công bố kết quả;
 *  đợt đầu mùa (đợt trước nằm ngoài mùa, không bao giờ xổ) thì hiện luôn. */
export const isCauThaiVisible = (key: string, drawnKeys: Set<string>, seasonStart?: string) => {
  const prev = prevSessionKey(key);
  return drawnKeys.has(prev) || (!!seasonStart && prev.slice(0, 10) < seasonStart && key.slice(0, 10) >= seasonStart);
};

export function sessionLabel(key: string): string {
  const p = parseSessionKey(key);
  if (!p) return key;
  const [y, m, d] = p.date.split("-");
  return `${SLOT_LABEL[p.slot]} ${d}/${m}/${y}`;
}

export const formatDate = (date: string) => date.split("-").reverse().join("/");

/** Tên file Excel tịch mới: `08-12-2026 A001 - Sáng - 0042.xlsx` (id tịch, đủ 4 số; trên 9999 thì dài hơn, vẫn duy nhất). */
export function tichFileName(date: string, slot: Slot, agentCode: string | null | undefined, id: number): string {
  const [y, m, d] = date.split("-");
  return `${d}-${m}-${y} ${agentCode ?? ""} - ${SLOT_LABEL[slot]} - ${String(id).padStart(4, "0")}.xlsx`;
}
