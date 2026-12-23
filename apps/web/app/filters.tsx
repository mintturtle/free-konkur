import { useState } from "react";
import { placeholders } from "./search-state";
import { Combobox, Option } from "@fluentui/react-components";
import type { Results } from "../../questions";

import {
  keys,
  labels,
  display,
  fields,
  type FilterKey,
  type Filters,
} from "./search-state";
function normalize(value: string) {
  return value
    .toLowerCase()
    .replace(/ك/g, "ک")
    .replace(/[يى]/g, "ی")
    .replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) % 16))
    .replace(/[\s\u200c\u064b-\u065f]/g, "");
}
function Picker({
  name,
  items,
  value,
  select,
}: {
  name: FilterKey;
  items: string[];
  value: string[];
  select: (values: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const term = normalize(typed);
  const matches = items.filter((item) =>
    normalize(display(name, item)).includes(term),
  );
  return (
    <div className="filter-field">
      <span>{labels[name]}</span>
      <Combobox
        multiselect
        positioning={{ autoSize: false, fallbackPositions: ["above-start"] }}
        listbox={{ className: "filter-options" }}
        aria-label={labels[name]}
        open={open}
        placeholder={
          value.length
            ? open
              ? "جستجو…"
              : value.map((v) => display(name, v)).join("، ")
            : placeholders[name]
        }
        value={typed}
        selectedOptions={value}
        onChange={(e) => {
          setTyped(e.target.value);
          setOpen(true);
        }}
        onOpenChange={(_, d) => {
          setOpen(d.open);
          if (!d.open) setTyped("");
        }}
        onOptionSelect={(_, d) => {
          select(d.selectedOptions);
          setTyped("");
          setOpen(false);
        }}
      >
        {matches.map((item) => (
          <Option key={item} value={item} text={display(name, item)}>
            {display(name, item)}
          </Option>
        ))}
        {!matches.length && <Option disabled>موردی پیدا نشد</Option>}
      </Combobox>
    </div>
  );
}
function available(facets: Results["facets"], value: Filters) {
  return facets.filter(
    (f) => !value.year.length || value.year.includes(String(f.year)),
  );
}
export function updateFilter(
  facets: Results["facets"],
  value: Filters,
  key: FilterKey,
  items: string[],
) {
  const next = { ...value, [key]: items };
  const rows = available(facets, next);
  if (key === "year")
    next.subject = next.subject.filter((s) =>
      rows.some((f) => f.subject === s),
    );
  if (key === "year" || key === "subject")
    next.topic = next.topic.filter((t) =>
      rows.some(
        (f) =>
          f.topic === t &&
          (!next.subject.length || next.subject.includes(f.subject)),
      ),
    );
  return next;
}
export function SearchFilters({
  facets,
  numbers,
  value,
  change,
}: {
  facets: Results["facets"];
  numbers: number[];
  value: Filters;
  change: (next: Filters) => void;
}) {
  const rows = available(facets, value);
  const sorted = (items: string[]) =>
    [...new Set(items)].sort((a, b) => a.localeCompare(b, "fa"));
  const options = {
    field: Object.keys(fields),
    year: [...new Set(facets.map((f) => f.year))]
      .sort((a, b) => b - a)
      .map(String),
    subject: sorted(rows.map((f) => f.subject)),
    topic: sorted(
      rows
        .filter(
          (f) => !value.subject.length || value.subject.includes(f.subject),
        )
        .map((f) => f.topic),
    ),
    number: numbers.map(String),
  };
  return (
    <section className="search-filters" aria-label="فیلترهای جستجو">
      {keys.map((key) => (
        <Picker
          key={key}
          name={key}
          items={options[key]}
          value={value[key]}
          select={(items) => change(updateFilter(facets, value, key, items))}
        />
      ))}
    </section>
  );
}
