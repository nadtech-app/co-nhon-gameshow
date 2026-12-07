// Báo cáo doanh thu/lợi nhuận (ADR 0005). Hàm thuần: nhận tịch đã xác nhận + kết quả, trả số liệu.
import { commissionLines, hoiXuanFee, multiplier, parseLines, sumLines, type Lines } from "./settlement";

export type ReportTich = { agent_id: number; session_key: string; lines: string };
export type Figures = { revenue: number; winnings: number; commission: number; hoiXuan: number; profit: number };

const empty = (): Figures => ({ revenue: 0, winnings: 0, commission: 0, hoiXuan: 0, profit: 0 });

function add(f: Figures, animal: number, amount: number, commission: number, winning: number | undefined) {
  f.revenue += amount;
  f.commission += commission;
  f.hoiXuan += hoiXuanFee(amount);
  if (winning === animal) f.winnings += amount * multiplier(animal);
  f.profit = f.revenue - (f.winnings + f.commission + f.hoiXuan);
}

/**
 * Hoa hồng tính trên toàn bộ tịch của đại lý trong đợt (điều kiện ≥ 20 con dùng mọi con),
 * sau đó mới lọc theo con nếu có.
 */
export function buildReport(tiches: ReportTich[], draws: Map<string, number>, animalFilter: number | null) {
  const groups = new Map<string, { agentId: number; session: string; list: Lines[] }>();
  for (const t of tiches) {
    const k = `${t.agent_id}|${t.session_key}`;
    const g = groups.get(k) ?? { agentId: t.agent_id, session: t.session_key, list: [] };
    g.list.push(parseLines(t.lines));
    groups.set(k, g);
  }

  const byAgent = new Map<number, Figures>();
  const byAnimal = new Map<number, Figures>();
  const total = empty();
  for (const g of groups.values()) {
    const lines = sumLines(g.list);
    const comm = commissionLines(lines);
    const winning = draws.get(g.session);
    for (const [k, amount] of Object.entries(lines)) {
      const animal = Number(k);
      if (animalFilter && animal !== animalFilter) continue;
      const c = comm[animal] ?? 0;
      for (const f of [
        byAgent.get(g.agentId) ?? byAgent.set(g.agentId, empty()).get(g.agentId)!,
        byAnimal.get(animal) ?? byAnimal.set(animal, empty()).get(animal)!,
        total,
      ]) {
        add(f, animal, amount, c, winning);
      }
    }
  }
  return { byAgent, byAnimal, total };
}
