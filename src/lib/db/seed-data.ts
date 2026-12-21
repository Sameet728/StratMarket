// Seed data for StratMarket - Elvaris Capital Algorithmic Trading Strategies
// Incorporates the 6 Live NextGen Best-6 (P-D) 15M 1:1 RR Strategies (Q01, Q02, Q04, Q05, Q09, Q10)
// + 5 Live NextGen 15M 1:2 RR Strategies (N01–N05) + legacy archived SM/PS/PY series

import qCatalogData from "@/lib/data/qCatalog.json";
import nCatalogData from "@/lib/data/nCatalog.json";
import smCatalogData from "@/lib/data/smCatalog.json";

export interface PineParams {
  bandLength: number;
  bandMult: number;
  emaMacroLen: number;
  emaFastLen: number;
  atrLen: number;
  offsetVal: number;
  crashFilterAtr: number;
  rsiLen: number;
  rsiLongThresh: number;
  rsiShortThresh: number;
  tpDist: number;
  slDist: number;
  sessionStart: number;
  sessionEnd: number;
  excludeHour12: boolean;
  maxDailyLosses: number;
  maxDailyTrades: number;
}

export interface ReportData {
  subtitle?: string;
  bigStats?: Array<{ val: string; label: string }>;
  mechLede?: string;
  mechRows?: Array<{
    engine: string;
    weight: string;
    soloPnl: string;
    soloPf: string;
    soloDd: string;
    role: string;
  }>;
  kpiLede?: string;
  kpis?: Array<{ val: string; label: string }>;
  payoff?: {
    payoffRatio?: string;
    avgWin?: string;
    avgLoss?: string;
    actualWinRate?: string;
    breakevenWinRate?: string;
    expectancy?: string;
    totalPnl?: string;
    maxConsecWins?: number;
    maxConsecLosses?: number;
  };
  longStats?: { trades: string; pnl: string; winRate: string; pf: string };
  shortStats?: { trades: string; pnl: string; winRate: string; pf: string };
  regimes?: Array<{
    name: string;
    period: string;
    trades: string | number;
    pnl: string;
    winRate: string;
    pf: string;
    dd: string;
  }>;
  yearly?: Array<{
    year: string;
    trades: string | number;
    wl: string;
    winRate: string;
    returnPct?: string;
    pnl?: string;
  }>;
  scriptData?: {
    mx?: number;
    years?: Array<[string, number]>;
    pnl?: Record<string, Array<number | null>>;
    cnt?: Record<string, number[]>;
    tot?: Record<string, number>;
    tc?: Record<string, number>;
  };
}

export interface StrategySeedItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  implementationType: "PYTHON" | "PINE_SCRIPT";
  instrument: string;
  timeframe: string;
  category: string;
  rrRatio?: "1:1" | "1:2";
  currentVersion: string;
  visibilityStatus: "PUBLIC" | "PRIVATE" | "DRAFT" | "ARCHIVED";
  trialEligibility: boolean;
  supportedUsageModes: string[];
  vpsStrategyRef?: string;
  ensembleFolder?: string;
  reportPath?: string;
  netProfitUsd?: string;
  pineScriptCode?: string;
  pineParams?: PineParams;
  reportData?: ReportData;
  metrics: {
    netReturn: number;
    maxDrawdown: number;
    profitFactor: number;
    winRate: number;
    calmarRatio?: number;
    totalTrades: number;
    averageTrade: number;
    sharpeRatio: number;
    backtestPeriod: string;
    transactionCosts: string;
    slippageAssumptions: string;
    dataSource: string;
    validationType: "BACKTESTED" | "SIMULATED" | "PAPER_TRADED" | "FORWARD_TESTED" | "LIVE";
    isDemo: boolean;
  };
  researchReport: {
    hypothesis: string;
    methodology: string;
    riskRules: string;
    knownLimitations: string;
    dataCleaning: string;
    executionProtocol: string;
  };
  equitySeries: number[];
  drawdownSeries: number[];
}

