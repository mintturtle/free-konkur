"use client";
import { useEffect, useRef, useState } from "react";
import {
  Button,
  Dialog,
  DialogSurface,
  DialogTitle,
  DialogBody,
  DialogContent,
  DialogActions,
  Textarea,
  Field,
} from "@fluentui/react-components";
import {
  BugRegular,
  AttachRegular,
  ClipboardPasteRegular,
} from "@fluentui/react-icons";

type Screenshot = { contentType: string; data: string };
const formats = ["image/png", "image/jpeg", "image/webp"];
const limits = "حداکثر ۳ تصویر با حجم کل ۵ مگابایت";
function read(file: Blob): Promise<Screenshot> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("خواندن تصویر ممکن نشد."));
    reader.onload = () =>
      resolve({
        contentType: file.type,
        data: String(reader.result).split(",")[1],
      });
    reader.readAsDataURL(file);
  });
}

export function BugReport({ screen }: { screen: string }) {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [text, setText] = useState("");
  const [images, setImages] = useState<Screenshot[]>([]);
  const [busy, setBusy] = useState<"reading" | "sending" | null>(null);
  const [error, setError] = useState("");
  const [online, setOnline] = useState<boolean>();
  const editor = useRef<HTMLTextAreaElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const pending = useRef<string | null>(null);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  useEffect(() => {
    if (sent) {
      const timer = setTimeout(() => setSent(false), 4500);
      return () => clearTimeout(timer);
    }
  }, [sent]);

  function updateImages(next: Screenshot[]) {
    setImages(next);
    pending.current = null;
    setError("");
  }
  async function attach(files?: Blob[]) {
    if (busy) return;
    setBusy("reading");
    setError("");
    try {
      if (!files) {
        files = [];
        for (const item of await navigator.clipboard.read()) {
          const type = item.types.find((t) => formats.includes(t));
          if (type) files.push(await item.getType(type));
        }
      }
      if (!files.length) return setError("تصویری در حافظهٔ موقت نیست.");
      if (files.some((file) => !formats.includes(file.type) || !file.size))
        return setError("تصویر PNG، JPEG یا WebP انتخاب کنید.");
      const size = images.reduce((n, image) => n + atob(image.data).length, 0);
      if (
        images.length + files.length > 3 ||
        files.reduce((n, file) => n + file.size, size) > 5 * 1024 * 1024
      )
        return setError(limits);
      updateImages([...images, ...(await Promise.all(files.map(read)))]);
      editor.current?.focus();
    } catch {
      setError("خواندن تصویر ممکن نشد. از پیوست تصویر یا Ctrl+V استفاده کنید.");
    } finally {
      setBusy(null);
    }
  }
  async function send() {
    if (busy || !online || !text.trim()) return;
    setBusy("sending");
    setError("");
    try {
      const browser =
        navigator.userAgent.match(/Edg\/\d+|Firefox\/\d+/)?.[0] ??
        navigator.userAgent.match(/Chrome\/\d+|Version\/\d+/)?.[0] ??
        "unknown";
      pending.current ??= crypto.randomUUID();
      const response = await fetch("/v1/bug-reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId: pending.current,
          description: text.trim(),
          browser,
          screen,
          screenshots: images,
        }),
        signal: AbortSignal.timeout(30000),
      });
      if (response.status === 429)
        return setError("تعداد گزارش‌ها زیاد است. یک دقیقه دیگر تلاش کنید.");
      if (response.status === 400 || response.status === 413)
        return setError("متن و تصاویر پیوست را بررسی کنید و دوباره بفرستید.");
      if (
        response.status !== 201 ||
        (await response.json()).reportId !== pending.current
      )
        throw Error();
      setText("");
      updateImages([]);
      setOpen(false);
      setSent(true);
    } catch {
      setError("گزارش ارسال نشد. پیش‌نویس شما محفوظ است. دوباره تلاش کنید.");
    } finally {
      setBusy(null);
    }
  }
  const disabled = !!busy || images.length >= 3;
  return (
    <>
      <Button
        appearance="subtle"
        icon={<BugRegular />}
        disabled={online === undefined}
        title="گزارش اشکال"
        aria-label="گزارش اشکال"
        onClick={() => {
          setOpen(true);
          setSent(false);
        }}
      />
      {sent && (
        <div className="report-sent" role="status">
          گزارش شما دریافت شد. سپاسگزاریم.
        </div>
      )}
      <Dialog
        open={open}
        onOpenChange={(_, data) => {
          if (!busy) setOpen(data.open);
        }}
      >
        <DialogSurface>
          <DialogBody>
            <DialogTitle>گزارش اشکال</DialogTitle>
            <DialogContent>
              <div
                className="report-editor"
                onPaste={(e) => {
                  const files = Array.from(e.clipboardData.files).filter((f) =>
                    f.type.startsWith("image/"),
                  );
                  if (files.length) {
                    e.preventDefault();
                    void attach(files);
                  }
                }}
              >
                <Field label="چه مشکلی پیش آمد؟">
                  <Textarea
                    ref={editor}
                    dir="auto"
                    rows={7}
                    resize="vertical"
                    maxLength={8000}
                    readOnly={!!busy}
                    value={text}
                    placeholder="اشکال را توضیح دهید و بگویید مشغول چه کاری بودید…"
                    onChange={(_, d) => {
                      setText(d.value);
                      pending.current = null;
                      setError("");
                    }}
                  />
                </Field>
                <input
                  hidden
                  ref={input}
                  type="file"
                  multiple
                  accept={formats.join(",")}
                  onChange={(e) => {
                    const files = Array.from(e.target.files ?? []);
                    e.target.value = "";
                    if (files.length) void attach(files);
                  }}
                />
                <div className="report-buttons">
                  <Button
                    icon={<AttachRegular />}
                    disabled={disabled}
                    onClick={() => input.current?.click()}
                  >
                    پیوست تصویر
                  </Button>
                  <Button
                    icon={<ClipboardPasteRegular />}
                    disabled={disabled}
                    onClick={() => void attach()}
                  >
                    چسباندن تصویر
                  </Button>
                </div>
                <small>اختیاری · PNG، JPEG یا WebP · {limits}</small>
                {busy === "reading" && (
                  <span role="status">در حال خواندن تصاویر…</span>
                )}
                {images.map((image, i) => (
                  <div className="report-row" key={i}>
                    <img
                      src={`data:${image.contentType};base64,${image.data}`}
                      alt={`تصویر ${i + 1}`}
                    />
                    <Button
                      appearance="subtle"
                      disabled={!!busy}
                      onClick={() =>
                        updateImages(images.filter((_, index) => index !== i))
                      }
                    >
                      حذف تصویر {i + 1}
                    </Button>
                  </div>
                ))}
                {!online && (
                  <span role="status">
                    آفلاین هستید. پس از اتصال می‌توانید پیش‌نویس را بفرستید.
                  </span>
                )}
                {error && <span role="alert">{error}</span>}
              </div>
            </DialogContent>
            <DialogActions>
              <Button disabled={!!busy} onClick={() => setOpen(false)}>
                لغو
              </Button>
              <Button
                appearance="primary"
                disabled={!!busy || !online || !text.trim()}
                onClick={send}
              >
                {busy === "sending" ? "در حال ارسال…" : "ارسال"}
              </Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </>
  );
}
