import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EngageLetter — Professional Engagement Letters for Accountants",
  description: "Generate professional engagement letters with scope protection intelligence. Know your liability exposure before you send. $19/mo, not $5,000 in legal fees.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
