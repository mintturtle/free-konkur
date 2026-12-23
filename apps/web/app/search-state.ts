export const labels = {
  field: "جستجو در",
  year: "سال آزمون",
  subject: "درس",
  topic: "مبحث",
  number: "شماره سوال",
};
export const placeholders = {
  field: "همه بخش‌ها",
  year: "همه سال‌ها",
  subject: "همه درس‌ها",
  topic: "همه مباحث",
  number: "همه شماره‌ها",
};
export type FilterKey = keyof typeof labels;
export type Filters = Record<FilterKey, string[]>;
export const keys = Object.keys(labels) as FilterKey[];
export const defaults: Filters = {
  field: [],
  year: [],
  subject: [],
  topic: [],
  number: [],
};
export const fields: Record<string, string> = {
  text: "متن سوال",
  options: "گزینه‌ها",
  subject: "درس",
  topic: "مبحث",
  tags: "برچسب‌ها",
};
export function display(key: FilterKey, v: string) {
  if (key === "field") return fields[v];
  if (key === "year" || key === "number")
    return Number(v).toLocaleString("fa-IR", { useGrouping: false });
  return v;
}
export type SearchState = { term: string; filters: Filters; page: number };
export function readSearch(params: URLSearchParams): SearchState {
  const filters: Filters = { ...defaults };
  for (const key of keys) {
    filters[key] = [...new Set(params.getAll(key))]
      .filter((v) => {
        if (key === "field") return Object.hasOwn(fields, v);
        if (key === "year" || key === "number") return /^[1-9]\d{0,4}$/.test(v);
        return !!v && v.length <= (key === "topic" ? 200 : 100);
      })
      .slice(0, key === "year" ? 100 : 200);
  }
  const page = Number(params.get("page"));
  return {
    term: (params.get("q") ?? "").trim().slice(0, 200),
    filters,
    page: Number.isInteger(page) && page >= 1 && page <= 100000 ? page : 1,
  };
}
export function searchParams({ term, filters, page }: SearchState) {
  const params = new URLSearchParams();
  if (term) params.set("q", term);
  for (const key of keys)
    for (const value of filters[key]) params.append(key, value);
  if (page > 1) params.set("page", String(page));
  return params;
}
