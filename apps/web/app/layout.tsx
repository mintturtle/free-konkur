import "katex/dist/katex.min.css";
import "./styles.css";
import { Providers } from "./providers";
export const metadata = {
  title: "FreeKonkur | بانک سوالات کنکور",
  description: "جستجو در سوالات کنکور کارشناسی ارشد مهندسی کامپیوتر",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
