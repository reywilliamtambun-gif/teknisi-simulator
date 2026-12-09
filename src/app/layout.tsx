import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Teknisi Simulator - Instalasi Listrik Rumah",
  description: "Media pembelajaran instalasi listrik rumah: simulator teknisi dengan panel MCB, saklar, lampu, stop kontak, grounding, dan ELCB. Belajar rangkaian seri/paralel, pembagian beban, dan troubleshooting korslet.",
  keywords: ["Teknisi Simulator", "Instalasi Listrik", "MCB", "ELCB", "Grounding", "Media Pembelajaran", "Elektronika"],
  authors: [{ name: "PT Listrik Jaya" }],
  icons: {
    icon: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
  },
  openGraph: {
    title: "Teknisi Simulator",
    description: "Media pembelajaran instalasi listrik rumah berbasis web",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="dark" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-[#07201c] text-[#d6efe6]`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
