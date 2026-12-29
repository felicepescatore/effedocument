import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "eFFe Document", template: "%s - eFFe Document" },
  description: "Documenti protocollati, gestiti ed archiviati in un unico posto: protocollo, gestione documentale e workflow.",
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
