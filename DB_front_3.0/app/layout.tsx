import type { Metadata } from "next";
import { Geist, Geist_Mono, Pacifico } from "next/font/google";
import "./globals.css";

const pacifico = Pacifico({
  weight: '400',
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-pacifico',
})

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AMSC - Apex Motors Sim Club",
  description: "Симрейс-сообщество с динамичными чемпионатами, живыми трансляциями и сильной конкуренцией в Assetto Corsa и ACC",
  keywords: "симрейсинг, Assetto Corsa, ACC, гонки, чемпионат, лидерборд, AMSC",
  authors: [{ name: "AMSC Team" }],
  creator: "AMSC",
  publisher: "AMSC",
  robots: "index, follow",
  openGraph: {
    type: "website",
    locale: "ru_RU",
    url: "https://amsim.club",
    siteName: "AMSC - Apex Motors Sim Club",
    title: "AMSC - Apex Motors Sim Club",
    description: "Симрейс-сообщество с динамичными чемпионатами, живыми трансляциями и сильной конкуренцией в Assetto Corsa и ACC",
  },
  twitter: {
    card: "summary_large_image",
    title: "AMSC - Apex Motors Sim Club",
    description: "Симрейс-сообщество с динамичными чемпионатами, живыми трансляциями и сильной конкуренцией в Assetto Corsa и ACC",
  },
  metadataBase: new URL("https://amsim.club"),
  viewport: {
    width: "device-width",
    initialScale: 1,
    maximumScale: 1,
    userScalable: false,
    viewportFit: "cover",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning={true}>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${pacifico.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
