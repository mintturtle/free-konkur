"use client";
import { useEffect, useState } from "react";
import { Button } from "@fluentui/react-components";
import { CheckmarkRegular, CopyRegular } from "@fluentui/react-icons";
import type { Question } from "../../questions";
import { fa, keyLabel, reference } from "./question";

function plainText(q: Question) {
  const key = q.answer.status === "final" ? "نهایی" : "اولیه";
  return [
    `سوال ${reference(q)}`,
    q.passage,
    q.text,
    q.figure?.alt,
    q.code,
    q.options.map((option, i) => `${fa(i + 1)}) ${option}`).join("\n"),
    `پاسخ ${key}: ${keyLabel(q.answer)}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function CopyQuestion({ q }: { q: Question }) {
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 2500);
    return () => clearTimeout(timer);
  }, [notice]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(plainText(q));
      setNotice("کپی شد");
    } catch {
      setNotice("کپی انجام نشد");
    }
  }

  return (
    <Button
      appearance="subtle"
      icon={notice === "کپی شد" ? <CheckmarkRegular /> : <CopyRegular />}
      onClick={copy}
      title="کپی متن سوال، گزینه‌ها و پاسخ"
    >
      <span aria-live="polite">{notice || "کپی سوال و پاسخ"}</span>
    </Button>
  );
}
