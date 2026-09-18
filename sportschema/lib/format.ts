/** 62.5 -> "62,5" en 60 -> "60". Nederlandse komma, geen overbodige nul. */
export function kg(waarde: number | null | undefined): string {
  if (waarde === null || waarde === undefined) return "";
  return waarde.toFixed(1).replace(/\.0$/, "").replace(".", ",");
}

/** "60 kg 9/9/9", of "9/9/9" bij oefeningen zonder gewicht. */
export function setsSamenvatting(
  sets: { weight: number | null; reps: number | null }[],
  gebruiktGewicht: boolean,
): string {
  const gedaan = sets.filter((s) => s.reps !== null && s.reps !== undefined);
  if (gedaan.length === 0) return "";

  const reps = gedaan.map((s) => s.reps).join("/");
  if (!gebruiktGewicht) return reps;

  const gewichten = [...new Set(gedaan.map((s) => s.weight))];
  if (gewichten.length === 1 && gewichten[0] !== null) {
    return `${kg(gewichten[0])} kg ${reps}`;
  }
  // Wisselende gewichten: per set tonen.
  return gedaan.map((s) => `${kg(s.weight)}×${s.reps}`).join(" ");
}

const datumKort = new Intl.DateTimeFormat("nl-NL", {
  day: "numeric",
  month: "short",
});

export function datum(isoDatum: string): string {
  return datumKort.format(new Date(`${isoDatum}T12:00:00`));
}

/** "vandaag", "gisteren", "5 dagen geleden". */
export function geleden(isoDatum: string): string {
  const dag = 24 * 60 * 60 * 1000;
  const toen = new Date(`${isoDatum}T12:00:00`).getTime();
  const nu = new Date().setHours(12, 0, 0, 0);
  const dagen = Math.round((nu - toen) / dag);

  if (dagen <= 0) return "vandaag";
  if (dagen === 1) return "gisteren";
  if (dagen < 14) return `${dagen} dagen geleden`;
  return `${Math.floor(dagen / 7)} weken geleden`;
}
