"use client";
import { BugReport } from "./bug-report";
import { Button } from "@fluentui/react-components";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="content">
      <h1>بانک سوالات در دسترس نیست</h1>
      <p>اتصال به سرور برقرار نشد.</p>
      <Button appearance="primary" onClick={reset}>
        تلاش دوباره
      </Button>
      <BugReport screen="error" />
    </section>
  );
}
