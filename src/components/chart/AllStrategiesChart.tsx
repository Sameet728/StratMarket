"use client";

import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { StratMarketLogo } from "@/components/StratMarketLogo";
import { MarketCandle } from "@/lib/market-data";
import { RRGroupMode, getStrategyRR } from "@/lib/chart-groups";
import "./all-strategies.css";

export type { RRGroupMode };

const FALLBACK_STRATEGIES: Array<{ id: string; name: string; rrRatio: "1:1" | "1:2" }> = [
  { id: "Q01", name: "CCI(20) Hook & 4H Trend 1:1", rrRatio: "1:1" },
  { id: "Q02", name: "Intraday TWAP Z-Score 4H 1:1", rrRatio: "1:1" },
  { id: "Q04", name: "London Pinbar Rejection 4H 1:1", rrRatio: "1:1" },
  { id: "Q05", name: "Asian Williams %R Sweep 4H 1:1", rrRatio: "1:1" },
  { id: "Q09", name: "Rolling 48-Bar TWAP Macro E480 1:1", rrRatio: "1:1" },
  { id: "Q10", name: "Engulfing Reversal Macro E480 1:1", rrRatio: "1:1" },
  { id: "N01", name: "London ROC Z-Score 1H/4H 1:2", rrRatio: "1:2" },
  { id: "N02", name: "EU LinReg Residual Z-Score 1:2", rrRatio: "1:2" },
  { id: "N03", name: "NY1 Keltner ATR-Z 4H 1:2", rrRatio: "1:2" },
  { id: "N04", name: "NY2 BB Z-Hook ADX<32 4H 1:2", rrRatio: "1:2" },
  { id: "N05", name: "Late TP-Z (TWAP) ADX<32 4H 1:2", rrRatio: "1:2" },
];

type LineStyleValue = "solid" | "dashed";
interface ZoneStyleSet {
  tp: { fillColor: string; lineColor: string; lineWidth: number; lineStyle: LineStyleValue };
  sl: { fillColor: string; lineColor: string; lineWidth: number; lineStyle: LineStyleValue };
  entry: { lineColor: string; lineStyle: LineStyleValue; lineWidth: number };
}

// Minimal institutional palette — restrained emerald/rose zones + hairline monochrome entry
const ZONE_STYLES: Record<"normal" | "active" | "spotlight" | "dimmed", ZoneStyleSet> = {
  normal: {
    tp: { fillColor: "rgba(52, 211, 153, 0.055)", lineColor: "rgba(52, 211, 153, 0.30)", lineWidth: 1, lineStyle: "solid" },
    sl: { fillColor: "rgba(244, 63, 94, 0.045)", lineColor: "rgba(244, 63, 94, 0.24)", lineWidth: 1, lineStyle: "solid" },
    entry: { lineColor: "rgba(255, 255, 255, 0.22)", lineStyle: "dashed", lineWidth: 1 },
  },
  active: {
    tp: { fillColor: "rgba(52, 211, 153, 0.11)", lineColor: "rgba(52, 211, 153, 0.65)", lineWidth: 1.5, lineStyle: "dashed" },
    sl: { fillColor: "rgba(244, 63, 94, 0.09)", lineColor: "rgba(244, 63, 94, 0.55)", lineWidth: 1.5, lineStyle: "dashed" },
    entry: { lineColor: "rgba(255, 255, 255, 0.68)", lineStyle: "dashed", lineWidth: 1.5 },
  },
  spotlight: {
    tp: { fillColor: "rgba(52, 211, 153, 0.14)", lineColor: "rgba(52, 211, 153, 0.85)", lineWidth: 1.5, lineStyle: "solid" },
    sl: { fillColor: "rgba(244, 63, 94, 0.12)", lineColor: "rgba(244, 63, 94, 0.75)", lineWidth: 1.5, lineStyle: "solid" },
    entry: { lineColor: "rgba(255, 255, 255, 0.82)", lineStyle: "dashed", lineWidth: 1.5 },
  },
  dimmed: {
    tp: { fillColor: "rgba(52, 211, 153, 0.012)", lineColor: "rgba(255, 255, 255, 0.06)", lineWidth: 1, lineStyle: "solid" },
    sl: { fillColor: "rgba(244, 63, 94, 0.010)", lineColor: "rgba(255, 255, 255, 0.05)", lineWidth: 1, lineStyle: "solid" },
    entry: { lineColor: "rgba(255, 255, 255, 0.06)", lineStyle: "dashed", lineWidth: 1 },
  },
};

