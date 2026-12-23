import type { Question } from "../../questions";
export type Attempt = {
  id: string;
  title: string;
  items: Question[];
  started: number;
  finished?: number;
  index: number;
  answers: Record<string, number>;
  penalty: boolean;
  deadline?: number;
  remaining?: number;
  score?: ReturnType<typeof score>;
};
export function outcome(q: Question, value: number | undefined) {
  if (q.answer.scoring === "removed") return "removed";
  if (q.answer.correct.includes(value ?? 0)) return "right";
  if (q.answer.scoring === "positive-only") return "excluded";
  return value ? "wrong" : "blank";
}
export function score(a: Pick<Attempt, "answers" | "items" | "penalty">) {
  const counts = { right: 0, wrong: 0, blank: 0, removed: 0, excluded: 0 };
  for (const q of a.items) counts[outcome(q, a.answers[q.id])]++;
  const total = counts.right + counts.wrong + counts.blank;
  return {
    ...counts,
    percent: total
      ? Math.round(
          ((counts.right * 3 - (a.penalty ? counts.wrong : 0)) * 1000) /
            (3 * total),
        ) / 10
      : null,
  };
}
export function finish(a: Attempt, now: number): Attempt {
  return { ...a, finished: Math.min(now, a.deadline ?? now), score: score(a) };
}
