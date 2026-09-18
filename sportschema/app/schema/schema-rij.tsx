"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import NumberInput from "@/components/number-input";
import type { OefeningInSchema } from "@/lib/types";

/** Eén regel in het schema: sets en rep-range, direct aanpasbaar. */
export default function SchemaRij({
  regel,
  knoppen,
}: {
  regel: OefeningInSchema;
  knoppen: React.ReactNode;
}) {
  const [sets, setSets] = useState(String(regel.target_sets));
  const [min, setMin] = useState(String(regel.rep_min));
  const [max, setMax] = useState(String(regel.rep_max));
  const [fout, setFout] = useState<string | null>(null);

  async function opslaan(veld: "target_sets" | "rep_min" | "rep_max", ruw: string) {
    const getal = parseInt(ruw, 10);
    if (!Number.isFinite(getal) || getal < 1) {
      setFout("Vul een getal van 1 of hoger in.");
      return;
    }
    setFout(null);
    const supabase = createClient();
    const { error } = await supabase
      .from("day_exercises")
      .update({ [veld]: getal })
      .eq("id", regel.id);
    if (error) setFout("Opslaan lukte niet. Controleer je verbinding.");
  }

  return (
    <li className="border-t border-clay/70 px-4 py-3 first:border-t-0">
      <div className="flex items-center justify-between gap-3">
        <Link
          href={`/oefening/${regel.exercise_id}`}
          className="font-display font-medium underline decoration-clay underline-offset-4"
        >
          {regel.exercise.name}
        </Link>
        <div className="flex shrink-0 items-center gap-1">{knoppen}</div>
      </div>

      <div className="mt-2 flex items-end gap-2">
        <label className="w-16 text-xs text-ink/60">
          sets
          <NumberInput
            label={`Aantal sets voor ${regel.exercise.name}`}
            value={sets}
            onChange={setSets}
            onBlur={() => opslaan("target_sets", sets)}
          />
        </label>
        <label className="w-16 text-xs text-ink/60">
          reps van
          <NumberInput
            label={`Minimum reps voor ${regel.exercise.name}`}
            value={min}
            onChange={setMin}
            onBlur={() => opslaan("rep_min", min)}
          />
        </label>
        <label className="w-16 text-xs text-ink/60">
          tot
          <NumberInput
            label={`Maximum reps voor ${regel.exercise.name}`}
            value={max}
            onChange={setMax}
            onBlur={() => opslaan("rep_max", max)}
          />
        </label>
      </div>

      {fout ? <p className="mt-2 text-sm text-rust">{fout}</p> : null}
    </li>
  );
}
