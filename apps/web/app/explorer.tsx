"use client";
import { BugReport } from "./bug-report";
import { Logo } from "./logo";
import { CopyQuestion } from "./copy-question";
import { useState, useEffect } from "react";
import {
  QuestionText,
  Content,
  Passage,
  keyLabel,
  fa,
  examYear,
  reference,
} from "./question";
import { Exams, type ExamSource } from "./exams";
import { useLibrary, edit } from "./library";
import {
  defaults,
  display,
  keys,
  labels,
  readSearch,
  searchParams,
  type SearchState,
} from "./search-state";
import { updateFilter, SearchFilters } from "./filters";
import { Actions } from "./actions";

import {
  Button,
  Card,
  SearchBox,
  Badge,
  makeStyles,
  mergeClasses,
  tokens,
  Dialog,
  DialogTrigger,
  DialogSurface,
  DialogBody,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@fluentui/react-components";
import {
  AddRegular,
  FilterRegular,
  CheckmarkRegular,
  DismissRegular,
  SelectAllOnRegular,
  ArrowLeftRegular,
  BookmarkRegular,
  BookmarkFilled,
  PrintRegular,
  HomeRegular,
  ClipboardTaskRegular,
  FolderRegular,
  TextBulletListRegular,
  ChevronDownRegular,
  ChevronUpRegular,
} from "@fluentui/react-icons";
import type { Question, Results } from "../../questions";

const useStyles = makeStyles({
  card: {
    padding: "24px",
    borderRadius: "14px",
    boxShadow: tokens.shadow2,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  side: {
    width: "100%",
    justifyContent: "start",
    padding: "13px",
    fontSize: "15px",
    fontWeight: 500,
  },
  active: {
    backgroundColor: tokens.colorBrandBackground2,
    color: tokens.colorBrandForeground1,
    boxShadow: "inset -3px 0 var(--colorBrandStroke1)",
  },
  search: {
    flexGrow: 1,
    maxWidth: "none",
    border: "none",
    backgroundColor: "transparent",
  },
  action: {
    backgroundColor: tokens.colorBrandBackground2,
    color: tokens.colorBrandForeground1,
  },
});
function Item({
  remember,
  q,
  expanded,
  toggle,
  saved,
  bookmark,
}: {
  remember: () => void;
  q: Question;
  expanded: boolean;
  toggle: () => void;
  saved: boolean;
  bookmark: () => void;
}) {
  const css = useStyles();
  const [show, setShow] = useState(false);
  if (!expanded)
    return (
      <button className="compact" aria-expanded={false} onClick={toggle}>
        <strong>{fa(q.number)}</strong>
        <small>{examYear(q)}</small>
        <span dir={q.language === "en" ? "ltr" : "rtl"}>
          <QuestionText text={q.text.split("\n")[0]} />
        </span>
      </button>
    );
  return (
    <Card className={css.card}>
      <header>
        <button
          className="collapse"
          aria-expanded={true}
          onClick={toggle}
          aria-label="بستن سوال"
        >
          سوال {fa(q.number)}
        </button>
        <Badge appearance="outline">{examYear(q)}</Badge>
        <Badge appearance="tint" color="brand" size="large">
          {q.subject}
        </Badge>
        <Badge appearance="tint" color="brand" size="large">
          {q.topic}
        </Badge>
        {q.tags?.map((tag) => (
          <Badge key={tag} appearance="outline">
            {tag}
          </Badge>
        ))}
        <Button
          appearance="subtle"
          aria-label="نشان کردن"
          aria-pressed={saved}
          onClick={bookmark}
          icon={saved ? <BookmarkFilled /> : <BookmarkRegular />}
        />
      </header>
      <Passage q={q} />
      <Content q={q} />
      <footer>
        <Button
          className={css.action}
          onClick={() => setShow(!show)}
          aria-expanded={show}
          iconPosition="after"
          icon={show ? <ChevronUpRegular /> : <ChevronDownRegular />}
        >
          {show ? "بستن پاسخ" : "نمایش پاسخ"}
        </Button>
        <CopyQuestion key={q.id} q={q} />
        {show && (
          <span>
            کلید {q.answer.status === "preliminary" ? "اولیه" : "نهایی"} ·{" "}
            {keyLabel(q.answer)}
          </span>
        )}
        <a
          className="question-link"
          href={"/questions/" + q.id}
          onClick={remember}
        >
          صفحه سوال
        </a>
      </footer>
    </Card>
  );
}
export function Explorer({
  start,
  initial,
  variation,
  shared,
}: {
  start: SearchState;
  initial: Results;
  variation: "a" | "b" | "c";
  shared?: string[];
}) {
  const css = useStyles();
  const [result, setResult] = useState(initial);
  const [query, setQuery] = useState(start.term);
  const [term, setTerm] = useState(start.term);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState(start.filters);
  const [draft, setDraft] = useState(start.filters);
  const { topic, year, number, subject } = filters;
  const pending = keys.some(
    (k) =>
      draft[k].length !== filters[k].length ||
      draft[k].some((v) => !filters[k].includes(v)),
  );
  const hasFilters = keys.some((k) => draft[k].length > 0);
  const constrained = !!(
    year.length ||
    topic.length ||
    number.length ||
    subject.length
  );
  const { lists, failure } = useLibrary();
  const [collectionsOpen, setCollectionsOpen] = useState<boolean>();
  const expanded = collectionsOpen ?? lists.length > 1;
  const [current, setCurrent] = useState(shared ? "shared" : "");
  const active = lists.find((l) => l.id === current);
  const ids = lists[0].ids;
  const [picked, setPicked] = useState<Question[]>([]);
  const [selecting, setSelecting] = useState(false);
  const [busy, setBusy] = useState(false);
  const collectionView =
    !!current && !selecting && !term && !constrained && !busy;
  const target =
    collectionView &&
    result.items.map((q) => q.id).join(",") ===
      (active?.ids ?? shared)?.join(",")
      ? result.items
      : [];
  function togglePick(q: Question) {
    setPicked((old) =>
      old.some((x) => x.id === q.id)
        ? old.filter((x) => x.id !== q.id)
        : [...old, q],
    );
  }
  const all =
    result.items.length > 0 &&
    result.items.every((q) => picked.some((x) => x.id === q.id));
  const clear = () => {
    setPicked([]);
    setSelecting(false);
  };
  const [error, setError] = useState("");

  const [page, setPage] = useState(start.page);
  const [full, setFull] = useState(false);
  const [open, setOpen] = useState<string | null>(initial.items[0]?.id);
  const selected =
    current === "shared"
      ? shared?.join(",")
      : current
        ? (active?.ids ?? []).join(",")
        : undefined;
  const [exam, setExam] = useState<ExamSource | null>(null);
  function remember() {
    window.history.replaceState(
      {
        ...window.history.state,
        workspace: { picked, selecting, open, full, current },
      },
      "",
    );
  }
  function navigate(next: SearchState, scope = current) {
    const params = searchParams(next);
    const url = new URL(location.href);
    for (const key of ["design", ...(scope === "shared" ? ["share"] : [])]) {
      const v = url.searchParams.get(key);
      if (v) params.set(key, v);
    }
    url.search = params.toString();
    if (url.href !== location.href || scope !== current)
      window.history.pushState({ scope }, "", url);
  }
  function goToPage(next: number) {
    navigate({ term, filters, page: next });
    setPage(next);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    const saved = history.state?.workspace;
    if (saved) {
      setPicked(saved.picked);
      setSelecting(saved.selecting);
      setFull(saved.full);
      setOpen(saved.open);
      setCurrent(saved.current);
    }
    function restore() {
      const params = new URLSearchParams(location.search);
      const state = readSearch(params);
      setExam(null);
      setTerm(state.term);
      setQuery(state.term);
      setDraft(state.filters);
      setFilters(state.filters);
      setPage(state.page);
      setCurrent(params.has("share") ? "shared" : (history.state?.scope ?? ""));
      setError("");
    }
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  useEffect(() => {
    const params = searchParams({ term, filters, page });
    if (
      params.toString() === searchParams(start).toString() &&
      selected === shared?.join(",")
    ) {
      setResult(initial);
      setOpen(history.state?.workspace?.open ?? initial.items[0]?.id);
      setBusy(false);
      return;
    }
    const controller = new AbortController();
    if (selected !== undefined) params.set("ids", selected);
    setBusy(true);
    fetch("/v1/questions?" + params, { signal: controller.signal })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const res: Results = await r.json();
        if (controller.signal.aborted) return;
        setResult(res);
        setOpen(res.items[0]?.id);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setResult({ ...initial, items: [], total: 0 });
          setError("دریافت سوالات انجام نشد. دوباره تلاش کنید.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [term, filters, selected, initial, page, shared, start]);
  async function bookmark(id: string) {
    try {
      await edit("bookmarks", (old) =>
        old.includes(id) ? old.filter((x) => x !== id) : [...old, id],
      );
    } catch {
      setError("ذخیره نشان انجام نشد.");
    }
  }
  function reset(id = "") {
    setFilters(defaults);
    setFilterOpen(false);
    setPage(1);
    clear();
    setCurrent(id);
    navigate({ term: "", filters: defaults, page: 1 }, id);
    setQuery("");
    setTerm("");
    setDraft(defaults);
    setError("");
    setOpen(initial.items[0]?.id);
  }
  if (exam) return <Exams source={exam} close={() => setExam(null)} />;
  function nav(active: boolean) {
    return mergeClasses(css.side, active && css.active);
  }
  return (
    <>
      <main>
        <aside>
          <button dir="ltr" className="logo" onClick={() => reset()}>
            <Logo />
          </button>
          <nav>
            <Button
              className={nav(!current)}
              appearance="transparent"
              icon={<HomeRegular />}
              onClick={() => reset()}
            >
              بانک سوالات
            </Button>
            <Button
              className={nav(current === "bookmarks")}
              appearance="transparent"
              icon={<BookmarkRegular />}
              onClick={() => reset("bookmarks")}
            >
              نشان‌شده‌ها{" "}
              <Badge color="brand" appearance="tint">
                {fa(ids.length)}
              </Badge>
            </Button>
            <Button
              className={nav(!expanded && !!active && current !== "bookmarks")}
              appearance="transparent"
              icon={<FolderRegular />}
              aria-expanded={expanded}
              aria-controls="my-collections"
              onClick={() => setCollectionsOpen(!expanded)}
            >
              مجموعه‌های من
              <Badge color="brand" appearance="tint">
                {fa(lists.length - 1)}
              </Badge>
            </Button>

            <section id="my-collections" className="topics" hidden={!expanded}>
              {lists.length === 1 && (
                <p>برای ساخت مجموعه، از «انتخاب گروهی» استفاده کنید.</p>
              )}
              {lists.slice(1).map((l) => (
                <Button
                  key={l.id}
                  appearance="transparent"
                  className={nav(l.id === current)}
                  onClick={() => reset(l.id)}
                >
                  {l.name} <Badge>{fa(l.ids.length)}</Badge>
                </Button>
              ))}
            </section>
            <Button
              className={nav(false)}
              appearance="transparent"
              icon={<ClipboardTaskRegular />}
              onClick={() => setExam({})}
            >
              آزمون‌ها
            </Button>
          </nav>
        </aside>
        <section
          className={`content variant-${variation} ${selecting ? "selecting" : ""}`}
        >
          <div className="report-row">
            <div className="crumb">کارشناسی ارشد　 /　 مهندسی کامپیوتر</div>
            <BugReport screen="bank" />
          </div>
          <h1>
            {current === "shared"
              ? "مجموعه اشتراکی"
              : (active?.name ?? "بانک سوالات کنکور")}
          </h1>
          <form
            id="question-search"
            onSubmit={(e) => {
              e.preventDefault();
              setError("");
              setPage(1);
              navigate({ term: query.trim(), filters: draft, page: 1 });
              setTerm(query.trim());
              setFilters(draft);
            }}
          >
            <SearchBox
              className={css.search}
              size="large"
              maxLength={200}
              placeholder={
                draft.field.length
                  ? "جستجو در " +
                    draft.field.map((v) => display("field", v)).join("، ") +
                    "…"
                  : "جستجو در متن سوال، درس یا مبحث…"
              }
              aria-label="جستجو"
              value={query}
              onChange={(_, d) => setQuery(d.value)}
            />
            <Button
              type="button"
              className="filter-toggle"
              aria-expanded={filterOpen}
              appearance={filterOpen ? "secondary" : "subtle"}
              icon={<FilterRegular />}
              onClick={() => setFilterOpen(!filterOpen)}
            >
              فیلترها
            </Button>
            <Button
              size="large"
              appearance="primary"
              icon={<ArrowLeftRegular />}
              iconPosition="after"
              type="submit"
            >
              {pending ? "اعمال و جستجو" : "جستجو"}
            </Button>
          </form>
          {filterOpen && (
            <SearchFilters
              facets={initial.facets}
              numbers={initial.numbers}
              value={draft}
              change={setDraft}
            />
          )}
          {(hasFilters || pending || query.trim() !== term) && (
            <div className="filter-summary">
              {(pending || query.trim() !== term) && (
                <span role="status">تغییرات هنوز اعمال نشده‌اند</span>
              )}
              {keys.map((key) =>
                draft[key].map((item) => (
                  <button
                    className="filter-chip"
                    key={key + ":" + item}
                    aria-label={"حذف " + labels[key] + " " + display(key, item)}
                    onClick={() =>
                      setDraft(
                        updateFilter(
                          initial.facets,
                          draft,
                          key,
                          draft[key].filter((v) => v !== item),
                        ),
                      )
                    }
                  >
                    {key === "year"
                      ? "سال "
                      : key === "number"
                        ? "شماره "
                        : key === "field"
                          ? "جستجو در "
                          : ""}
                    {display(key, item)}
                    <DismissRegular />
                  </button>
                )),
              )}
              {hasFilters && (
                <Button
                  size="small"
                  appearance="subtle"
                  icon={<DismissRegular />}
                  onClick={() => setDraft(defaults)}
                >
                  پاک کردن فیلترها
                </Button>
              )}
            </div>
          )}
          <div className="bar">
            <h2 aria-live="polite">
              {busy
                ? "در حال جستجو…"
                : (subject.join("، ") || "همه سوالات") +
                  " · " +
                  fa(result.total)}
            </h2>
            <div className="view-buttons">
              {!selecting && (
                <Button
                  title="برای ذخیره، خروجی گرفتن یا اشتراک‌گذاری، یک یا چند سوال را انتخاب کنید."
                  appearance={variation === "c" ? "primary" : "outline"}
                  disabled={busy || !result.items.length}
                  icon={<SelectAllOnRegular />}
                  onClick={() => setSelecting(true)}
                >
                  انتخاب گروهی
                </Button>
              )}
              <Button
                appearance="subtle"
                icon={<TextBulletListRegular />}
                onClick={() => {
                  setFull(!full);
                  setOpen(null);
                }}
              >
                {full ? "نمای فشرده" : "نمای کامل"}
              </Button>
            </div>
          </div>
          <div className="workspace">
            <div className="selection" hidden={!selecting && !collectionView}>
              {selecting && (
                <div className="pick-head">
                  <strong aria-live="polite">
                    {fa(picked.length)} سوال انتخاب شد
                  </strong>
                  <Button
                    appearance="subtle"
                    disabled={busy || !result.items.length}
                    onClick={() =>
                      setPicked(
                        all
                          ? picked.filter(
                              (x) => !result.items.some((q) => q.id === x.id),
                            )
                          : [
                              ...picked,
                              ...result.items.filter(
                                (q) => !picked.some((x) => x.id === q.id),
                              ),
                            ],
                      )
                    }
                  >
                    {all
                      ? "لغو انتخاب صفحه"
                      : current
                        ? "انتخاب همه"
                        : "انتخاب صفحه"}
                  </Button>
                </div>
              )}
              {(selecting || collectionView) && (
                <Button
                  icon={<ClipboardTaskRegular />}
                  disabled={!(selecting ? picked : target).length}
                  onClick={() =>
                    setExam({
                      title: selecting
                        ? "آزمون انتخابی"
                        : (active?.name ?? "مجموعه اشتراکی"),
                      items: selecting ? picked : target,
                    })
                  }
                >
                  ساخت آزمون
                </Button>
              )}
              <Actions
                items={selecting ? picked : target}
                lists={lists}
                active={active}
                picked={selecting}
                clear={clear}
                open={reset}
              />
              {selecting && (
                <>
                  {" "}
                  <Button
                    appearance="subtle"
                    icon={<DismissRegular />}
                    onClick={clear}
                  >
                    لغو
                  </Button>
                </>
              )}
              {collectionView && (
                <>
                  <Dialog>
                    <DialogTrigger disableButtonEnhancement>
                      <Button
                        icon={<PrintRegular />}
                        disabled={busy || !target.length}
                      >
                        چاپ
                      </Button>
                    </DialogTrigger>
                    <DialogSurface dir="rtl" className="print-dialog">
                      <DialogBody>
                        <DialogTitle>چاپ یا ذخیره به‌صورت PDF</DialogTitle>
                        <DialogContent>
                          {fa(target.length)} سوال مجموعه همراه با کلید پاسخ چاپ
                          می‌شود. برای دریافت PDF در پنجره چاپ، گزینه{" "}
                          <bdi>Save as PDF</bdi> را انتخاب کنید.
                        </DialogContent>
                        <DialogActions>
                          <DialogTrigger disableButtonEnhancement>
                            <Button>انصراف</Button>
                          </DialogTrigger>
                          <Button
                            appearance="primary"
                            onClick={() => window.print()}
                          >
                            ادامه چاپ
                          </Button>
                        </DialogActions>
                      </DialogBody>
                    </DialogSurface>
                  </Dialog>
                </>
              )}
            </div>
            <div className="question-list">
              {(error || failure) && <p role="alert">{error || failure}</p>}
              {!result.items.length && !busy && (
                <div className="empty">
                  {active && !active.ids.length
                    ? "این مجموعه خالی است."
                    : "سوالی پیدا نشد."}{" "}
                  <Button onClick={() => reset()}>نمایش همه سوالات</Button>
                </div>
              )}
              <div className="results">
                {result.items.map((q) => (
                  <div className="question-row" key={q.id}>
                    {selecting && (
                      <button
                        className="pick"
                        aria-label={"انتخاب سوال " + fa(q.number)}
                        aria-description={"سال " + examYear(q)}
                        aria-pressed={picked.some((x) => x.id === q.id)}
                        onClick={() => togglePick(q)}
                      >
                        {picked.some((x) => x.id === q.id) ? (
                          variation === "c" ? (
                            fa(picked.findIndex((x) => x.id === q.id) + 1)
                          ) : (
                            <CheckmarkRegular />
                          )
                        ) : (
                          <AddRegular />
                        )}
                      </button>
                    )}
                    <Item
                      remember={remember}
                      key={q.id}
                      q={q}
                      saved={ids.includes(q.id)}
                      bookmark={() => bookmark(q.id)}
                      expanded={full || open === q.id}
                      toggle={() => {
                        setFull(false);
                        setOpen(open === q.id || full ? null : q.id);
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>{" "}
          {!current && (result.total > 20 || page > 1) && (
            <div className="bar">
              <Button
                disabled={busy || page === 1}
                onClick={() => {
                  goToPage(page - 1);
                }}
              >
                قبلی
              </Button>
              <div className="pages">
                {Array.from(
                  { length: Math.ceil(result.total / 20) },
                  (_, i) => i + 1,
                )
                  .filter(
                    (n) =>
                      n === 1 ||
                      n === Math.ceil(result.total / 20) ||
                      Math.abs(n - page) <= 2,
                  )
                  .map((n) => (
                    <Button
                      key={n}
                      size="small"
                      aria-current={page === n ? "page" : undefined}
                      appearance={page === n ? "primary" : "subtle"}
                      onClick={() => {
                        goToPage(n);
                      }}
                    >
                      {fa(n)}
                    </Button>
                  ))}
              </div>
              <Button
                disabled={busy || page * 20 >= result.total}
                onClick={() => {
                  goToPage(page + 1);
                }}
              >
                بعدی
              </Button>
            </div>
          )}
        </section>
      </main>
      {collectionView && (
        <div className="paper">
          <h2>FreeKonkur · مهندسی کامپیوتر</h2>
          {target.map((q, i) => (
            <section key={q.id}>
              {target[i - 1]?.passageId !== q.passageId && <Passage q={q} />}
              <article>
                <Content q={q} print />
              </article>
            </section>
          ))}
          <section className="print-key">
            <h3>
              {target.every((q) => q.answer.status === "final")
                ? "کلید نهایی"
                : "کلید پاسخ"}
            </h3>
            {target.map((q) => (
              <span key={q.id}>
                {reference(q)} ← {keyLabel(q.answer)}　
              </span>
            ))}
          </section>
        </div>
      )}
    </>
  );
}
