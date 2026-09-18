"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import NumberInput from "@/components/number-input";
import type { Exercise } from "@/lib/types";

/** Naam, wel/geen gewicht en de stapgrootte van de plus- en min-knop. */
export default function OefeningInstellingen({
  oefening,
}: {
  oefening: Exercise;
}) {
  const [naam, setNaam] = useState(oefening.name);
  const [stap, setStap] = useState(String(oefening.weight_step).replace(".", ","));
  const [metGewicht, setMetGewicht] = useState(oefening.uses_weight);
  const [fout, setFout] = useState<string | null>(null);

  async function opslaan(velden: Record<string, unknown>) {
    const supabase = createClient();
    const { error } = await supabase
      .from("exercises")
      .update(velden)
      .eq("id", oefening.id);
    setFout(error ? "Opslaan lukte niet. Probeer het nog eens." : null);
  }

  return (
    <li className="border-t border-clay/70 px-4 py-3 first:border-t-0">
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-40 flex-1 text-xs text-ink/60">
          naam
          <input
            value={naam}
            onChange={(e) => setNaam(e.target.value)}
            onBlur={() =>
              naam.trim() && naam !== oefening.name
                ? opslaan({ name: naam.trim() })
                : setNaam(oefening.name)
            }
            aria-label={`Naam van ${oefening.name}`}
            className="min-h-12 w-full rounded-lg border border-clay bg-card px-3 text-base"
          />
        </label>

        <label className="w-20 text-xs text-ink/60">
          stap kg
          <NumberInput
            label={`Stapgrootte in kg voor ${oefening.name}`}
            value={stap}
            decimaal
            onChange={setStap}
            onBlur={() => {
              const getal = parseFloat(stap.replace(",", "."));
              if (!Number.isFinite(getal) || getal <= 0) {
                setStap(String(oefening.weight_step).replace(".", ","));
                setFout("Stapgrootte moet groter zijn dan 0.");
                return;
              }
              opslaan({ weight_step: getal });
            }}
            className={metGewicht ? "" : "opacity-40"}
          />
        </label>

        <label className="flex min-h-12 items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={metGewicht}
            onChange={(e) => {
              setMetGewicht(e.target.checked);
              opslaan({ uses_weight: e.target.checked });
            }}
            className="size-5 accent-[#A6401F]"
          />
          met gewicht
        </label>
      </div>
      {fout ? <p className="mt-2 text-sm text-rust">{fout}</p> : null}
    </li>
  );
}
