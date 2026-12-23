import { useState } from "react";
import {
  Button,
  Dialog,
  DialogSurface,
  DialogBody,
  DialogTitle,
  DialogContent,
  DialogActions,
  Input,
  Menu,
  MenuTrigger,
  MenuPopover,
  MenuList,
  MenuItem,
} from "@fluentui/react-components";
import {
  FolderRegular,
  BookmarkRegular,
  CheckmarkCircleFilled,
  FolderAddRegular,
  ShareRegular,
  ArrowDownloadRegular,
} from "@fluentui/react-icons";
import { create, edit, remove, type Collection } from "./library";
import { reference } from "./question";
import { download } from "./exports";
import type { Question } from "../../questions";

export function Actions({
  permalink,
  items,
  lists,
  active,
  picked,
  clear,
  open,
}: {
  permalink?: string;
  items: Question[];
  lists: Collection[];
  active?: Collection;
  picked: boolean;
  clear: () => void;
  open: (id: string) => void;
}) {
  const [dialog, setDialog] = useState("");
  const [name, setName] = useState("");
  const [destination, setDestination] = useState("");
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);
  const ids = items.map((q) => q.id);
  const count = ids.length.toLocaleString("fa-IR");
  function show(mode: string) {
    setDialog(mode);
    setDestination("");
    setError("");
    setName("");
    setLink(
      mode === "share" && permalink
        ? new URL(permalink, location.origin).href
        : "",
    );
    setNotice("");
  }
  async function run(fn: () => Promise<void>) {
    setPending(true);
    setError("");
    setNotice("");
    try {
      await fn();
    } catch {
      setError("عملیات انجام نشد. دوباره تلاش کنید.");
    } finally {
      setPending(false);
    }
  }
  async function share() {
    const r = await fetch("/v1/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    });
    if (!r.ok) throw Error();
    setLink(location.origin + "/?share=" + (await r.json()).id);
  }
  const title =
    dialog === "save"
      ? "ذخیره در مجموعه"
      : dialog === "delete"
        ? "حذف مجموعه"
        : "اشتراک‌گذاری";
  return (
    <>
      <div className="tools">
        {picked && (
          <Button
            appearance="primary"
            disabled={!items.length}
            icon={<FolderAddRegular />}
            onClick={() => show("save")}
          >
            ذخیره در مجموعه
          </Button>
        )}
        {(picked || items.length > 0) && (
          <>
            <Menu>
              <MenuTrigger disableButtonEnhancement>
                <Button
                  disabled={!items.length}
                  icon={<ArrowDownloadRegular />}
                >
                  خروجی
                </Button>
              </MenuTrigger>
              <MenuPopover>
                <MenuList>
                  {(["json", "csv", "xlsx"] as const).map((f) => (
                    <MenuItem
                      key={f}
                      onClick={() => run(() => download(items, f))}
                    >
                      {f === "xlsx" ? "Excel" : f.toUpperCase()}
                    </MenuItem>
                  ))}
                </MenuList>
              </MenuPopover>
            </Menu>
            <Button
              disabled={!items.length}
              icon={<ShareRegular />}
              onClick={() => show("share")}
            >
              اشتراک‌گذاری
            </Button>
          </>
        )}
        {active && picked && items.length > 0 && (
          <Button
            onClick={() =>
              run(async () => {
                await edit(active.id, (old) =>
                  old.filter((x) => !ids.includes(x)),
                );
                clear();
              })
            }
          >
            حذف از مجموعه
          </Button>
        )}
        {active && active.id !== "bookmarks" && !picked && (
          <Button onClick={() => show("delete")}>حذف مجموعه</Button>
        )}
      </div>
      {!dialog && <span role="status">{error || notice}</span>}
      <Dialog
        open={!!dialog}
        onOpenChange={(_, d) => {
          if (!d.open && !pending) show("");
        }}
      >
        <DialogSurface
          dir="rtl"
          className={dialog === "save" ? "save-panel" : ""}
        >
          <DialogBody>
            <DialogTitle>{title}</DialogTitle>
            <DialogContent>
              <div className="picker">
                {dialog === "save" && (
                  <>
                    <div className="summary-box">
                      <FolderAddRegular />
                      <div>
                        <strong>{count} سوال انتخاب‌شده</strong>
                        <div>
                          شماره‌ {items.slice(0, 6).map(reference).join("، ")}
                          {items.length > 6 ? " و …" : ""}
                        </div>
                      </div>
                    </div>
                    <div className="dest-tabs">
                      <Button
                        appearance={!destination ? "primary" : "subtle"}
                        aria-pressed={!destination}
                        onClick={() => setDestination("")}
                      >
                        مجموعه جدید
                      </Button>
                      <Button
                        appearance={destination ? "primary" : "subtle"}
                        aria-pressed={!!destination}
                        onClick={() => setDestination(lists[0].id)}
                      >
                        مجموعه‌های من
                      </Button>
                    </div>
                    {!destination ? (
                      <div className="new-list">
                        <label htmlFor="collection-name">نام مجموعه جدید</label>
                        <Input
                          id="collection-name"
                          placeholder="مثلاً مرور شبکه‌های کامپیوتری"
                          maxLength={70}
                          value={name}
                          onChange={(_, d) => setName(d.value)}
                        />
                        {lists.some((l) => l.name === name.trim()) ? (
                          <span role="alert">
                            این نام قبلاً استفاده شده است.
                          </span>
                        ) : (
                          <small>این مجموعه در همین مرورگر ذخیره می‌شود.</small>
                        )}
                      </div>
                    ) : (
                      <div className="destinations">
                        {lists.map((l) => {
                          const added = ids.filter(
                            (id) => !l.ids.includes(id),
                          ).length;
                          return (
                            <button
                              key={l.id}
                              aria-pressed={destination === l.id}
                              onClick={() => setDestination(l.id)}
                            >
                              {l.id === "bookmarks" ? (
                                <BookmarkRegular />
                              ) : (
                                <FolderRegular />
                              )}
                              <span>
                                {l.name}
                                <small>
                                  {l.ids.length.toLocaleString("fa-IR")} سوال ·{" "}
                                  {added
                                    ? added.toLocaleString("fa-IR") +
                                      " سوال جدید"
                                    : "همه از قبل ذخیره شده‌اند"}
                                </small>
                              </span>
                              {destination === l.id && (
                                <CheckmarkCircleFilled />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
                {dialog === "share" &&
                  (link ? (
                    <Input
                      dir="ltr"
                      readOnly
                      aria-label="پیوند اشتراک"
                      value={link}
                      onFocus={(e) => e.target.select()}
                    />
                  ) : (
                    <span>
                      هر کسی با پیوند می‌تواند این {count} سوال را به همین ترتیب
                      ببیند. تغییرات بعدی روی پیوند اثر ندارد.{" "}
                      {!picked && "نام مجموعه خصوصی می‌ماند."}
                    </span>
                  ))}
                {dialog === "delete" && (
                  <span>
                    مجموعه «{active?.name}» از این مرورگر حذف شود؟ پیوندهای قبلی
                    همچنان فعال می‌مانند.
                  </span>
                )}
                {error || notice}
              </div>
            </DialogContent>
            <DialogActions>
              <Button disabled={pending} onClick={() => show("")}>
                بستن
              </Button>
              {dialog === "save" && destination && (
                <Button
                  appearance="primary"
                  disabled={
                    pending ||
                    !ids.some(
                      (id) =>
                        !lists
                          .find((l) => l.id === destination)
                          ?.ids.includes(id),
                    )
                  }
                  onClick={() =>
                    run(async () => {
                      await edit(destination, (old) => [...old, ...ids]);
                      show("");
                      open(destination);
                    })
                  }
                >
                  افزودن به مجموعه
                </Button>
              )}
              {dialog === "save" && !destination && (
                <Button
                  appearance="primary"
                  disabled={
                    pending ||
                    !name.trim() ||
                    lists.some((l) => l.name === name.trim())
                  }
                  onClick={() =>
                    run(async () => {
                      const id = await create(name.trim(), ids);
                      show("");
                      open(id);
                    })
                  }
                >
                  ساخت مجموعه
                </Button>
              )}
              {dialog === "share" && (
                <Button
                  appearance="primary"
                  disabled={pending}
                  onClick={() =>
                    run(async () => {
                      if (!link) return share();
                      await navigator.clipboard.writeText(link);
                      setNotice("کپی شد");
                    })
                  }
                >
                  {link ? "کپی پیوند" : "ساخت پیوند"}
                </Button>
              )}
              {dialog === "delete" && active && (
                <Button
                  appearance="primary"
                  disabled={pending}
                  onClick={() =>
                    run(async () => {
                      await remove(active.id);
                      show("");
                      open("");
                    })
                  }
                >
                  تأیید حذف
                </Button>
              )}
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </>
  );
}
