import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { AllStrategiesChart } from "@/components/chart/AllStrategiesChart";
import type { Metadata } from "next";

export const instant = false;

export const metadata: Metadata = {
  title: "All Strategies — Combined Live Chart | StratMarket by Elvaris Capital",
  description:
    "View all active StratMarket XAUUSD 15m strategies overlaid on a single chart. Color-coded trade boxes with hover strategy identification. Live institutional chart by Elvaris Capital.",
};

export default async function AllStrategiesChartPage() {
  await connection();

  const user = await getSession();
  if (!user) {
    redirect("/signin?redirect=/chart/all");
  }

  const publicStrategies = (await db.getStrategies({ type: "Pine Script", includeDrafts: false }))
    .map((s) => ({ id: s.id, name: s.name }));

  return (
    <div className="chart-page-fullscreen">
      <AllStrategiesChart
        initialUser={{ id: user.id, name: user.name, email: user.email }}
        initialStrategies={publicStrategies}
      />
    </div>
  );
}

