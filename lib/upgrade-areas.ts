import {
  Armchair,
  Car,
  CircleDot,
  Disc3,
  Flag,
  Lightbulb,
  Lock,
  MoreHorizontal,
  Mountain,
  Paintbrush,
  RefreshCw,
  Settings,
  Snowflake,
  Volume2,
  Waves,
  Wind,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import type { ApiVehicleMod } from "./api";

/**
 * The areas a build sheet is divided into.
 *
 * ── WHY THIS IS A COPY ──────────────────────────────────────────────
 *
 * The same sixteen as upgrade_areas.dart in the app, in the same
 * order, with the same aliases. mod_type is free text and the app has
 * been storing a different list into it for years - "Exterior",
 * "Performance / ECU", "Electronics" - so rows filed under retired
 * words are real and have to render under the name their owner chose
 * rather than vanish into Other.
 *
 * Nothing here rewrites anything: a stored word is mapped for display
 * only, which is exactly what the app does.
 */
const AREAS: { label: string; icon: LucideIcon }[] = [
  { label: "Engine", icon: Settings },
  { label: "Tuning & ECU", icon: Zap },
  { label: "Intake & cooling", icon: Snowflake },
  { label: "Exhaust", icon: Wind },
  { label: "Drivetrain & transmission", icon: RefreshCw },
  { label: "Suspension", icon: Waves },
  { label: "Brakes", icon: Disc3 },
  { label: "Wheels & tyres", icon: CircleDot },
  { label: "Bodywork & aero", icon: Car },
  { label: "Paint, wrap & protection", icon: Paintbrush },
  { label: "Lighting", icon: Lightbulb },
  { label: "Interior", icon: Armchair },
  { label: "Audio & tech", icon: Volume2 },
  { label: "Safety & track", icon: Flag },
  { label: "Security", icon: Lock },
  { label: "Off-road & utility", icon: Mountain },
];

const OTHER = { label: "Other", icon: MoreHorizontal };

/** A stored mod_type under the name the app now uses for it. */
function canonical(type: string): string {
  const trimmed = type.trim();

  switch (trimmed.toLowerCase()) {
    case "wheels & tyres":
    case "wheels and tyres":
      return "Wheels & tyres";
    case "electronics":
    case "audio & tech":
      return "Audio & tech";
    case "performance / ecu":
    case "performance/ecu":
    case "tuning & ecu":
      return "Tuning & ECU";
    case "exterior":
    case "bodywork & aero":
      return "Bodywork & aero";
    default:
      return trimmed;
  }
}

/** The canonical area of an upgrade. Never empty. */
export function modArea(mod: ApiVehicleMod): string {
  const raw = String(mod.mod_type ?? "").trim();
  return raw === "" ? OTHER.label : canonical(raw);
}

/** Its icon, or Other's for a word this app no longer offers. */
export function modIcon(mod: ApiVehicleMod): LucideIcon {
  const wanted = modArea(mod).toLowerCase();
  return AREAS.find((a) => a.label.toLowerCase() === wanted)?.icon ?? OTHER.icon;
}

/** What it is called, falling back to its area. */
export function modTitle(mod: ApiVehicleMod): string {
  const title = String(mod.title ?? "").trim();
  return title === "" ? modArea(mod) : title;
}

/** "Engine", or "Engine · Stage 2 with a bigger intercooler". */
export function modSubtitle(mod: ApiVehicleMod): string {
  const area = modArea(mod);
  const description = String(mod.description ?? "")
    .replace(/\s+/g, " ")
    .trim();

  return description === "" ? area : `${area} · ${description}`;
}

/** "+45 bhp", or null where nobody claimed anything. */
export function modBhp(mod: ApiVehicleMod): string | null {
  const raw = mod.bhp_gain;
  if (raw === null || raw === undefined || raw === "") return null;

  const bhp = typeof raw === "number" ? raw : Number(String(raw).trim());
  if (!Number.isFinite(bhp) || bhp === 0) return null;

  return bhp > 0 ? `+${bhp} bhp` : `${bhp} bhp`;
}

/**
 * Upgrades in the order the areas are offered, then anything filed
 * under a retired word, alphabetically.
 *
 * Grouped only to be flattened, as in the app: insertion order
 * scatters the three exhaust parts through the list, and an area's
 * icon repeating three times in a row is what makes it scannable.
 */
export function orderedMods(mods: ApiVehicleMod[]): ApiVehicleMod[] {
  const rank = (mod: ApiVehicleMod) => {
    const wanted = modArea(mod).toLowerCase();
    const at = AREAS.findIndex((a) => a.label.toLowerCase() === wanted);
    return at === -1 ? AREAS.length : at;
  };

  return [...mods].sort((a, b) => {
    const byArea = rank(a) - rank(b);
    if (byArea !== 0) return byArea;

    return modArea(a).localeCompare(modArea(b));
  });
}