interface TradeBox {
  id: string;
  type: "LONG" | "SHORT";
  entryTime: number;
  exitTime: number;
  entryPrice: number;
  tpPrice: number;
  slPrice: number;
  isWin?: boolean;
  isOpen?: boolean;
  unrealizedPnl?: number;
  strategyId: string;
}

interface StrategyData {
  strategyId: string;
  candles: MarketCandle[];
  tradeBoxes: TradeBox[];
  loaded: boolean;
  error: boolean;
}

interface DrawingMeta {
  id: string;
  strategyId: string;
  kind: "tp" | "sl" | "entry" | "label";
  isActive: boolean;
}

interface VelaDrawingStyle {
  lineColor: string;
  lineWidth: number;
  lineStyle: LineStyleValue;
  fillColor?: string;
}

interface VelaDrawingPatch {
  visible?: boolean;
  style?: VelaDrawingStyle;
}

interface VelaDrawingsApi {
  add: (type: "box" | "trendline" | "text", options: Record<string, unknown>) => { id?: string } | null | undefined;
  lock: (id: string, locked: boolean) => void;
  update: (id: string, patch: VelaDrawingPatch) => void;
  updateMany?: (patches: ReadonlyArray<{ id: string; patch: VelaDrawingPatch }>) => void;
}

interface VelaWorkspaceInstance {
  chart?: {
    drawings?: VelaDrawingsApi;
    renderer?: { set: (key: string, value: unknown) => void };
    orchestrator?: { applyBar?: (bar: MarketCandle) => void };
  };
  orchestrator?: { applyBar?: (bar: MarketCandle) => void };
  setTimezone?: (tz: string) => void;
  destroy: () => void;
}

interface Props {
  initialUser: { id: string; name: string; email: string };
  initialStrategies?: Array<{ id: string; name: string; rrRatio?: "1:1" | "1:2" }>;
  initialGroup?: RRGroupMode;
}

function isLiveTrade(tb: TradeBox): boolean {
  return tb.id === "tb-active" || Boolean(tb.isOpen);
}

