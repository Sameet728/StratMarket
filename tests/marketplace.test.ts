import { describe, it, expect } from "vitest";
import { db } from "@/lib/db";

describe("Marketplace Catalogue & Filtering", () => {
  it("loads exactly 12 NextGen Pine Script strategies in public catalogue and keeps legacy SM-01..07 and PS-01..03 private", async () => {
    const all = await db.getStrategies();
    expect(all.length).toBe(12);

    const ps = all.filter((s) => s.implementationType === "PINE_SCRIPT");
    expect(ps.length).toBe(12);
    expect(all.every((s) => s.implementationType === "PINE_SCRIPT")).toBe(true);
    expect(all.find((s) => s.id === "PS-01")).toBeUndefined();
    expect(all.find((s) => s.id === "SM-01")).toBeUndefined();
  });

  it("filters strategies by instrument, timeframe, and category", async () => {
    const gold = await db.getStrategies({ instrument: "XAUUSD" });
    expect(gold.every((s) => s.instrument === "XAUUSD")).toBe(true);

    const m15 = await db.getStrategies({ timeframe: "M15" });
    expect(m15.length).toBe(12);
    expect(m15.every((s) => s.timeframe === "M15")).toBe(true);

    const meanRev = await db.getStrategies({ category: "Mean reversion" });
    expect(meanRev.every((s) => s.category === "Mean reversion")).toBe(true);
  });

  it("searches strategies by name, ID, or asset", async () => {
    const searchById = await db.getStrategies({ query: "Q01" });
    expect(searchById.length).toBeGreaterThan(0);
    expect(searchById[0].id).toBe("Q01");

    const searchByName = await db.getStrategies({ query: "CCI(20)" });
    expect(searchByName.length).toBe(1);
    expect(searchByName[0].name).toBe("CCI(20) Hook & 4H Trend 1:1");

    const pineByType = await db.getStrategies({ type: "Pine Script" });
    expect(pineByType.length).toBe(12);
  });

  it("sorts strategies by profit factor and max drawdown", async () => {
    const sortedByPf = await db.getStrategies({ sort: "pf" });
    for (let i = 0; i < sortedByPf.length - 1; i++) {
      expect(sortedByPf[i].metrics.profitFactor).toBeGreaterThanOrEqual(
        sortedByPf[i + 1].metrics.profitFactor
      );
    }

    const sortedByDd = await db.getStrategies({ sort: "dd" });
    for (let i = 0; i < sortedByDd.length - 1; i++) {
      expect(sortedByDd[i].metrics.maxDrawdown).toBeLessThanOrEqual(
        sortedByDd[i + 1].metrics.maxDrawdown
      );
    }
  });

  it("sorts strategies by default: Q01 to Q12", async () => {
    const list = await db.getStrategies();
    const ids = list.map((s) => s.id);
    expect(ids).toEqual([
      "Q01", "Q02", "Q03", "Q04", "Q05", "Q06",
      "Q07", "Q08", "Q09", "Q10", "Q11", "Q12",
    ]);
  });

  it("keeps private and draft strategies hidden from public listings", async () => {
    await db.updateStrategyStatus("Q03", "PRIVATE");

    const publicList = await db.getStrategies({ includeDrafts: false });
    expect(publicList.find((s) => s.id === "Q03")).toBeUndefined();

    await db.updateStrategyStatus("Q03", "PUBLIC");
    const restored = await db.getStrategies({ includeDrafts: false });
    expect(restored.find((s) => s.id === "Q03")).toBeDefined();
  });

  it("resolves all 12 NextGen Pine Script strategies with tear sheets", async () => {
    for (let i = 1; i <= 12; i++) {
      const slug = `q${String(i).padStart(2, "0")}`;
      const strat = await db.getStrategyBySlug(slug);
      expect(strat).toBeDefined();
      expect(strat?.implementationType).toBe("PINE_SCRIPT");
      expect(strat?.timeframe).toBe("M15");
      expect(strat?.instrument).toBe("XAUUSD");
      expect(strat?.supportedUsageModes).toEqual(["chart", "alert", "broker"]);
    }
  });
});

