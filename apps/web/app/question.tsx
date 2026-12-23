import katex from "katex";
import type { Question } from "../../questions";
export const fa = (n: number) => n.toLocaleString("fa-IR");
export const examYear = (q: Question) =>
  q.year.toLocaleString("fa-IR", { useGrouping: false });
export const reference = (q: Question) => `${fa(q.number)} (${examYear(q)})`;
export function QuestionText({ text }: { text: string }) {
  return text.split(/\$([^$]+)\$/g).map((part, i) =>
    i % 2 ? (
      <bdi
        dir="ltr"
        key={i}
        className="formula"
        dangerouslySetInnerHTML={{
          __html: katex.renderToString(part, {
            trust: false,
            throwOnError: false,
          }),
        }}
      />
    ) : (
      part
    ),
  );
}

export function keyLabel(answer: Question["answer"]) {
  if (answer.scoring === "removed") return "حذف شده";
  return (
    "گزینه " +
    answer.correct.map(fa).join(" یا ") +
    (answer.scoring === "positive-only" ? " (با تأثیر مثبت)" : "")
  );
}

export function Passage({ q }: { q: Question }) {
  if (!q.passage) return null;
  return (
    <div dir="auto" lang={q.language} className="passage">
      {q.passage}
    </div>
  );
}

export function Content({
  q,
  print = false,
  answer,
  choose,
}: {
  q: Question;
  print?: boolean;
  answer?: number;
  choose?: (value: number) => void;
}) {
  return (
    <div
      className="question"
      lang={q.language ?? "fa"}
      dir={q.language === "en" ? "ltr" : "rtl"}
    >
      <p>
        {print && <bdi dir="rtl">{reference(q)}. </bdi>}
        <QuestionText text={q.text} />
      </p>
      {q.figure && (
        <img className="diagram" src={q.figure.src} alt={q.figure.alt} />
      )}
      {q.code && <pre dir="ltr">{q.code}</pre>}
      {choose ? (
        <div className="exam-options">
          {q.options.map((o, i) => (
            <button
              type="button"
              key={i}
              aria-pressed={answer === i + 1}
              onClick={() => choose(i + 1)}
            >
              <span>{fa(i + 1)}</span>
              <bdi>
                <QuestionText text={o} />
              </bdi>
            </button>
          ))}
        </div>
      ) : (
        <ol>
          {q.options.map((o, i) => (
            <li key={i}>
              {!print && <small>{fa(i + 1)}</small>}
              <bdi>
                <QuestionText text={o} />
              </bdi>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
