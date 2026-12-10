import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import { Providers } from "@/components/providers";
import type { Theme } from "@/components/theme-provider";

export const metadata: Metadata = {
  title: {
    default: "CyberX Staff Console",
    template: "%s · CyberX Staff",
  },
  description: "Administration console for the CyberX platform.",
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const stored = cookieStore.get("cx-theme")?.value;
  const initialTheme: Theme = stored === "light" || stored === "dark" || stored === "system" ? stored : "dark";

  return (
    <html lang="en" className={initialTheme === "dark" ? "dark" : undefined} suppressHydrationWarning>
      <body>
        <Providers initialTheme={initialTheme}>{children}</Providers>
      </body>
    </html>
  );
}