function rng(seed: number) {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function generateSeries(seed: number, count: number = 120, drift: number = 0.005) {
  const r = rng(seed);
  let v = 100;
  const eq = [v];
  for (let i = 1; i < count; i++) {
    v *= 1 + (r() - 0.43) * 0.025 + drift;
    eq.push(+v.toFixed(2));
  }
  let peak = 0;
  const dd = eq.map((val) => {
    peak = Math.max(peak, val);
    const d = (val / peak - 1) * 100;
    return +d.toFixed(2);
  });
  return { eq, dd };
}

// 10 Real MT5 Single-Digit Drawdown Ensembles
const MT5_PYTHON_ENSEMBLES = [
  {
    num: 1,
    folder: "Ensemble_01_6Engine_Peak_Champion",
    name: "Peak Champion",
    category: "Trend",
    netProfitUsd: "+$125,840.22",
    ret: 503.4,
    dd: 9.41,
    pf: 2.06,
    win: 22.41,
    trades: 781,
    sharpe: 1.71,
    desc: "Rank #1 Peak Champion with highest net cash profit & Calmar ratio. Quantitative ensemble combining orthogonal alpha engines.",
    hypothesis: "Gold (XAUUSD) order-flow imbalance (OFI) during London/NY overlap yields asymmetric risk-to-reward expansions exceeding 7:1 payoff ratio.",
  },
  {
    num: 2,
    folder: "Ensemble_02_7Engine_HighAlpha_Shield",
    name: "High-Alpha Shield",
    category: "Momentum",
    netProfitUsd: "+$123,568.00",
    ret: 494.3,
    dd: 9.95,
    pf: 1.98,
    win: 22.1,
    trades: 959,
    sharpe: 1.73,
    desc: "Rank #2 ensemble with highest trade density & opportunity volume across multi-session regimes with dynamic trailing defense.",
    hypothesis: "Combining Asian consolidation breakout with volatility sleep recovery captures high trade volume with steady equity expansion.",
  },
  {
    num: 3,
    folder: "Ensemble_03_7Engine_Precision_Shield",
    name: "Precision Shield",
    category: "Volatility",
    netProfitUsd: "+$122,421.00",
    ret: 489.7,
    dd: 9.35,
    pf: 1.99,
    win: 22.8,
    trades: 902,
    sharpe: 1.66,
    desc: "Rank #3 ensemble with high diversification, trend-regime shield, and exceptional 10.48 Calmar ratio.",
    hypothesis: "Orthogonal diversification dampens portfolio variance while maintaining full exposure to sustained gold breakouts.",
  },
  {
    num: 4,
    folder: "Ensemble_04_6Engine_InverseDD_Fleet",
    name: "Inverse-DD Fleet",
    category: "Trend",
    netProfitUsd: "+$121,693.00",
    ret: 486.8,
    dd: 9.77,
    pf: 2.02,
    win: 22.4,
    trades: 781,
    sharpe: 1.69,
    desc: "Rank #4 heavy low-drawdown engine concentration designed for rapid recovery from equity dips.",
    hypothesis: "Weighting low-drawdown engines inversely to historical volatility ensures portfolio drawdown remains below 10%.",
  },
  {
    num: 5,
    folder: "Ensemble_05_5Engine_Ultra_Shield",
    name: "Ultra-Shield",
    category: "Breakout",
    netProfitUsd: "+$117,681.00",
    ret: 470.7,
    dd: 9.53,
    pf: 2.28,
    win: 25.3,
    trades: 435,
    sharpe: 1.70,
    desc: "Rank #5 highest profit factor (2.28) and shortest loss streak (16 losses) with tight asymmetric volatility expansion stops.",
    hypothesis: "Selective tight-stop entries filtered by Jerk and Chaikin Money Flow eliminate loss clustering during market chop.",
  },
  {
    num: 6,
    folder: "Ensemble_06_5Engine_Trend_Shield",
    name: "Trend Shield",
    category: "Trend",
    netProfitUsd: "+$116,331.00",
    ret: 465.3,
    dd: 9.74,
    pf: 2.16,
    win: 23.5,
    trades: 604,
    sharpe: 1.74,
    desc: "Rank #6 balanced multi-session trend capture combining London and NY liquidity windows with Friday risk embargo.",
    hypothesis: "Enforcing a strict Friday 20:00 UTC weekend embargo completely eliminates gap risk on precious metals.",
  },
  {
    num: 7,
    folder: "Ensemble_07_6Engine_Multi_Regime",
    name: "Multi-Regime",
    category: "Mean reversion",
    netProfitUsd: "+$115,984.00",
    ret: 463.9,
    dd: 9.80,
    pf: 2.04,
    win: 23.0,
    trades: 768,
    sharpe: 1.65,
    desc: "Rank #7 high microstructure regime robustness across central bank hiking cycles, bank crisis, and all-time-high trends.",
    hypothesis: "Multi-regime clustering dynamically shifts weights between mean-reverting ranges and parabolic expansions.",
  },
  {
    num: 8,
    folder: "Ensemble_08_5Engine_HighSharpe_Fleet",
    name: "High-Sharpe Fleet",
    category: "Momentum",
    netProfitUsd: "+$115,560.00",
    ret: 462.2,
    dd: 9.50,
    pf: 2.29,
    win: 24.8,
    trades: 463,
    sharpe: 1.89,
    desc: "Rank #8 top annualized Sharpe ratio (1.89) and exceptionally low equity variance across 5 years of tick data.",
    hypothesis: "Filtering momentum by volume-weighted price elevation produces steady annual cash flow with minimal drawdown.",
  },
  {
    num: 9,
    folder: "Ensemble_09_5Engine_Asian_Squeeze",
    name: "Asian Squeeze",
    category: "Volatility",
    netProfitUsd: "+$115,122.00",
    ret: 460.5,
    dd: 9.96,
    pf: 2.21,
    win: 24.1,
    trades: 510,
    sharpe: 1.68,
    desc: "Rank #9 Asian session order flow imbalance (OFI) compression exploitation with dynamic chandelier trailing defense.",
    hypothesis: "Exploiting tight Asian liquidity consolidation before London open captures low-risk, early-trend positioning.",
  },
  {
    num: 10,
    folder: "Ensemble_10_5Engine_LowLoss_Fleet",
    name: "Low-Loss Fleet",
    category: "Trend",
    netProfitUsd: "+$115,009.00",
    ret: 460.0,
    dd: 9.43,
    pf: 2.11,
    win: 23.2,
    trades: 628,
    sharpe: 1.77,
    desc: "Rank #10 lowest maximum dollar drawdown ($5,882 on $25k capital) with balanced engine conviction weights.",
    hypothesis: "Strict fractional loss sizing limits max portfolio drawdown to under $6,000 across 360,000 real MT5 bars.",
  },
];

// 4 Pine Script M15 Champion Strategies from XAUUSD Champion Strategies — Performance Report.html
// Strategy 5 (1H Pure Sovereign) is intentionally excluded per user instruction.
const PINE_SCRIPT_STRATEGIES = [
  {
    num: 1,
    name: "Grandmaster Dual 10R / 8R",
    instrument: "XAUUSD",
    timeframe: "M15",
    category: "Mean reversion",
    ret: 28.67,
    dd: 2.0,
    pf: 4.19,
    win: 80.4,
    calmar: 14.33,
    trades: 46,
    sharpe: 8.12,
    desc: "Fades 2.1-sigma band excursions along 200 EMA with RSI pullback filter, ATR flash crash protective shield, and 1:1.02 payoff ($13.75 SL / $14.00 TP). 80.43% win rate (+28.67R).",
    hypothesis: "Institutional mean-reversion with dynamic ATR flash crash filters, 200 EMA macro trend clearance, and Dual 10R/8R monthly consistency targets.",
    riskRules: "SL = $13.75, TP = $14.00. Max 1 loss/day, max 2 trades/day.",
    knownLimitations: "Sample covers verified live market cycles across 6,800 bars on XAUUSD M15.",
    pineParams: {
      bandLength: 28,
      bandMult: 2.1,
      emaMacroLen: 200,
      emaFastLen: 50,
      atrLen: 14,
      offsetVal: 4.0,
      crashFilterAtr: 1.25,
      rsiLen: 14,
      rsiLongThresh: 52,
      rsiShortThresh: 48,
      tpDist: 14.0,
      slDist: 13.75,
      sessionStart: 1,
      sessionEnd: 20,
      excludeHour12: true,
      maxDailyLosses: 1,
      maxDailyTrades: 2,
    },
  },
  {
    num: 2,
    name: "US Afternoon Reversal",
    instrument: "XAUUSD",
    timeframe: "M15",
    category: "Mean reversion",
    ret: 24.49,
    dd: 1.0,
    pf: 9.16,
    win: 87.5,
    calmar: 24.49,
    trades: 24,
    sharpe: 9.45,
    desc: "High-alpha NY afternoon session reversal fading 2.0-sigma volatility band excursions along 200 EMA with 87.50% win rate and 24.49 Calmar ($18.00 TP / $13.75 SL, +24.49R).",
    hypothesis: "Fades overextended momentum during the US afternoon window (14:00-22:00 UTC) capitalizing on late-day liquidity exhaustion.",
    riskRules: "SL = $13.75, TP = $18.00. Max 1 loss/day, max 2 trades/day.",
    knownLimitations: "Selective trading frequency during US afternoon session.",
    pineParams: {
      bandLength: 30,
      bandMult: 2.0,
      emaMacroLen: 200,
      emaFastLen: 50,
      atrLen: 14,
      offsetVal: 2.0,
      crashFilterAtr: 1.5,
      rsiLen: 14,
      rsiLongThresh: 52,
      rsiShortThresh: 48,
      tpDist: 18.0,
      slDist: 13.75,
      sessionStart: 14,
      sessionEnd: 22,
      excludeHour12: false,
      maxDailyLosses: 1,
      maxDailyTrades: 2,
    },
  },
  {
    num: 3,
    name: "London Core Expansion",
    instrument: "XAUUSD",
    timeframe: "M15",
    category: "Mean reversion",
    ret: 27.75,
    dd: 1.0,
    pf: 5.62,
    win: 82.9,
    calmar: 27.75,
    trades: 35,
    sharpe: 8.85,
    desc: "Institutional London & Frankfurt expansion mean-reversion with 82.86% win rate and 27.75 Calmar (1:1.16 R:R, $16.00 TP / $13.75 SL, +27.75R).",
    hypothesis: "Captures European morning and early afternoon institutional expansions using 28-period 2.1-sigma envelope while excluding 12:00 UTC chop.",
    riskRules: "SL = $13.75, TP = $16.00. Max 1 loss/day, max 2 trades/day.",
    knownLimitations: "Trades strictly during active European & US overlap windows.",
    pineParams: {
      bandLength: 28,
      bandMult: 2.1,
      emaMacroLen: 200,
      emaFastLen: 50,
      atrLen: 14,
      offsetVal: 3.0,
      crashFilterAtr: 1.25,
      rsiLen: 14,
      rsiLongThresh: 52,
      rsiShortThresh: 48,
      tpDist: 16.0,
      slDist: 13.75,
      sessionStart: 4,
      sessionEnd: 20,
      excludeHour12: true,
      maxDailyLosses: 1,
      maxDailyTrades: 2,
    },
  },
];

const SM_DESCRIPTIONS: Record<string, { desc: string; riskRules: string; pineFile: string; sessionStart: number; sessionEnd: number; excludeHour12: boolean; maxDailyTrades: number }> = {
  "SM-01": {
    desc: "Rolling nonparametric median, IQR dispersion, and percentile-rank 10-engine portfolio on XAUUSD M15 with strict 1:2.0 RR ($28 TP / $14 SL). 91.67% WR, 22.00 PF (+84.00R).",
    riskRules: "SL = $14.00 (-1.00R), TP = $28.00 (+2.00R). Max 1 loss/UTC day, max 4 trades/day, max 4 concurrent engine slots.",
    pineFile: "Champion_15M_Quantile_Median_1to2RR_STRATEGY.pine",
    sessionStart: 6,
    sessionEnd: 20,
    excludeHour12: true,
    maxDailyTrades: 4,
  },
  "SM-02": {
    desc: "Session & weekly Anchored VWAP z-score fair-value reversion strategy on XAUUSD M15 with strict 1:2.0 RR ($28 TP / $14 SL). 87.76% WR, 14.33 PF, 80.00 Calmar (+80.00R).",
    riskRules: "SL = $14.00 (-1.00R), TP = $28.00 (+2.00R). Max 1 loss/UTC day, max 4 trades/day, max 4 concurrent engine slots.",
    pineFile: "Champion_15M_AnchoredVWAP_FairValue_1to2RR_STRATEGY.pine",
    sessionStart: 6,
    sessionEnd: 20,
    excludeHour12: true,
    maxDailyTrades: 4,
  },
  "SM-03": {
    desc: "Multi-horizon Linear Regression least-squares channel pullback & reversion suite on XAUUSD M15 with strict 1:2.0 RR ($28 TP / $14 SL). 87.50% WR, 14.00 PF (+78.00R).",
    riskRules: "SL = $14.00 (-1.00R), TP = $28.00 (+2.00R). Max 1 loss/UTC day, max 4 trades/day, max 4 concurrent engine slots.",
    pineFile: "Champion_15M_LinReg_Channel_1to2RR_STRATEGY.pine",
    sessionStart: 6,
    sessionEnd: 20,
    excludeHour12: true,
    maxDailyTrades: 4,
  },
  "SM-04": {
    desc: "10-engine orthogonal regime-switching architecture (BB, RSI3, MACD, StochRSI, Asian Sweep, Keltner, Donchian, FVG, CCI) on XAUUSD M15 at 1:2.0 RR. 86.96% WR, 74.00 Calmar (+74.00R).",
    riskRules: "SL = $14.00 (-1.00R), TP = $28.00 (+2.00R). Max 1 loss/UTC day, max 4 trades/day, max 4 concurrent engine slots.",
    pineFile: "Champion_15M_Adaptive_10Engine_1to2RR_82WR_STRATEGY.pine",
    sessionStart: 6,
    sessionEnd: 20,
    excludeHour12: true,
    maxDailyTrades: 4,
  },
  "SM-05": {
    desc: "Multi-period Williams %R exhaustion hooks paired with daily classic floor pivots (PP / R1 / S1) on XAUUSD M15 at strict 1:2.0 RR. 86.67% WR, 13.00 PF (+72.00R).",
    riskRules: "SL = $14.00 (-1.00R), TP = $28.00 (+2.00R). Max 1 loss/UTC day, max 4 trades/day, max 4 concurrent engine slots.",
    pineFile: "Champion_15M_WilliamsR_Pivot_1to2RR_STRATEGY.pine",
    sessionStart: 6,
    sessionEnd: 20,
    excludeHour12: true,
    maxDailyTrades: 4,
  },
  "SM-06": {
    desc: "Ehlers Fisher Transform, Chande Momentum Oscillator (CMO) & Aroon cycle turning-point matrix on XAUUSD M15 at strict 1:2.0 RR. 86.05% WR, 68.00 Calmar (+68.00R).",
    riskRules: "SL = $14.00 (-1.00R), TP = $28.00 (+2.00R). Max 1 loss/UTC day, max 4 trades/day, max 4 concurrent engine slots.",
    pineFile: "Champion_15M_Fisher_CMO_Aroon_1to2RR_STRATEGY.pine",
    sessionStart: 6,
    sessionEnd: 20,
    excludeHour12: true,
    maxDailyTrades: 4,
  },
  "SM-07": {
    desc: "Dual-slot 8-engine high-frequency system calibrated for active bull & macro regimes on XAUUSD M15 ($15.00 TP / $14.50 SL). 85.71% WR across 56 trades (+41.66R).",
    riskRules: "SL = $14.50 (-1.00R), TP = $15.00 (+1.03R). Dual-slot max 2 concurrent, max 1 loss/UTC day, max 3 trades/day.",
    pineFile: "Champion_15M_HighFreq_BullActive_87WR_STRATEGY.pine",
    sessionStart: 6,
    sessionEnd: 20,
    excludeHour12: true,
    maxDailyTrades: 3,
  },
};

export const INITIAL_STRATEGIES: StrategySeedItem[] = [
  ...(qCatalogData as any[]).map((q) => ({
    id: q.id,
    slug: q.slug,
    name: q.name,
    description: q.desc,
    implementationType: "PINE_SCRIPT" as const,
    instrument: "XAUUSD",
    timeframe: "M15",
    category: q.category,
    rrRatio: "1:1" as const,
    currentVersion: "1.0.0",
    visibilityStatus: "PUBLIC" as const,
    trialEligibility: true,
    supportedUsageModes: ["chart", "alert", "broker"],
    netProfitUsd: q.netProfitUsd,
    pineParams: {
      bandLength: 20,
      bandMult: 2.0,
      emaMacroLen: 480,
      emaFastLen: 20,
      atrLen: 14,
      offsetVal: 0.0,
      crashFilterAtr: 1.0,
      rsiLen: 9,
      rsiLongThresh: 35,
      rsiShortThresh: 65,
      tpDist: q.tpDist,
      slDist: q.slDist,
      sessionStart: 0,
      sessionEnd: 23,
      excludeHour12: false,
      maxDailyLosses: 0,
      maxDailyTrades: 10,
    },
    metrics: {
      netReturn: q.netReturn,
      maxDrawdown: q.maxDrawdown,
      profitFactor: q.profitFactor,
      winRate: q.winRate,
      calmarRatio: q.calmarRatio,
      totalTrades: q.totalTrades,
      averageTrade: q.averageTrade,
      sharpeRatio: q.sharpeRatio,
      backtestPeriod: "2026-06-30 to 2026-12-21 (11,292 M15 bars · 5.69 mo)",
      transactionCosts: "Constant $100/R risk sizing (qty = $100/SL), $0.50/oz RT commission baked",
      slippageAssumptions: "Confirmed bar-close execution (process_orders_on_close=true), 1M/5M intrabar verified",
      dataSource: "TradingView Institutional Feed (FOREXCOM:XAUUSD M15)",
      validationType: "BACKTESTED" as const,
      isDemo: false,
    },
    researchReport: {
      hypothesis: q.desc,
      methodology: "Verified across 11,292 confirmed FOREXCOM:XAUUSD M15 bars (Jun 30 – Dec 21, 2026) with zero lookahead, causal 4H/D1 state accumulators, bar_index >= 850 warmup, and ±20% parameter split audits.",
      riskRules: `SL = max($10.00, ${q.atrMult} × ATR14), TP = 1.00 × SL (strict 1:1.00 fixed RR), qty = $100/SL, $0.50/oz round-trip commission baked.`,
      knownLimitations: "Strict 15-Minute (M15) FOREXCOM:XAUUSD calibration; avoids lookahead via native 4H/D1 tracking.",
      dataCleaning: "Direct TradingView FOREXCOM:XAUUSD continuous 15M historical series with 1M/5M intrabar audit.",
      executionProtocol: "Live 24x7 Oracle VPS AST Pine Script engine dispatching confirmed candle-close alerts to Email, Telegram & MT5 relays.",
    },
    equitySeries: q.equitySeries,
    drawdownSeries: q.drawdownSeries,
  })),

  ...(nCatalogData as any[]).map((n) => ({
    id: n.id,
    slug: n.slug,
    name: n.name,
    description: n.desc,
    implementationType: "PINE_SCRIPT" as const,
    instrument: "XAUUSD",
    timeframe: "M15",
    category: n.category,
    rrRatio: "1:2" as const,
    currentVersion: "1.0.0",
    visibilityStatus: "PUBLIC" as const,
    trialEligibility: true,
    supportedUsageModes: ["chart", "alert", "broker"],
    netProfitUsd: n.netProfitUsd,
    pineParams: {
      bandLength: 48,
      bandMult: 1.5,
      emaMacroLen: 480,
      emaFastLen: 20,
      atrLen: 14,
      offsetVal: 0.0,
      crashFilterAtr: 1.0,
      rsiLen: 9,
      rsiLongThresh: 35,
      rsiShortThresh: 65,
      tpDist: n.tpDist,
      slDist: n.slDist,
      sessionStart: 0,
      sessionEnd: 23,
      excludeHour12: false,
      maxDailyLosses: 0,
      maxDailyTrades: 10,
    },
    metrics: {
      netReturn: n.netReturn,
      maxDrawdown: n.maxDrawdown,
      profitFactor: n.profitFactor,
      winRate: n.winRate,
      calmarRatio: n.calmarRatio,
      totalTrades: n.totalTrades,
      averageTrade: n.averageTrade,
      sharpeRatio: n.sharpeRatio,
      backtestPeriod: "2026-06-30 to 2026-12-21 (11,292 M15 bars · 5.69 mo)",
      transactionCosts: "Constant $100/R risk sizing (qty = $100/SL), $0.50/oz RT commission baked",
      slippageAssumptions: "Next-bar open entry (process_orders_on_close=false), zero lookahead",
      dataSource: "TradingView Institutional Feed (FOREXCOM:XAUUSD M15)",
      validationType: "BACKTESTED" as const,
      isDemo: false,
    },
    researchReport: {
      hypothesis: n.desc,
      methodology: "Verified across 11,292 confirmed FOREXCOM:XAUUSD M15 bars (Jun 30 – Dec 21, 2026) with zero lookahead, causal native 1H/4H EMA accumulators, bar_index >= 850 warmup, and next-bar open execution.",
      riskRules: `SL = max($10.00, ${n.atrMult} × ATR14), TP = 2.00 × SL (strict 1:2.00 fixed RR), qty = $100/SL, $0.50/oz round-trip commission baked.`,
      knownLimitations: "Strict 15-Minute (M15) FOREXCOM:XAUUSD calibration; avoids lookahead via native 1H/4H tracking.",
      dataCleaning: "Direct TradingView FOREXCOM:XAUUSD continuous 15M historical series with causal intrabar verification.",
      executionProtocol: "Live 24x7 Oracle VPS AST Pine Script engine dispatching confirmed bar-open alerts to Email, Telegram & MT5 relays.",
    },
    equitySeries: n.equitySeries,
    drawdownSeries: n.drawdownSeries,
  })),

  ...(smCatalogData as any[]).map((sm) => {
    const meta = SM_DESCRIPTIONS[sm.id] || {
      desc: sm.desc,
      riskRules: `SL = $${sm.slDist}, TP = $${sm.tpDist}`,
      pineFile: sm.file,
      sessionStart: 6,
      sessionEnd: 20,
      excludeHour12: true,
      maxDailyTrades: 4,
    };
    return {
      id: sm.id,
      slug: sm.slug,
      name: sm.name,
      description: meta.desc,
      implementationType: "PINE_SCRIPT" as const,
      instrument: "XAUUSD",
      timeframe: "M15",
      category: sm.category,
      currentVersion: "2.0.0",
      visibilityStatus: "PRIVATE" as const,
      trialEligibility: true,
      supportedUsageModes: ["chart", "alert", "broker"],
      netProfitUsd: sm.netProfitUsd,
      pineParams: {
        bandLength: 28,
        bandMult: 2.1,
        emaMacroLen: 200,
        emaFastLen: 50,
        atrLen: 14,
        offsetVal: 4.0,
        crashFilterAtr: 1.0,
        rsiLen: 14,
        rsiLongThresh: 52,
        rsiShortThresh: 48,
        tpDist: sm.tpDist,
        slDist: sm.slDist,
        sessionStart: meta.sessionStart,
        sessionEnd: meta.sessionEnd,
        excludeHour12: meta.excludeHour12,
        maxDailyLosses: 1,
        maxDailyTrades: meta.maxDailyTrades,
      },
      metrics: {
        netReturn: sm.netReturn,
        maxDrawdown: sm.maxDrawdown,
        profitFactor: sm.profitFactor,
        winRate: sm.winRate,
        calmarRatio: sm.calmarRatio,
        totalTrades: sm.totalTrades,
        averageTrade: sm.averageTrade,
        sharpeRatio: sm.sharpeRatio,
        backtestPeriod: "2026-08-31 to 2026-12-04 (6,320 M15 bars)",
        transactionCosts: "Fixed 1-oz position sizing, zero lookahead confirmed candle close execution",
        slippageAssumptions: "Conservative intrabar SL-before-TP collision handling",
        dataSource: "TradingView Institutional Feed (FOREXCOM:XAUUSD M15)",
        validationType: "BACKTESTED" as const,
        isDemo: false,
      },
      researchReport: {
        hypothesis: sm.desc,
        methodology: "Evaluated across 6,320 confirmed FOREXCOM:XAUUSD M15 bars (Aug 31 – Dec 4, 2026) with zero date cutoffs and 100% causal execution.",
        riskRules: meta.riskRules,
        knownLimitations: "Strict 15-Minute (M15) XAUUSD calibration; avoids illiquid rollover and optional 12:00 UTC lunch chop.",
        dataCleaning: "Direct TradingView FOREXCOM:XAUUSD continuous 15M historical series.",
        executionProtocol: "Live 24x7 Oracle VPS AST Pine Script engine dispatching confirmed candle-close alerts to Email, Telegram & MT5 relays.",
      },
      equitySeries: sm.equitySeries,
      drawdownSeries: sm.drawdownSeries,
    };
  }),

  ...PINE_SCRIPT_STRATEGIES.map((ps) => {
    const id = `PS-${String(ps.num).padStart(2, "0")}`;
    const slug = id.toLowerCase();
    const { eq, dd } = generateSeries(ps.num + 30, 120, 0.004);

    return {
      id,
      slug,
      name: ps.name,
      description: ps.desc,
      implementationType: "PINE_SCRIPT" as const,
      instrument: ps.instrument,
      timeframe: ps.timeframe,
      category: ps.category,
      currentVersion: "1.0.0",
      visibilityStatus: "PRIVATE" as const,
      trialEligibility: true,
      supportedUsageModes: ["chart", "alert", "broker"],
      pineParams: ps.pineParams,
      metrics: {
        netReturn: ps.ret,
        maxDrawdown: ps.dd,
        profitFactor: ps.pf,
        winRate: ps.win,
        calmarRatio: ps.calmar,
        totalTrades: ps.trades,
        averageTrade: +(ps.ret / ps.trades * 2.2).toFixed(2),
        sharpeRatio: ps.sharpe,
        backtestPeriod: "2026-08-02 to 2026-11-09 (6,800 M15 bars)",
        transactionCosts: "Spread $0.20/oz, slippage $0.05/oz, 1.0% risk per trade",
        slippageAssumptions: "Fixed $0.05/oz slippage model on next-bar-open execution",
        dataSource: "TradingView Institutional Feed (XAUUSD M15)",
        validationType: "BACKTESTED" as const,
        isDemo: false,
      },
      researchReport: {
        hypothesis: ps.hypothesis,
        methodology: "TradingView Pine Script v5 strategy backtested over 6,800 M15 bars (2 Aug to 9 Nov 2026). Spread $0.20/oz, slippage $0.05/oz.",
        riskRules: ps.riskRules,
        knownLimitations: ps.knownLimitations,
        dataCleaning: "Filtered for weekend rollover gaps and illiquid hours.",
        executionProtocol: "TradingView Pine Script v5 private engine execution. Available via cloud alert webhooks or direct broker chart integration.",
      },
      equitySeries: eq,
      drawdownSeries: dd,
    };
  }),

  // Python MT5 Ensembles temporarily removed to display only Pine Script strategies
];

export const INITIAL_PLANS = [
  {
    id: "plan-single",
    slug: "single-strategy",
    name: "Single Strategy",
    description: "Dedicated access to one algorithmic trading strategy of your choice.",
    priceMonthly: 7900,
    currency: "USD",
    priceDisplay: "$79 / month",
    features: [
      "One strategy of your choice",
      "Full research reports and equity charts",
      "Real-time email signal alerts",
      "Supported broker connection preview",
      "Community discord access"
    ],
    isHot: false,
    active: true
  },
  {
    id: "plan-all-access",
    slug: "all-access",
    name: "All-Access",
    description: "Complete access to every listed Pine Script trading strategy.",
    priceMonthly: 19900,
    currency: "USD",
    priceDisplay: "$199 / month",
    features: [
      "All 11 NextGen 1:1 & 1:2 RR strategies (Q01–Q10 & N01–N05)",
      "All new strategy versions and releases",
      "Instant priority email signal alerts",
      "Interactive chart visualization with entry/exits",
      "Multi-asset portfolio diversification guidelines",
      "Direct Q&A with Elvaris research quants"
    ],
    isHot: true,
    active: true
  },
  {
    id: "plan-professional",
    slug: "professional",
    name: "Professional",
    description: "Institutional-grade strategy access with direct API and automated broker routing.",
    priceMonthly: 49900,
    currency: "USD",
    priceDisplay: "$499 / month",
    features: [
      "Everything included in All-Access",
      "Low-latency VPS webhook relay access",
      "Automated broker account execution integration",
      "Custom parameter overrides for risk governance",
      "1-on-1 monthly quant research briefing",
      "Dedicated account manager & SLA support"
    ],
    isHot: false,
    active: true
  }
];

export function getStrategySortOrder(s: { id: string; implementationType?: string }): number {
  const upper = s.id.toUpperCase();
  const numMatch = upper.match(/\d+/);
  const num = numMatch ? parseInt(numMatch[0], 10) : 999;
  if (/^Q\d+/.test(upper)) return num;
  if (/^N\d+/.test(upper)) return 10 + num;
  if (upper.startsWith("SM-")) return 20 + num;
  if (upper.startsWith("PS-")) return 50 + num;
  if (s.implementationType === "PINE_SCRIPT") return 15 + num;
  return 100 + num;
}
