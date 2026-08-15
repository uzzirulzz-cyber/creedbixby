import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/theme-provider";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Creed CRM — AI-native sales OS",
  description: "Modern sales pipeline, leads, contacts, campaigns, AI scoring, payments, email, calendar and 11+ integrations.",
  keywords: ["CRM", "Creed", "sales", "AI", "leads", "pipeline"],
  authors: [{ name: "Creed" }],
  icons: { icon: "/favicon.svg" },
  // Google AdSense site verification meta tag
  // This tells Google's crawler that this site belongs to publisher ca-pub-8143075550797983
  other: {
    "google-adsense-account": "ca-pub-8143075550797983",
  },
  openGraph: {
    title: "Creed CRM",
    description: "AI-native sales operating system",
    siteName: "Creed",
    type: "website",
  },
};

// Google AdSense publisher ID
const ADSENSE_CLIENT = "ca-pub-8143075550797983";

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Google AdSense — loaded via next/script with afterInteractive strategy */}
        <Script
          id="adsbygoogle-init"
          async
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
          crossOrigin="anonymous"
          strategy="afterInteractive"
        />
      </head>
      <body className={`${inter.variable} ${geistMono.variable} antialiased bg-background text-foreground`}>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
