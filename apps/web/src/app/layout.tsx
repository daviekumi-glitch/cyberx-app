import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Providers } from "@/components/providers";
import type { Theme } from "@/components/theme-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "CyberX — Cybersecurity education and community",
    template: "%s · CyberX",
  },
  description:
    "CyberX is a professional cybersecurity academy and community: structured courses, hands-on labs, competitions and a network of practitioners.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#090D0B" },
    { media: "(prefers-color-scheme: light)", color: "#F6F8F7" },
  ],
};

function readTheme(value: string | undefined): Theme {
  return value === "light" || value === "system" ? value : "dark";
}

const THEME_SCRIPT = `(function(){try{var m=document.cookie.match(/(?:^|; )cx-theme=([^;]+)/);var t=m?decodeURIComponent(m[1]):'dark';var d=t==='dark'||(t==='system'&&!window.matchMedia('(prefers-color-scheme: light)').matches);document.documentElement.classList.toggle('dark',d);document.documentElement.dataset.theme=d?'dark':'light';}catch(e){}})();`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const theme = readTheme(cookieStore.get("cx-theme")?.value);

  return (
    <html lang="en" className={theme === "light" ? "" : "dark"} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          Skip to content
        </a>
        <Providers initialTheme={theme}>{children}</Providers>
      </body>
    </html>
  );
}
