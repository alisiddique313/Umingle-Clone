import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Umingle — Meet someone new, naturally",
  description: "Real conversations start with one hello. Meet people around the world in a safer, more thoughtful video chat experience.",
  applicationName: "Umingle",
  metadataBase: new URL("https://umingle.com"),
  openGraph: { title: "Umingle — Meet someone new", description: "A fresh face. A real conversation. A world of possibilities.", type: "website" }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
