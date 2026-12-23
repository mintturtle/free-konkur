import type { Question } from "../../questions";
export async function download(
  items: Question[],
  format: "json" | "csv" | "xlsx",
) {
  const header = [
    "id",
    "year",
    "number",
    "subject",
    "topic",
    "text",
    "passage",
    "code",
    "figure",
    "option1",
    "option2",
    "option3",
    "option4",
    "answer",
    "status",
    "scoring",
  ];
  const rows = items.map((q) => [
    q.id,
    q.year,
    q.number,
    q.subject,
    q.topic,
    q.text,
    q.passage ?? "",
    q.code ?? "",
    q.figure?.src ?? "",
    ...q.options,
    q.answer.correct.join(";"),
    q.answer.status,
    q.answer.scoring ?? "standard",
  ]);
  let blob: Blob;
  if (format === "json")
    blob = new Blob([JSON.stringify(items, null, 2)], {
      type: "application/json",
    });
  else if (format === "csv") {
    const csv = [header, ...rows]
      .map((row) =>
        row
          .map((value) => {
            const v = String(value).replaceAll('"', '""');
            return '"' + (/^\s*[=+@-]/.test(v) ? "'" : "") + v + '"';
          })
          .join(","),
      )
      .join("\r\n");
    blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" });
  } else {
    const { default: write } = await import("write-excel-file/browser");
    blob = await write(
      [
        header.map((value) => ({ value, fontWeight: "bold" as const })),
        ...rows,
      ],
      {
        rightToLeft: true,
        columns: header.map((_, i) => ({ width: i >= 5 && i <= 12 ? 42 : 19 })),
      },
    ).toBlob();
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "FreeKonkur." + format;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