export function AllStrategiesChart({ initialStrategies, initialGroup = "all" }: Props) {
  const strategyList = useMemo(
    () => (initialStrategies && initialStrategies.length > 0 ? initialStrategies : FALLBACK_STRATEGIES),
    [initialStrategies]
  );
  const strategyIds = useMemo(() => strategyList.map((s) => s.id), [strategyList]);
  const [activeGroup, setActiveGroup] = useState<RRGroupMode>(initialGroup);
  const groupStrategyList = useMemo(
    () => (activeGroup === "all" ? strategyList : strategyList.filter((s) => getStrategyRR(s) === activeGroup)),
    [strategyList, activeGroup]
  );
  const groupStrategyIds = useMemo(() => groupStrategyList.map((s) => s.id), [groupStrategyList]);
  const rrCounts = useMemo(() => {
    let c11 = 0;
    let c12 = 0;
    for (const s of strategyList) {
      if (getStrategyRR(s) === "1:2") c12++;
      else c11++;
    }
    return { all: strategyList.length, r11: c11, r12: c12 };
  }, [strategyList]);

  const strategyNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const s of strategyList) map[s.id] = s.name;
    return map;
  }, [strategyList]);

  const containerRef = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<VelaWorkspaceInstance | null>(null);
  const mountedRef = useRef(false);
  const drawingsMetaRef = useRef<DrawingMeta[]>([]);
  const primaryStrategyIdRef = useRef<string>(strategyIds[0] || "Q01");

  const [status, setStatus] = useState<"LIVE" | "CONNECTING" | "ERROR">("CONNECTING");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showBoxes, setShowBoxes] = useState(true);
  const [strategyData, setStrategyData] = useState<Record<string, StrategyData>>({});
  const [activeFilters, setActiveFilters] = useState<Set<string>>(() => {
    const subset = initialGroup === "all" ? strategyList : strategyList.filter((s) => getStrategyRR(s) === initialGroup);
    return new Set(subset.map((s) => s.id));
  });
  const [hoveredStrategy, setHoveredStrategy] = useState<string | null>(null);
  const [livePrice, setLivePrice] = useState<number | null>(null);
  const [railOpen, setRailOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  const activeFiltersRef = useRef(activeFilters);
  activeFiltersRef.current = activeFilters;
  const hoveredStrategyRef = useRef(hoveredStrategy);
  hoveredStrategyRef.current = hoveredStrategy;
  const showBoxesRef = useRef(showBoxes);
  showBoxesRef.current = showBoxes;

  // Sync mobile detection; default rail collapsed on small screens so chart fills viewport
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 820px)");
    const update = () => {
      setIsMobile(mq.matches);
      if (mq.matches) setRailOpen(false);
    };
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Fetch all strategy series efficiently in ONE combined API call (with per-strategy fallback)
  const fetchAllStrategies = useCallback(
    async (signal?: AbortSignal) => {
      const dataMap: Record<string, StrategyData> = {};
      let masterCandles: MarketCandle[] = [];

      try {
        const batchRes = await fetch("/api/chart/all/series?count=5000&timeframe=15", { signal });
        if (batchRes.status === 401) {
          throw new Error("Sign in required to stream live charts.");
        }
        const batchJson = await batchRes.json();
        if (batchJson?.success && Array.isArray(batchJson.candles) && batchJson.candles.length > 0) {
          masterCandles = batchJson.candles;
          for (const stratId of strategyIds) {
            const entry = batchJson.strategies?.[stratId];
            const boxes: TradeBox[] = ((entry?.tradeBoxes || []) as Array<Omit<TradeBox, "strategyId">>).map((b) => ({
              ...b,
              strategyId: stratId,
            }));
            dataMap[stratId] = {
              strategyId: stratId,
              candles: [],
              tradeBoxes: boxes,
              loaded: Boolean(entry),
              error: !entry,
            };
          }
          return { dataMap, masterCandles };
        }
      } catch (err: unknown) {
        if (err instanceof Error && (err.name === "AbortError" || err.message.includes("Sign in required"))) {
          throw err;
        }
      }

      const results = await Promise.allSettled(
        strategyIds.map((id) =>
          fetch(`/api/chart/${id}/series?count=5000&timeframe=15`, { signal }).then((r) => r.json())
        )
      );

      results.forEach((result, idx) => {
        const stratId = strategyIds[idx];
        if (result.status === "fulfilled" && result.value.success) {
          const d = result.value;
          const boxes: TradeBox[] = ((d.contract?.tradeBoxes || []) as Array<Omit<TradeBox, "strategyId">>).map((b) => ({
            ...b,
            strategyId: stratId,
          }));
          dataMap[stratId] = {
            strategyId: stratId,
            candles: [],
            tradeBoxes: boxes,
            loaded: true,
            error: false,
          };
          if ((d.candles || []).length > masterCandles.length) {
            masterCandles = d.candles || [];
          }
        } else {
          dataMap[stratId] = {
            strategyId: stratId,
            candles: [],
            tradeBoxes: [],
            loaded: false,
            error: true,
          };
        }
      });

      return { dataMap, masterCandles };
    },
    [strategyIds]
  );

  // Apply batched visibility & spotlight styling without tearing down drawings
  const applyDrawingState = useCallback(
    (filters: Set<string>, spotlightId: string | null, boxesVisible: boolean) => {
      const drawings = workspaceRef.current?.chart?.drawings;
      const meta = drawingsMetaRef.current;
      if (!drawings || !meta.length) return;

      const patches: Array<{ id: string; patch: VelaDrawingPatch }> = meta.map((m) => {
        const inFilter = filters.has(m.strategyId);
        const visible = boxesVisible && inFilter && (m.kind !== "label" || spotlightId === m.strategyId);

        if (m.kind === "label") {
          return { id: m.id, patch: { visible } };
        }

        let styleGroup = ZONE_STYLES.normal;
        if (spotlightId) {
          styleGroup = m.strategyId === spotlightId ? ZONE_STYLES.spotlight : ZONE_STYLES.dimmed;
        } else if (m.isActive) {
          styleGroup = ZONE_STYLES.active;
        }

        return {
          id: m.id,
          patch: {
            visible,
            style: styleGroup[m.kind],
          },
        };
      });

      if (typeof drawings.updateMany === "function") {
        try {
          drawings.updateMany(patches);
          return;
        } catch {
          // fall back to individual updates
        }
      }

      for (const item of patches) {
        try {
          drawings.update(item.id, item.patch);
        } catch {
          // ignore stale drawing id
        }
      }
    },
    []
  );

  // Draw all trade boxes once with clean, non-colliding minimal geometry
  const mountTradeBoxes = useCallback(
    (ws: VelaWorkspaceInstance, dataMap: Record<string, StrategyData>) => {
      if (!ws?.chart?.drawings) return;
      const drawings = ws.chart.drawings;
      drawingsMetaRef.current = [];

      for (const stratId of strategyIds) {
        const data = dataMap[stratId];
        if (!data?.tradeBoxes?.length) continue;

        // Deduplicate by entryTime (keep latest occurrence)
        const seen = new Set<number>();
        const unique: TradeBox[] = [];
        for (let i = data.tradeBoxes.length - 1; i >= 0; i--) {
          if (!seen.has(data.tradeBoxes[i].entryTime)) {
            seen.add(data.tradeBoxes[i].entryTime);
            unique.unshift(data.tradeBoxes[i]);
          }
        }
        const boxes = unique.slice(-18);

        for (const tb of boxes) {
          const active = isLiveTrade(tb);
          const group = active ? ZONE_STYLES.active : ZONE_STYLES.normal;

          try {
            // TP reward zone
            const dTP = drawings.add("box", {
              anchors: [
                { time: tb.entryTime, price: tb.entryPrice },
                { time: tb.exitTime, price: tb.tpPrice },
              ],
              style: group.tp,
            });
            if (dTP?.id) {
              drawingsMetaRef.current.push({ id: dTP.id, strategyId: stratId, kind: "tp", isActive: active });
              drawings.lock(dTP.id, true);
            }

            // SL risk zone
            const dSL = drawings.add("box", {
              anchors: [
                { time: tb.entryTime, price: tb.entryPrice },
                { time: tb.exitTime, price: tb.slPrice },
              ],
              style: group.sl,
            });
            if (dSL?.id) {
              drawingsMetaRef.current.push({ id: dSL.id, strategyId: stratId, kind: "sl", isActive: active });
              drawings.lock(dSL.id, true);
            }

            // Hairline Entry reference line
            const dEntry = drawings.add("trendline", {
              anchors: [
                { time: tb.entryTime, price: tb.entryPrice },
                { time: tb.exitTime, price: tb.entryPrice },
              ],
              style: group.entry,
            });
            if (dEntry?.id) {
              drawingsMetaRef.current.push({ id: dEntry.id, strategyId: stratId, kind: "entry", isActive: active });
              drawings.lock(dEntry.id, true);
            }

            // Subtle strategy ID tag — hidden by default to avoid text clutter; revealed only when spotlighting
            const dLabel = drawings.add("text", {
              anchors: [{ time: tb.entryTime, price: tb.entryPrice }],
              visible: false,
              text: {
                value: active ? `${stratId} · LIVE` : stratId,
                color: "#e4e4e7",
                size: "small",
                hAlign: "left",
                vAlign: "center",
                bold: true,
              },
            });
            if (dLabel?.id) {
              drawingsMetaRef.current.push({ id: dLabel.id, strategyId: stratId, kind: "label", isActive: active });
              drawings.lock(dLabel.id, true);
            }
          } catch {
            // ignore unsupported drawing options
          }
        }
      }
    },
    [strategyIds]
  );

  // Mount Vela workspace once
  useEffect(() => {
    if (mountedRef.current) return;
    let disposed = false;
    let obs: MutationObserver | null = null;
    const ctrl = new AbortController();

    async function init() {
      try {
        setLoading(true);
        const { dataMap, masterCandles } = await fetchAllStrategies(ctrl.signal);
        if (disposed) return;

        if (!masterCandles || masterCandles.length === 0) {
          throw new Error("Unable to load XAUUSD 15m candles. Please retry or sign in again.");
        }

        setStrategyData(dataMap);
        setLivePrice(masterCandles[masterCandles.length - 1].close);

        const { VelaWorkspace } = await import("@luxalgo/vela/workspace");
        if (disposed || !containerRef.current) return;

        const mobileNow = window.innerWidth <= 820;

        const ws = new VelaWorkspace(containerRef.current, {
          layout: false,
          theme: "dark",
          symbol: "XAUUSD",
          timeframe: "15",
          live: false,
          volume: false,
          drawingToolbar: !mobileNow,
          indicatorPicker: false,
          cells: {
            c1: { symbol: "XAUUSD", timeframe: "15", data: masterCandles },
          },
        });

        const wsInstance = ws as unknown as VelaWorkspaceInstance;
        workspaceRef.current = wsInstance;
        mountedRef.current = true;

        try { wsInstance.setTimezone?.("Asia/Kolkata"); } catch { /* ignore */ }
        try { wsInstance.chart?.renderer?.set("attribution", false); } catch { /* ignore */ }

        const purgeAttribution = () => {
          containerRef.current
            ?.querySelectorAll('a.vela-attribution, .vela-attribution, [class*="vela-attr"], a[href*="velacharts"]')
            .forEach((el) => el.remove());
        };
        purgeAttribution();
        obs = new MutationObserver(purgeAttribution);
        obs.observe(containerRef.current, { childList: true, subtree: true });

        mountTradeBoxes(wsInstance, dataMap);
        applyDrawingState(activeFiltersRef.current, hoveredStrategyRef.current, showBoxesRef.current);
        setStatus("LIVE");
        setLoading(false);
        setError(null);
      } catch (err: unknown) {
        if (disposed || (err instanceof Error && err.name === "AbortError")) return;
        setError(err instanceof Error ? err.message : "Failed to load chart");
        setStatus("ERROR");
        setLoading(false);
      }
    }

    init();
    return () => {
      disposed = true;
      ctrl.abort();
      obs?.disconnect();
      mountedRef.current = false;
      if (workspaceRef.current) {
        try { workspaceRef.current.destroy(); } catch { /* ignore */ }
        workspaceRef.current = null;
      }
    };
  }, [fetchAllStrategies, mountTradeBoxes, applyDrawingState, strategyIds]);

  // Keep drawing visibility & spotlighting in sync instantaneously
  useEffect(() => {
    applyDrawingState(activeFilters, hoveredStrategy, showBoxes);
  }, [activeFilters, hoveredStrategy, showBoxes, applyDrawingState]);

  // Live price polling (lightweight candle-only poll — avoids re-running Pine AST every 2s)
  useEffect(() => {
    const iv = setInterval(async () => {
      try {
        const r = await fetch(`/api/market-data/candles?symbol=XAUUSD&timeframe=15&count=10`, {
          cache: "no-store",
        });
        if (!r.ok) return;
        const d = await r.json();
        if (d.candles?.length > 0) {
          const last = d.candles[d.candles.length - 1];
          setLivePrice(last.close);
          const orch = workspaceRef.current?.chart?.orchestrator || workspaceRef.current?.orchestrator;
          if (orch?.applyBar) {
            try { orch.applyBar(last); } catch { /* ignore */ }
          }
        }
      } catch {
        // transient poll error
      }
    }, 2000);
    return () => clearInterval(iv);
  }, []);

  // Derived metrics & live trades list (filtered to active RR group)
  const allVisible = groupStrategyIds.length > 0 && groupStrategyIds.every((id) => activeFilters.has(id));
  const liveTrades = useMemo(() => {
    const out: TradeBox[] = [];
    for (const id of groupStrategyIds) {
      const boxes = strategyData[id]?.tradeBoxes || [];
      const open = boxes.find(isLiveTrade);
      if (open) out.push(open);
    }
    return out;
  }, [groupStrategyIds, strategyData]);

  const liveStrategySet = useMemo(() => new Set(liveTrades.map((t) => t.strategyId)), [liveTrades]);

  const totalVisibleTrades = useMemo(
    () =>
      groupStrategyIds.reduce(
        (sum, id) => sum + (activeFilters.has(id) ? strategyData[id]?.tradeBoxes?.length || 0 : 0),
        0
      ),
    [groupStrategyIds, activeFilters, strategyData]
  );

  const selectGroup = useCallback(
    (group: RRGroupMode) => {
      const subset =
        group === "all"
          ? strategyList
          : strategyList.filter((s) => getStrategyRR(s) === group);
      setActiveGroup(group);
      setActiveFilters(new Set(subset.map((s) => s.id)));
      setHoveredStrategy(null);
      if (typeof window !== "undefined") {
        const targetPath =
          group === "1:1" ? "/chart/all/1-1" : group === "1:2" ? "/chart/all/1-2" : "/chart/all";
        if (window.location.pathname !== targetPath) {
          window.history.replaceState(null, "", targetPath);
        }
      }
    },
    [strategyList]
  );

  const toggleStrategy = useCallback(
    (stratId: string, isolate = false) => {
      setActiveFilters((prev) => {
        if (isolate) {
          return prev.size === 1 && prev.has(stratId)
            ? new Set(groupStrategyIds)
            : new Set([stratId]);
        }
        const next = new Set(prev);
        if (next.has(stratId)) next.delete(stratId);
        else next.add(stratId);
        return next;
      });
    },
    [groupStrategyIds]
  );

  const showAll = useCallback(() => setActiveFilters(new Set(groupStrategyIds)), [groupStrategyIds]);
  const clearAll = useCallback(() => setActiveFilters(new Set()), []);

  return (
    <div className="asc-root">
      {/* ── Top Bar (Single Minimal 48px Row) ──────────────────────────────── */}
      <header className="asc-topbar">
        <div className="asc-topbar-left">
          <Link href="/dashboard" className="asc-icon-link" aria-label="Back to Dashboard" title="Dashboard">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </Link>
          <Link href="/market" className="asc-brand-wrap" title="StratMarket">
            <StratMarketLogo size={20} />
            <span className="asc-brand-name">StratMarket</span>
          </Link>
          <span className="asc-sep" aria-hidden="true" />
          <div className="asc-instrument">
            <span className="asc-symbol">XAUUSD</span>
            <span className="asc-meta">15m · IST</span>
          </div>
        </div>

        {/* Center: RR Portfolio Mode + Clean Monochrome Segmented Filter Track */}
        <div className="asc-topbar-center" style={{ gap: "8px" }}>
          <div className="asc-rr-tabs" role="group" aria-label="Risk-Reward Chart View">
            <button
              type="button"
              className={`asc-rr-tab ${activeGroup === "all" ? "is-active" : ""}`}
              onClick={() => selectGroup("all")}
              title="All Strategies Combined Chart (1:1 + 1:2)"
            >
              All ({rrCounts.all})
            </button>
            <button
              type="button"
              className={`asc-rr-tab ${activeGroup === "1:1" ? "is-active" : ""}`}
              onClick={() => selectGroup("1:1")}
              title="1:1 RR Portfolio Combined Chart (Q01–Q10)"
            >
              1:1 ({rrCounts.r11})
            </button>
            <button
              type="button"
              className={`asc-rr-tab ${activeGroup === "1:2" ? "is-active" : ""}`}
              onClick={() => selectGroup("1:2")}
              title="1:2 RR Portfolio Combined Chart (N01–N05)"
            >
              1:2 ({rrCounts.r12})
            </button>
          </div>

          <div className="asc-filter-track" role="group" aria-label="Filter strategies">
            <button
              type="button"
              className={`asc-filter-chip ${allVisible ? "is-active" : ""}`}
              onClick={showAll}
              title="Show all strategies in current view"
            >
              All
            </button>
            {groupStrategyIds.map((id) => {
              const active = activeFilters.has(id);
              const isSpot = hoveredStrategy === id;
              const hasLive = liveStrategySet.has(id);
              return (
                <button
                  key={id}
                  type="button"
                  className={`asc-filter-chip ${active ? "is-active" : ""} ${isSpot ? "is-spot" : ""}`}
                  onClick={(e) => toggleStrategy(id, e.shiftKey)}
                  onMouseEnter={() => setHoveredStrategy(id)}
                  onMouseLeave={() => setHoveredStrategy(null)}
                  title={`${id} · ${strategyNameMap[id] || ""} (Click to toggle, Shift+click to isolate)`}
                >
                  {hasLive && <span className="asc-chip-live-dot" aria-hidden="true" />}
                  {id}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Minimal Controls */}
        <div className="asc-topbar-right">
          <div className="asc-price-pill" title={`Feed status: ${status}`}>
            <span
              className={`asc-pulse-dot ${
                status === "ERROR" ? "is-error" : status === "CONNECTING" ? "is-connecting" : ""
              }`}
            />
            <span>{livePrice ? `$${livePrice.toFixed(2)}` : "—"}</span>
          </div>

          <button
            type="button"
            className={`asc-ctrl-btn ${showBoxes ? "is-active" : ""}`}
            onClick={() => setShowBoxes((v) => !v)}
            title={showBoxes ? "Hide trade zones" : "Show trade zones"}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <line x1="3" y1="12" x2="21" y2="12" />
            </svg>
            <span className="asc-ctrl-label">Zones</span>
          </button>

          <button
            type="button"
            className={`asc-ctrl-btn ${railOpen ? "is-active" : ""}`}
            onClick={() => setRailOpen((v) => !v)}
            title={railOpen ? "Hide strategies panel" : "Show strategies panel"}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <line x1="15" y1="3" x2="15" y2="21" />
            </svg>
            <span className="asc-ctrl-label">Panel</span>
          </button>
        </div>
      </header>

      {/* ── Mobile Filter Strip ────────────────────────────────────────────── */}
      <div className="asc-mobile-strip">
        <div className="asc-rr-tabs" role="group" aria-label="Risk-Reward Chart View">
          <button
            type="button"
            className={`asc-rr-tab ${activeGroup === "all" ? "is-active" : ""}`}
            onClick={() => selectGroup("all")}
          >
            All ({rrCounts.all})
          </button>
          <button
            type="button"
            className={`asc-rr-tab ${activeGroup === "1:1" ? "is-active" : ""}`}
            onClick={() => selectGroup("1:1")}
          >
            1:1 ({rrCounts.r11})
          </button>
          <button
            type="button"
            className={`asc-rr-tab ${activeGroup === "1:2" ? "is-active" : ""}`}
            onClick={() => selectGroup("1:2")}
          >
            1:2 ({rrCounts.r12})
          </button>
        </div>
        <button
          type="button"
          className={`asc-filter-chip ${allVisible ? "is-active" : ""}`}
          onClick={showAll}
        >
          All
        </button>
        {groupStrategyIds.map((id) => {
          const active = activeFilters.has(id);
          const hasLive = liveStrategySet.has(id);
          return (
            <button
              key={id}
              type="button"
              className={`asc-filter-chip ${active ? "is-active" : ""}`}
              onClick={() => toggleStrategy(id)}
            >
              {hasLive && <span className="asc-chip-live-dot" aria-hidden="true" />}
              {id}
            </button>
          );
        })}
      </div>

      {/* ── Main Body: Full-Height Canvas + Collapsible Inspector Rail ──────── */}
      <div className="asc-body">
        <div className="asc-stage">
          {hoveredStrategy && !loading && (
            <div className="asc-spotlight-banner" aria-live="polite">
              <span className="asc-spotlight-id">{hoveredStrategy}</span>
              <span className="asc-spotlight-name">{strategyNameMap[hoveredStrategy]}</span>
              <span className="asc-spotlight-count">
                {strategyData[hoveredStrategy]?.tradeBoxes?.length || 0} trades
              </span>
            </div>
          )}

          {loading && (
            <div className="asc-overlay">
              <div className="asc-spinner" />
              <div className="asc-overlay-text">Loading combined XAUUSD 15m chart…</div>
            </div>
          )}

          {error && !loading && (
            <div className="asc-overlay">
              <div className="asc-overlay-text" style={{ color: "#fb7185" }}>
                Unable to load chart: {error}
              </div>
              <button
                type="button"
                className="asc-retry-btn"
                onClick={() => {
                  mountedRef.current = false;
                  window.location.reload();
                }}
              >
                Retry
              </button>
            </div>
          )}

          <div ref={containerRef} className="asc-canvas" />
        </div>

        {/* Mobile drawer backdrop */}
        {isMobile && railOpen && (
          <div className="asc-backdrop" onClick={() => setRailOpen(false)} aria-hidden="true" />
        )}

        {/* Collapsible Minimal Right Inspector Rail */}
        {railOpen && (
          <aside className="asc-rail" aria-label="Strategies inspector">
            <div className="asc-rail-section">
              <div className="asc-summary-row">
                <div className="asc-summary-stat">
                  <span className="asc-summary-label">Visible</span>
                  <span className="asc-summary-val">
                    {activeFilters.size}/{groupStrategyIds.length}
                  </span>
                </div>
                <div className="asc-summary-stat">
                  <span className="asc-summary-label">Trades</span>
                  <span className="asc-summary-val">{totalVisibleTrades}</span>
                </div>
                <div className="asc-summary-stat">
                  <span className="asc-summary-label">Open</span>
                  <span className={`asc-summary-val ${liveTrades.length > 0 ? "is-live" : ""}`}>
                    {liveTrades.length}
                  </span>
                </div>
              </div>
            </div>

            <div className="asc-rail-scroll">
              {liveTrades.length > 0 && (
                <div className="asc-rail-section">
                  <div className="asc-rail-header">
                    <span className="asc-rail-title">Open Positions</span>
                  </div>
                  <div className="asc-live-list">
                    {liveTrades.map((lt) => (
                      <div
                        key={lt.strategyId}
                        className="asc-live-card"
                        onMouseEnter={() => setHoveredStrategy(lt.strategyId)}
                        onMouseLeave={() => setHoveredStrategy(null)}
                      >
                        <div className="asc-live-card-top">
                          <div className="asc-live-id-group">
                            <span className={`asc-live-dir ${lt.type === "LONG" ? "is-long" : "is-short"}`}>
                              {lt.type}
                            </span>
                            <span className="asc-live-id">{lt.strategyId}</span>
                          </div>
                          <Link
                            href={`/chart/${lt.strategyId}`}
                            className="asc-strat-open"
                            title={`Open ${lt.strategyId} chart`}
                            aria-label={`Open ${lt.strategyId} chart`}
                          >
                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M7 17L17 7M7 7h10v10" />
                            </svg>
                          </Link>
                        </div>
                        <div className="asc-live-grid">
                          <div className="asc-live-cell">
                            <span>Entry</span>
                            <strong>{lt.entryPrice.toFixed(2)}</strong>
                          </div>
                          <div className="asc-live-cell">
                            <span>TP</span>
                            <strong className="is-tp">{lt.tpPrice.toFixed(2)}</strong>
                          </div>
                          <div className="asc-live-cell">
                            <span>SL</span>
                            <strong className="is-sl">{lt.slPrice.toFixed(2)}</strong>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="asc-rail-section" style={{ paddingBottom: 8 }}>
                  <div className="asc-rail-header" style={{ marginBottom: 0 }}>
                    <span className="asc-rail-title">Strategies</span>
                    <div className="asc-rail-actions">
                      <button type="button" className="asc-micro-btn" onClick={showAll}>
                        All
                      </button>
                      <button type="button" className="asc-micro-btn" onClick={clearAll}>
                        None
                      </button>
                    </div>
                  </div>
                </div>

                <div className="asc-strat-list">
                  {groupStrategyList.map((s) => {
                    const active = activeFilters.has(s.id);
                    const isSpot = hoveredStrategy === s.id;
                    const hasLive = liveStrategySet.has(s.id);
                    const count = strategyData[s.id]?.tradeBoxes?.length || 0;
                    const rr = getStrategyRR(s);
                    return (
                      <div
                        key={s.id}
                        role="button"
                        tabIndex={0}
                        className={`asc-strat-row ${active ? "is-active" : "is-muted"} ${isSpot ? "is-spot" : ""} ${
                          hasLive && active ? "is-live" : ""
                        }`}
                        onClick={(e) => toggleStrategy(s.id, e.shiftKey)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            toggleStrategy(s.id, e.shiftKey);
                          }
                        }}
                        onMouseEnter={() => setHoveredStrategy(s.id)}
                        onMouseLeave={() => setHoveredStrategy(null)}
                      >
                        <span className="asc-strat-indicator" aria-hidden="true" />
                        <div className="asc-strat-info">
                          <div className="asc-strat-top">
                            <span className="asc-strat-id">{s.id}</span>
                            <span className={`asc-rr-pill ${rr === "1:2" ? "is-rr2" : ""}`}>{rr}</span>
                            {hasLive && <span className="asc-strat-live-tag">LIVE</span>}
                          </div>
                          <span className="asc-strat-name">{s.name}</span>
                        </div>
                        <div className="asc-strat-right">
                          <span className="asc-strat-count">{count}</span>
                          <Link
                            href={`/chart/${s.id}`}
                            className="asc-strat-open"
                            onClick={(e) => e.stopPropagation()}
                            title={`Open ${s.id} chart`}
                            aria-label={`Open ${s.id} chart`}
                          >
                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M7 17L17 7M7 7h10v10" />
                            </svg>
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="asc-rail-footer">
              <div className="asc-legend-inline">
                <span className="asc-legend-key">
                  <span className="asc-swatch is-tp" />
                  Target
                </span>
                <span className="asc-legend-key">
                  <span className="asc-swatch is-sl" />
                  Stop
                </span>
                <span className="asc-legend-key">
                  <span className="asc-swatch is-entry" />
                  Entry
                </span>
              </div>
              <div className="asc-rail-hint">
                Hover a strategy to isolate its zones. Click to toggle, Shift+click to solo.
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
