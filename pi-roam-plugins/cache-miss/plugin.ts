import { plugin } from "@earendil-works/pi-roam/v1";
import type { Miss } from "./detection.ts";

export const cachemiss = plugin("crpier.cachemiss");
export const CacheWarning = cachemiss.entry<Miss>("warning");
