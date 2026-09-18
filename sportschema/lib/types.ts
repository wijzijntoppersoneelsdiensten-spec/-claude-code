export type Exercise = {
  id: string;
  name: string;
  uses_weight: boolean;
  weight_step: number;
};

export type WorkoutDay = {
  id: string;
  name: string;
  sort_order: number;
};

export type DayExercise = {
  id: string;
  day_id: string;
  exercise_id: string;
  sort_order: number;
  target_sets: number;
  rep_min: number;
  rep_max: number;
};

export type Session = {
  id: string;
  day_id: string;
  date: string;
  notes: string | null;
  completed_at: string | null;
};

export type SetLog = {
  id: string;
  session_id: string;
  exercise_id: string;
  set_number: number;
  weight: number | null;
  reps: number | null;
};

/** Eén oefening zoals die op het trainingsscherm staat. */
export type OefeningInSchema = DayExercise & { exercise: Exercise };
