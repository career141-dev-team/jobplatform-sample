import type { Metadata } from "next";
import { Providers } from "@/components/shared/Providers";
import { Shell } from "@/components/shared/Shell";
import "./globals.css";

export const metadata: Metadata = {
  title: "Career141 — Explainable hiring for Sri Lanka",
  description:
    "Find roles, publish vacancies instantly and see the evidence behind every match. Candidate, employer and admin workspace.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,300..800;1,300..800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen font-sans">
        <Providers>
          <Shell>{children}</Shell>
        </Providers>
      </body>
    </html>
  );
}
