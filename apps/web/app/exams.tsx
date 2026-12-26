import { CopyQuestion } from "./copy-question";
import { BugReport } from "./bug-report";
import { useEffect, useState } from "react";
import {
  Button,
  Checkbox,
  Input,
  Switch,
  Select,
} from "@fluentui/react-components";
import {
  ArrowRightRegular,
  PauseRegular,
  PlayRegular,
} from "@fluentui/react-icons";
import { examCatalog } from "../../exam-catalog";
import type { Question } from "../../questions";
import { Content, Passage, fa, reference, keyLabel } from "./question";
import { attempts } from "./library";
import { finish, outcome, type Attempt } from "./exam-model";
export type ExamSource =
  { title: string; items: Question[] } | { title?: never; items?: never };
const sheetSize = 20;
const labels = {
  right: "درست",
  wrong: "نادرست",
  blank: "سفید",
  removed: "حذف شده",
  excluded: "بدون تأثیر",
};
const percent = (a: Attempt) =>
  a.score?.percent == null ? "بدون نمره" : fa(a.score.percent) + "٪";
const date = (ms: number) =>
  new Date(ms).toLocaleString("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short",
  });
function clock(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((v) => fa(v).padStart(2, "۰"))
    .join(":");
}
async function fullExam({ year, count }: (typeof examCatalog)[number]) {
  const ids = Array.from({ length: count }, (_, i) => `ce-${year}-${i + 1}`);
  const r = await fetch("/v1/questions?ids=" + ids.join(","));
  if (!r.ok) throw Error();
  const { items }: { items: Question[] } = await r.json();
  if (items.length !== ids.length || items.some((q, i) => q.id !== ids[i]))
    throw Error();
  return items;
}
export function Exams({
  source,
  close,
}: {
  source: ExamSource;
  close: () => void;
}) {
  const [year, setYear] = useState(examCatalog[0].year);
  const exam = examCatalog.find((item) => item.year === year)!;
  const title =
    source.title ??
    "مهندسی کامپیوتر " + year.toLocaleString("fa-IR", { useGrouping: false });
  const [history, setHistory] = useState<Attempt[]>([]);
  const [attempt, setAttempt] = useState<Attempt>();
  const [custom, setCustom] = useState(!!source.items);
  const [minutes, setMinutes] = useState("");
  const [penalty, setPenalty] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sheetStart, setSheetStart] = useState<number>();
  const [confirm, setConfirm] = useState(false);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [attempt?.id, attempt?.finished, attempt?.remaining]);
  const deadline = attempt?.finished ? undefined : attempt?.deadline;
  useEffect(() => {
    if (attempt) return;
    attempts.db
      .transaction("rw", attempts, async () => {
        const rows = await attempts.orderBy("started").reverse().toArray();
        for (const a of rows)
          if (!a.finished && a.deadline && a.deadline <= Date.now()) {
            Object.assign(a, finish(a, a.deadline));
            await attempts.put(a);
          }
        return rows;
      })
      .then(setHistory)
      .catch(() => setError("خواندن سوابق آزمون ممکن نیست."));
  }, [attempt]);
  async function save(next: Attempt) {
    setError("");
    setBusy(true);
    try {
      await attempts.put(next);
      setNow(Date.now());
      setAttempt(next);
      setSheetStart(undefined);
      setConfirm(false);
    } catch {
      setError("ذخیره آزمون انجام نشد. فضای مرورگر را بررسی کنید.");
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (!deadline) return;
    function tick() {
      setNow(Date.now());
    }
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [deadline]);
  const expired = !!deadline && now >= deadline;
  useEffect(() => {
    if (expired && attempt && !busy && !error) void save(finish(attempt, now));
  }, [expired, attempt, busy, error, now]);
  async function start() {
    setBusy(true);
    try {
      const items = source.items ?? (await fullExam(exam));
      const started = Date.now();
      const duration = custom ? Number(minutes) : exam.minutes;
      await save({
        id: crypto.randomUUID(),
        title,
        items,
        index: 0,
        answers: {},
        started,
        deadline: duration ? started + duration * 60000 : undefined,
        penalty: !custom || penalty,
      });
    } catch {
      setBusy(false);
      setError("بارگیری آزمون کامل نشد. دوباره تلاش کنید.");
    }
  }
  const back = (
    <Button
      appearance="outline"
      disabled={busy}
      icon={<ArrowRightRegular />}
      onClick={close}
    >
      بازگشت به سوالات
    </Button>
  );
  const warning = error && <div role="alert">{error}</div>;
  if (!attempt)
    return (
      <div className="exam">
        <div className="report-row">
          {back}
          <BugReport screen="exam" />
        </div>
        <h1>{source.items ? "ساخت آزمون" : "آزمون‌ها"}</h1>
        <div className="exam-grid">
          <section className="exam-box">
            <div className="crumb">
              {fa(source.items?.length ?? exam.count)} سوال
            </div>
            <h2>{title}</h2>
            {!source.items && (
              <Select
                aria-label="سال آزمون"
                value={String(year)}
                disabled={busy}
                onChange={(_, d) => setYear(Number(d.value))}
              >
                {examCatalog.map(({ year: y }) => (
                  <option value={y} key={y}>
                    {y.toLocaleString("fa-IR", { useGrouping: false })}
                  </option>
                ))}
              </Select>
            )}
            {!source.items && (
              <Switch
                checked={custom}
                onChange={(_, d) => setCustom(d.checked)}
                label="تنظیمات دلخواه"
              />
            )}
            {custom ? (
              <>
                <label htmlFor="minutes">زمان آزمون به دقیقه</label>
                <Input
                  id="minutes"
                  type="number"
                  min={1}
                  max={1440}
                  placeholder="خالی بگذارید تا زمان آزاد باشد"
                  value={minutes}
                  onChange={(_, d) => setMinutes(d.value)}
                />
                <Checkbox
                  label="نمره منفی برای پاسخ اشتباه"
                  checked={penalty}
                  onChange={(_, d) => setPenalty(!!d.checked)}
                />
              </>
            ) : (
              <strong>
                شبیه‌سازی کنکور · {fa(exam.minutes)} دقیقه · با نمره منفی
              </strong>
            )}
            <div className="crumb">
              {(!custom || penalty) &&
                "هر سه پاسخ اشتباه، امتیاز یک پاسخ درست را کم می‌کند. "}
              می‌توانید آزمون را متوقف کنید و بعداً ادامه دهید.
            </div>
            <Button
              appearance="primary"
              size="large"
              icon={<PlayRegular />}
              disabled={
                busy ||
                !!(
                  custom &&
                  minutes &&
                  (!Number.isInteger(+minutes) ||
                    +minutes < 1 ||
                    +minutes > 1440)
                )
              }
              onClick={start}
            >
              شروع آزمون
            </Button>
            {warning}
          </section>
          <section className="exam-box">
            <h2>آزمون‌های من</h2>
            <div className="crumb">
              پاسخ‌ها و نتایج در همین مرورگر ذخیره می‌شوند.
            </div>
            {!history.length && <div>هنوز آزمونی شروع نکرده‌اید.</div>}
            {history.map((a) => (
              <div className="attempt" key={a.id}>
                <div>
                  <strong>{a.title}</strong>
                  <div className="crumb">
                    {date(a.started)} · {fa(a.items.length)} سوال
                  </div>
                </div>
                <Button
                  disabled={busy}
                  onClick={() => {
                    setNow(Date.now());
                    setAttempt(a);
                    setError("");
                  }}
                >
                  {a.finished ? "مرور · " + percent(a) : "ادامه آزمون"}
                </Button>
              </div>
            ))}
          </section>
        </div>
      </div>
    );
  const a = attempt;
  const startIndex = sheetStart ?? Math.floor(a.index / sheetSize) * sheetSize;
  const q = a.items[a.index];
  const paused = a.remaining !== undefined;
  const count = Object.keys(a.answers).length;
  const result = a.score;
  function change(patch: Partial<Attempt>) {
    if (busy) return;
    const t = Date.now();
    if (a.finished) {
      setAttempt({ ...a, index: patch.index ?? a.index });
      return;
    }
    if (a.deadline && a.deadline <= t) {
      void save(finish(a, t));
      return;
    }
    void save({ ...a, ...patch });
  }
  function jump(index: number) {
    setSheetStart(undefined);
    change({ index });
    window.scrollTo(0, 0);
  }
  function choose(value: number) {
    const answers = { ...a.answers };
    if (!value) delete answers[q.id];
    else answers[q.id] = value;
    change({ answers });
  }
  return (
    <div className="exam">
      <div className="exam-top">
        {result || paused ? (
          <div className="exam-nav">
            {back}
            <Button
              disabled={busy}
              appearance="subtle"
              onClick={() => {
                setSheetStart(undefined);
                setAttempt(undefined);
              }}
            >
              آزمون‌های من
            </Button>
          </div>
        ) : (
          <Button
            icon={<PauseRegular />}
            disabled={busy}
            onClick={() =>
              change({
                remaining: a.deadline ? a.deadline - Date.now() : 0,
                deadline: undefined,
              })
            }
          >
            توقف آزمون
          </Button>
        )}
        <strong>{a.title}</strong>
        <BugReport screen="exam" />
        {result ? (
          <strong>درصد تمرینی · {percent(a)}</strong>
        ) : (
          <bdi dir="ltr">
            {deadline
              ? clock(deadline - now)
              : paused
                ? "متوقف شده"
                : "زمان آزاد"}
          </bdi>
        )}
      </div>
      {warning}
      {paused ? (
        <section className="exam-box">
          <h2>آزمون متوقف شد</h2>
          <div>{fa(count)} پاسخ ثبت شده است.</div>
          <Button
            appearance="primary"
            disabled={busy}
            onClick={() =>
              change({
                deadline: a.remaining ? Date.now() + a.remaining : undefined,
                remaining: undefined,
              })
            }
          >
            ادامه آزمون
          </Button>
        </section>
      ) : (
        <div className="exam-grid running">
          <section className="exam-box">
            {result && (
              <div className="report">
                <strong>
                  {fa(result.right)} درست · {fa(result.wrong)} نادرست ·{" "}
                  {fa(result.blank)} سفید
                </strong>
                <div>
                  {fa(result.removed)} حذف شده · {fa(result.excluded)} بدون
                  تأثیر · {a.penalty ? "با نمره منفی" : "بدون نمره منفی"}
                </div>
                <div>پایان آزمون · {date(a.finished!)}</div>
              </div>
            )}
            <div className="exam-top">
              <h2>
                سوال {fa(a.index + 1)} از {fa(a.items.length)}
              </h2>
              <span>
                {q.subject} · شماره اصلی {reference(q)}
              </span>
            </div>
            <Passage q={q} />
            <Content
              q={q}
              answer={a.answers[q.id]}
              choose={result ? undefined : choose}
            />
            {result ? (
              <div className="report">
                {labels[outcome(q, a.answers[q.id])]} · پاسخ شما{" "}
                {a.answers[q.id] ? fa(a.answers[q.id]) : "—"} · کلید پاسخ{" "}
                {keyLabel(q.answer)}
                <CopyQuestion key={q.id} q={q} />
              </div>
            ) : (
              <Button
                appearance="subtle"
                disabled={busy || !a.answers[q.id]}
                onClick={() => choose(0)}
              >
                پاک کردن پاسخ
              </Button>
            )}
            <div className="exam-top">
              <Button
                disabled={busy || !a.index}
                onClick={() => jump(a.index - 1)}
              >
                قبلی
              </Button>
              <Button
                appearance="primary"
                disabled={busy || a.index === a.items.length - 1}
                onClick={() => jump(a.index + 1)}
              >
                بعدی
              </Button>
            </div>
          </section>
          <section className="exam-box sheet">
            <h2>پاسخ‌برگ</h2>
            <div>
              {fa(count)} پاسخ از {fa(a.items.length)} سوال
            </div>
            {!result &&
              (confirm ? (
                <>
                  <strong>
                    {fa(a.items.length - count)} سوال بی‌پاسخ است. آزمون پایان
                    یابد؟
                  </strong>
                  <Button
                    disabled={busy}
                    appearance="primary"
                    onClick={() => save(finish(a, Date.now()))}
                  >
                    ثبت نهایی
                  </Button>
                  <Button onClick={() => setConfirm(false)}>انصراف</Button>
                </>
              ) : (
                <Button disabled={busy} onClick={() => setConfirm(true)}>
                  پایان آزمون
                </Button>
              ))}
            {a.items.length > sheetSize && (
              <Select
                aria-label="بازه سوالات پاسخ‌برگ"
                value={String(startIndex)}
                onChange={(_, d) => setSheetStart(Number(d.value))}
              >
                {Array.from(
                  { length: Math.ceil(a.items.length / sheetSize) },
                  (_, n) => {
                    const first = n * sheetSize;
                    return (
                      <option value={first} key={first}>
                        سوال {fa(first + 1)} تا{" "}
                        {fa(Math.min(first + sheetSize, a.items.length))}
                      </option>
                    );
                  },
                )}
              </Select>
            )}
            <div className="sheet-buttons">
              {a.items
                .slice(startIndex, startIndex + sheetSize)
                .map((item, offset) => {
                  const i = startIndex + offset;
                  return (
                    <button
                      key={item.id}
                      aria-label={
                        "سوال " +
                        fa(i + 1) +
                        (result
                          ? " " + labels[outcome(item, a.answers[item.id])]
                          : "")
                      }
                      aria-current={i === a.index}
                      data-state={
                        result
                          ? outcome(item, a.answers[item.id])
                          : a.answers[item.id]
                            ? "answered"
                            : "blank"
                      }
                      onClick={() => jump(i)}
                    >
                      {fa(i + 1)}
                      <span>
                        {a.answers[item.id] ? fa(a.answers[item.id]) : "–"}
                      </span>
                    </button>
                  );
                })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
