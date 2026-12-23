import { notFound } from "next/navigation";
import type { Question, Results } from "../../../../questions";
import { Detail } from "./detail";
import { fa } from "../../question";
type Props = { params: Promise<{ id: string }> };
const api = (process.env.API_URL || "http://127.0.0.1:4000") + "/v1/questions";
async function question(id: string): Promise<Question> {
  if (!/^[a-z0-9-]+$/.test(id)) notFound();
  const response = await fetch(api + "/" + id, { cache: "no-store" });
  if (response.status === 404) notFound();
  if (!response.ok) throw Error("Question service unavailable");
  return response.json();
}
export async function generateMetadata({ params }: Props) {
  const q = await question((await params).id);
  return {
    title: `سوال ${fa(q.number)} · ${q.topic} · کنکور مهندسی کامپیوتر ${q.year.toLocaleString("fa-IR", { useGrouping: false })} | FreeKonkur`,
    description: q.text.slice(0, 160),
  };
}
async function find(params: URLSearchParams): Promise<Question[]> {
  const response = await fetch(api + "?" + params, { cache: "no-store" });
  if (!response.ok) throw Error("Question service unavailable");
  return ((await response.json()) as Results).items;
}
export default async function Page({ params }: Props) {
  const q = await question((await params).id);
  const nearby = new URLSearchParams({ year: String(q.year) });
  if (q.number > 1) nearby.append("number", String(q.number - 1));
  nearby.append("number", String(q.number + 1));
  const [neighbors, topics, subjects] = await Promise.all([
    find(nearby),
    find(new URLSearchParams({ topic: q.topic })),
    find(new URLSearchParams({ subject: q.subject })),
  ]);
  const related = [
    ...new Map(
      [...topics, ...subjects].map((item) => [item.id, item]),
    ).values(),
  ]
    .filter((item) => item.id !== q.id)
    .sort(
      (a, b) =>
        Number(b.topic === q.topic) - Number(a.topic === q.topic) ||
        Math.abs(a.number - q.number) - Math.abs(b.number - q.number),
    )
    .slice(0, 4);
  return (
    <Detail
      q={q}
      previous={neighbors.find((x) => x.number === q.number - 1)?.id}
      next={neighbors.find((x) => x.number === q.number + 1)?.id}
      related={related}
    />
  );
}
