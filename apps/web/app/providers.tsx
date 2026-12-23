"use client";
import { useState, useSyncExternalStore } from "react";
import { useServerInsertedHTML } from "next/navigation";
import {
  FluentProvider,
  createLightTheme,
  createDarkTheme,
  type BrandVariants,
} from "@fluentui/react-components";
import {
  createDOMRenderer,
  RendererProvider,
  renderToStyleElements,
} from "@griffel/react";
const brand: BrandVariants = {
  10: "#001812",
  20: "#002b21",
  30: "#003930",
  40: "#00443a",
  50: "#005045",
  60: "#005e51",
  70: "#006a5d",
  80: "#007767",
  90: "#008876",
  100: "#149987",
  110: "#35ac98",
  120: "#52bfaa",
  130: "#74d1bd",
  140: "#98e2ce",
  150: "#bff0df",
  160: "#dcfaf0",
};
const fonts = { fontFamilyBase: "Vazir, sans-serif" };
const light = { ...createLightTheme(brand), ...fonts };
const dark = {
  ...createDarkTheme(brand),
  ...fonts,
  colorBrandForeground1: brand[130],
};
const media = "(prefers-color-scheme: dark)";
function subscribe(cb: () => void) {
  const m = window.matchMedia(media);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}
export function Providers({ children }: { children: React.ReactNode }) {
  const [renderer] = useState(() => createDOMRenderer());
  const isDark = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(media).matches,
    () => false,
  );
  useServerInsertedHTML(() => <>{renderToStyleElements(renderer)}</>);
  return (
    <RendererProvider renderer={renderer}>
      <FluentProvider
        theme={isDark ? dark : light}
        dir="rtl"
        className="portal"
      >
        {children}
      </FluentProvider>
    </RendererProvider>
  );
}
