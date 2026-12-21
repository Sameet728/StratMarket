export type RRGroupMode = "all" | "1:1" | "1:2";

export function parseRRGroupParam(raw?: string | string[]): RRGroupMode {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (!val) return "all";
  let decoded = val;
  try {
    decoded = decodeURIComponent(val);
  } catch {
    decoded = val;
  }
  const norm = decoded.trim().toLowerCase();
  if (norm === "1:1" || norm === "1-1" || norm === "1_1" || norm === "11" || norm === "q") return "1:1";
  if (norm === "1:2" || norm === "1-2" || norm === "1_2" || norm === "12" || norm === "n") return "1:2";
  return "all";
}

export function getStrategyRR(s: { id: string; rrRatio?: "1:1" | "1:2" }): "1:1" | "1:2" {
  return s.rrRatio || (s.id.toUpperCase().startsWith("N") ? "1:2" : "1:1");
}
