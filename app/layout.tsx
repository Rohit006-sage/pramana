import type { Metadata } from "next";
import "./globals.css";
import "./cinematic.css";
import "./tokens.css";
import "./network.css";
import ThemeProvider from "@/components/ThemeProvider";

export const metadata: Metadata = { title: "Pramana — Proof of work, not just CGPA", description: "Pramana: a college-verified skill passport connecting student builders with ambitious startups." };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const themeBootstrap = `(function(){try{var saved=localStorage.getItem("pramana-theme");var theme=saved==="light"||saved==="dark"?saved:(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=theme}catch{document.documentElement.dataset.theme="light"}})()`;
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeBootstrap }}/></head><body><ThemeProvider>{children}</ThemeProvider></body></html>;
}
