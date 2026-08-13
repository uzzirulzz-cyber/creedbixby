import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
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
  openGraph: {
    title: "Creed CRM",
    description: "AI-native sales operating system",
    siteName: "Creed",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${geistMono.variable} antialiased bg-background text-foreground`}>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
