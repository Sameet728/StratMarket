import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { AllStrategiesChart } from "@/components/chart/AllStrategiesChart";
import { parseRRGroupParam } from "@/lib/chart-groups";
import type { Metadata } from "next";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ group: string }>;
}): Promise<Metadata> {
  const { group } = await params;
  const parsed = parseRRGroupParam(group);
  const label =
    parsed === "1:1"
      ? "1:1 RR Strategies (Q01–Q10)"
      : parsed === "1:2"
      ? "1:2 RR Strategies (N01–N05)"
      : "All Strategies (11 Active)";
  return {
    title: `${label} — Combined Live Chart | StratMarket by Elvaris Capital`,
    description: `Interactive combined XAUUSD 15m candlestick chart showing ${label} with real-time trade boxes and risk zones.`,
  };
}

export default async function GroupedStrategiesChartPage({
  params,
}: {
  params: Promise<{ group: string }>;
}) {
  await connection();
  const { group } = await params;
  const initialGroup = parseRRGroupParam(group);

  const user = await getSession();
  if (!user) {
    redirect(`/signin?redirect=/chart/all/${encodeURIComponent(group)}`);
  }

  const publicStrategies = (await db.getStrategies({ type: "Pine Script", includeDrafts: false }))
    .map((s) => ({
      id: s.id,
      name: s.name,
      rrRatio: s.rrRatio || (s.id.toUpperCase().startsWith("N") ? ("1:2" as const) : ("1:1" as const)),
    }));

  return (
    <div className="chart-page-fullscreen">
      <AllStrategiesChart
        initialUser={{ id: user.id, name: user.name, email: user.email }}
        initialStrategies={publicStrategies}
        initialGroup={initialGroup}
      />
    </div>
  );
}
