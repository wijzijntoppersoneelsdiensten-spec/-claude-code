"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Opent de training van een dag: ga verder met een openstaande training,
 * of begin een nieuwe voor vandaag.
 */
export async function startTraining(formData: FormData) {
  const dayId = String(formData.get("day_id"));
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: open } = await supabase
    .from("sessions")
    .select("id")
    .eq("day_id", dayId)
    .is("completed_at", null)
    .order("date", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (open) redirect(`/training/${open.id}`);

  const { data: nieuw, error } = await supabase
    .from("sessions")
    .insert({ user_id: user.id, day_id: dayId })
    .select("id")
    .single();

  if (error || !nieuw) {
    throw new Error(
      "De training kon niet worden gestart. Controleer je verbinding en probeer het opnieuw.",
    );
  }

  redirect(`/training/${nieuw.id}`);
}
