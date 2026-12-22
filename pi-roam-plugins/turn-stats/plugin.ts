import { plugin } from "@earendil-works/pi-roam/v1";
import type { TurnMetrics } from "./stats.ts";

export const turnstats = plugin("crpier.turnstats");
export type TurnStats = TurnMetrics & { lastEntry: number };
export const TurnStatsEntry = turnstats.entry<TurnStats>("summary");
