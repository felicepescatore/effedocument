import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "eFFe Document", template: "%s - eFFe Document" },
  description: "Protocollo, gestione documentale e workflow per enti e organizzazioni.",
  icons: { icon: "/img/logofp.png" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#202020" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="it">
      <body>{children}</body>
    </html>
  );
}
