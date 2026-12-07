import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "For Abby ♡ | Seven Months, Countless Memories",
  description: "A little birthday world made just for Abby.",
  applicationName: "For Abby",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "For Abby" }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#D66F91"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
