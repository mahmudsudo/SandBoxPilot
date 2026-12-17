import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SandboxPilot — Give agents their own machine",
  description: "A secure, observable execution workspace for AI agents."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
