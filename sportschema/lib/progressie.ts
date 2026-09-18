import { kg } from "./format";
import type { Exercise } from "./types";

export type VorigeKeer = {
  date: string;
  sets: { set_number: number; weight: number | null; reps: number | null }[];
};

/**
 * Haalde je vorige keer op elke set de bovenkant van de rep-range?
 * Dan stelt de app een zwaarder gewicht voor. Verhogen doe je zelf.
 */
export function progressieHint(
  vorige: VorigeKeer | null,
  repMax: number,
  targetSets: number,
  oefening: Exercise,
): string | null {
  if (!vorige) return null;

  const gedaan = vorige.sets.filter((s) => s.reps !== null);
  if (gedaan.length < targetSets) return null;
  if (!gedaan.every((s) => (s.reps ?? 0) >= repMax)) return null;

  if (!oefening.uses_weight) {
    return `Alle sets op ${repMax}. Doe er een set bij.`;
  }

  const gewichten = [...new Set(gedaan.map((s) => s.weight))];
  if (gewichten.length !== 1 || gewichten[0] === null) {
    return `Alle sets op ${repMax}. Tijd om te verzwaren.`;
  }

  return `Alle sets op ${repMax}. Probeer ${kg(gewichten[0] + Number(oefening.weight_step))} kg.`;
}
