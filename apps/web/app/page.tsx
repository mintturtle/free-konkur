import { readSearch, searchParams as encodeSearch } from "./search-state";
import { Explorer } from "./explorer";
export const dynamic = "force-dynamic";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (typeof value === "string") params.append(key, value);
    else value?.forEach((v) => params.append(key, v));
  }
  const share = params.get("share"),
    design = params.get("design");
  const search = readSearch(params);
  if (share) search.page = 1;
  const apiParams = encodeSearch(search);
  let shared: string[] | undefined;
  if (share) {
    const r = await fetch(
      (process.env.API_URL || "http://127.0.0.1:4000") +
        "/v1/collections/" +
        encodeURIComponent(share),
      { cache: "no-store" },
    );
    if (!r.ok)
      return (
        <section className="content">
          <h1>مجموعه در دسترس نیست</h1>
          <a href="/">بانک سوالات</a>
        </section>
      );
    shared = (await r.json()).ids;
  }

  if (shared) apiParams.set("ids", shared.join(","));
  const r = await fetch(
    (process.env.API_URL || "http://127.0.0.1:4000") +
      "/v1/questions?" +
      apiParams,
    { cache: "no-store" },
  );
  if (!r.ok) throw Error("Question service unavailable");
  return (
    <Explorer
      variation={design === "b" || design === "a" ? design : "c"}
      shared={shared}
      start={search}
      initial={await r.json()}
    />
  );
}
