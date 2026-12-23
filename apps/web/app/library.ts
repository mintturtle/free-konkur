import Dexie, { liveQuery } from "dexie";
import { useEffect, useState } from "react";

export type Collection = { id: string; name: string; ids: string[] };
const bookmarks: Collection = { id: "bookmarks", name: "نشان‌شده‌ها", ids: [] };
const db = new Dexie("freekonkur");
db.version(1).stores({ bookmarks: "id" });
db.version(2)
  .stores({ collections: "id" })
  .upgrade(async (tx) => {
    const ids = await tx.table("bookmarks").toCollection().primaryKeys();
    await tx.table("collections").put({ ...bookmarks, ids });
  });
db.version(3).stores({ bookmarks: null });
db.version(4).stores({ attempts: "id,started" });
export const attempts = db.table<import("./exam-model").Attempt, string>(
  "attempts",
);
const table = db.table<Collection, string>("collections");
db.on("populate", (tx) =>
  tx
    .table("collections")
    .add(bookmarks)
    .then(() => {}),
);

export function useLibrary() {
  const [lists, setLists] = useState([bookmarks]);
  const [failure, setFailure] = useState("");
  useEffect(() => {
    const subscription = liveQuery(() => table.toArray()).subscribe({
      next: (rows) =>
        setLists([
          rows.find((x) => x.id === bookmarks.id) ?? bookmarks,
          ...rows.filter((x) => x.id !== bookmarks.id),
        ]),
      error: () => setFailure("دسترسی به مجموعه‌های مرورگر ممکن نیست."),
    });
    return () => subscription.unsubscribe();
  }, []);
  return { lists, failure };
}

export async function edit(id: string, update: (ids: string[]) => string[]) {
  await db.transaction("rw", table, async () => {
    const list = await table.get(id);
    if (!list) throw Error();
    const ids = [...new Set(update(list.ids))];
    if (ids.length > 200) throw Error();
    await table.put({ ...list, ids });
  });
}
export async function create(name: string, ids: string[]) {
  const id = crypto.randomUUID();
  await table.add({ id, name, ids });
  return id;
}
export function remove(id: string) {
  if (id === "bookmarks") throw Error();
  return table.delete(id);
}
