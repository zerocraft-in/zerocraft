import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider, themeScript } from "@/components/theme/ThemeProvider";
import { DirtyProvider } from "@/components/ui/dirty";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Zerocraft Admin", template: "%s | Admin" },
  description: "Zerocraft Business Management Platform",
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* 
          Inline script runs BEFORE React hydrates.
          Reads localStorage and sets data-theme on <html>
          to prevent flash of wrong theme on page load/refresh.
        */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={inter.variable}>
        <ThemeProvider>
          <DirtyProvider>{children}</DirtyProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
