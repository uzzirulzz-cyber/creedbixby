import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/theme-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Creed CRM — AI-native sales OS",
  description: "Creed CRM — modern sales pipeline, leads, contacts, campaigns, AI scoring, payments, email, calendar and 8+ integrations.",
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
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}>
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
