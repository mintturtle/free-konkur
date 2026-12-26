"use client";
import { BugReport } from "../../bug-report";
import { Logo } from "../../logo";
import { CopyQuestion } from "../../copy-question";
import { useState } from "react";
import { Button, Badge } from "@fluentui/react-components";
import {
  BookmarkRegular,
  BookmarkFilled,
  ArrowRightRegular,
  ArrowLeftRegular,
} from "@fluentui/react-icons";
import { Actions } from "../../actions";
import { useLibrary, edit } from "../../library";
import {
  fa,
  reference,
  examYear,
  Passage,
  Content,
  keyLabel,
  QuestionText,
} from "../../question";
import type { Question } from "../../../../questions";

export function Detail({
  q,
  previous,
  next,
  related,
}: {
  q: Question;
  previous?: string;
  next?: string;
  related: Question[];
}) {
  const { lists, failure } = useLibrary();
  const saved = lists[0].ids.includes(q.id);
  const [notice, setNotice] = useState("");
  const [show, setShow] = useState(false);
  async function bookmark() {
    try {
      await edit("bookmarks", (ids) =>
        ids.includes(q.id) ? ids.filter((id) => id !== q.id) : [...ids, q.id],
      );
      setNotice("");
    } catch {
      setNotice("ذخیره نشان انجام نشد.");
    }
  }
  return (
    <div className="detail">
      <div className="detail-top">
        <a href="/" className="logo" dir="ltr">
          <Logo />
        </a>
        <a href="/">بانک سوالات</a>
        <BugReport screen={q.id} />
      </div>
      <div className="crumb">
        کارشناسی ارشد · مهندسی کامپیوتر ·{" "}
        <a href={"/?year=" + q.year}>کنکور {examYear(q)}</a>
      </div>
      <h1>
        سوال {fa(q.number)} · {q.topic}
      </h1>
      <div className="detail-grid">
        <div>
          <article className="exam-box results">
            <header>
              <a href={"/?subject=" + encodeURIComponent(q.subject)}>
                {q.subject}
              </a>
              <a href={"/?topic=" + encodeURIComponent(q.topic)}>{q.topic}</a>
              {q.tags?.map((tag) => (
                <Badge key={tag} appearance="outline">
                  {tag}
                </Badge>
              ))}
              <Button
                appearance="subtle"
                aria-label="نشان کردن"
                aria-pressed={saved}
                icon={saved ? <BookmarkFilled /> : <BookmarkRegular />}
                onClick={bookmark}
              />
            </header>
            <Passage q={q} />
            <Content q={q} />
            <footer>
              <Button aria-expanded={show} onClick={() => setShow(!show)}>
                {show ? "بستن پاسخ" : "نمایش پاسخ"}
              </Button>
              <CopyQuestion key={q.id} q={q} />
              <span hidden={!show}>
                کلید {q.answer.status === "final" ? "نهایی" : "اولیه"} ·{" "}
                {keyLabel(q.answer)}
              </span>
            </footer>
          </article>
          <div className="detail-navigation">
            {previous && (
              <a rel="prev" href={"/questions/" + previous}>
                <ArrowRightRegular />
                سوال قبلی
              </a>
            )}
            {next && (
              <a rel="next" href={"/questions/" + next}>
                سوال بعدی
                <ArrowLeftRegular />
              </a>
            )}
          </div>
        </div>
        <div className="detail-side">
          <section className="exam-box">
            <Actions
              permalink={"/questions/" + q.id}
              picked
              items={[q]}
              lists={lists}
              clear={() => setNotice("")}
              open={() => setNotice("سوال در مجموعه ذخیره شد.")}
            />
            <a href={"/v1/questions/" + q.id} dir="ltr">
              JSON
            </a>
            {(failure || notice) && (
              <div role="status">{failure || notice}</div>
            )}
          </section>
          {related.length > 0 && (
            <section className="exam-box">
              <h2>سوالات مرتبط</h2>
              {related.map((item) => (
                <a
                  className="related-link"
                  key={item.id}
                  href={"/questions/" + item.id}
                >
                  <strong>
                    سوال {reference(item)} · {item.topic}
                  </strong>
                  <span dir="auto">
                    <QuestionText text={item.text.split("\n")[0]} />
                  </span>
                </a>
              ))}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
