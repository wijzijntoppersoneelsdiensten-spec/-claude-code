"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/** Sluit de training af. Hij blijft leesbaar in de geschiedenis. */
export async function rondAf(formData: FormData) {
  const sessionId = String(formData.get("session_id"));
  const supabase = await createClient();

  const { error } = await supabase
    .from("sessions")
    .update({ completed_at: new Date().toISOString() })
    .eq("id", sessionId);

  if (error) {
    throw new Error("Afronden lukte niet. Controleer je verbinding en probeer het nog eens.");
  }
  revalidatePath("/");
  redirect("/");
}

/** Gooit een lege of foutieve training weg. */
export async function verwijderTraining(formData: FormData) {
  const sessionId = String(formData.get("session_id"));
  const supabase = await createClient();

  const { error } = await supabase.from("sessions").delete().eq("id", sessionId);
  if (error) throw new Error("Verwijderen lukte niet. Probeer het nog eens.");

  revalidatePath("/");
  redirect("/");
}
