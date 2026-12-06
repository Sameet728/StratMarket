import { describe, it, expect } from "vitest";
import { db } from "@/lib/db";

describe("Marketplace Catalogue & Filtering", () => {
  it("loads exactly 7 champion Pine Script strategies in public catalogue and keeps legacy PS-01..03 private", async () => {
    const all = await db.getStrategies();
    expect(all.length).toBe(7);

    const ps = all.filter((s) => s.implementationType === "PINE_SCRIPT");
    expect(ps.length).toBe(7);
    expect(all.every((s) => s.implementationType === "PINE_SCRIPT")).toBe(true);
    expect(all.find((s) => s.id === "PS-01")).toBeUndefined();
  });

  it("filters strategies by instrument, timeframe, and category", async () => {
    const gold = await db.getStrategies({ instrument: "XAUUSD" });
    expect(gold.every((s) => s.instrument === "XAUUSD")).toBe(true);

    const m15 = await db.getStrategies({ timeframe: "M15" });
    expect(m15.length).toBe(7);
    expect(m15.every((s) => s.timeframe === "M15")).toBe(true);

    const meanRev = await db.getStrategies({ category: "Mean reversion" });
    expect(meanRev.every((s) => s.category === "Mean reversion")).toBe(true);
  });

  it("searches strategies by name, ID, or asset", async () => {
    const searchById = await db.getStrategies({ query: "SM-01" });
    expect(searchById.length).toBeGreaterThan(0);
    expect(searchById[0].id).toBe("SM-01");

    const searchByName = await db.getStrategies({ query: "Quantile" });
    expect(searchByName.length).toBe(1);
    expect(searchByName[0].name).toBe("Quantile Median Channel 1:2");

    const pineByType = await db.getStrategies({ type: "Pine Script" });
    expect(pineByType.length).toBe(7);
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

  it("sorts strategies by default: SM-01 to SM-07", async () => {
    const list = await db.getStrategies();
    const ids = list.map((s) => s.id);
    expect(ids).toEqual([
      "SM-01",
      "SM-02",
      "SM-03",
      "SM-04",
      "SM-05",
      "SM-06",
      "SM-07",
    ]);
  });

  it("keeps private and draft strategies hidden from public listings", async () => {
    // Hide SM-03
    await db.updateStrategyStatus("SM-03", "PRIVATE");

    const publicList = await db.getStrategies({ includeDrafts: false });
    expect(publicList.find((s) => s.id === "SM-03")).toBeUndefined();

    // Restore status
    await db.updateStrategyStatus("SM-03", "PUBLIC");
    const restored = await db.getStrategies({ includeDrafts: false });
    expect(restored.find((s) => s.id === "SM-03")).toBeDefined();
  });

  it("resolves all 7 champion Pine Script strategies with tear sheets", async () => {
    for (let i = 1; i <= 7; i++) {
      const slug = `sm-${String(i).padStart(2, "0")}`;
      const strat = await db.getStrategyBySlug(slug);
      expect(strat).toBeDefined();
      expect(strat?.implementationType).toBe("PINE_SCRIPT");
      expect(strat?.timeframe).toBe("M15");
      expect(strat?.instrument).toBe("XAUUSD");
      expect(strat?.supportedUsageModes).toEqual(["chart", "alert", "broker"]);
    }
  });
});

