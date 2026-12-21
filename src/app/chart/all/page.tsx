import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { AllStrategiesChart } from "@/components/chart/AllStrategiesChart";
import { parseRRGroupParam } from "@/lib/chart-groups";
import type { Metadata } from "next";

export const instant = false;

export const metadata: Metadata = {
  title: "All Strategies — Combined Live Chart | StratMarket by Elvaris Capital",
  description:
    "View all active StratMarket XAUUSD 15m strategies (All, 1:1 RR & 1:2 RR) overlaid on interactive combined live charts by Elvaris Capital.",
};

export default async function AllStrategiesChartPage({
  searchParams,
}: {
  searchParams?: Promise<{ rr?: string | string[]; group?: string | string[] }>;
}) {
  await connection();

  const user = await getSession();
  if (!user) {
    redirect("/signin?redirect=/chart/all");
  }

  const sp = searchParams ? await searchParams : {};
  const initialGroup = parseRRGroupParam(sp.rr ?? sp.group);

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

