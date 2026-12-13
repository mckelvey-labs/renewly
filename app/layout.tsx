import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import { AppShell } from "@/components/app-shell";
import { Pwa } from "@/components/pwa";
import { StoreProvider } from "@/components/store";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Renewly",
    template: "%s · Renewly",
  },
  description: "Never get charged for something you forgot again.",
  applicationName: "Renewly",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Renewly",
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3faf8" },
    { media: "(prefers-color-scheme: dark)", color: "#071422" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${nunito.variable} h-full`} suppressHydrationWarning>
      <body className="min-h-dvh font-sans antialiased">
        <ThemeProvider>
          <StoreProvider>
            <Pwa />
            <AppShell>{children}</AppShell>
            <Toaster position="top-center" offset={{ top: "4.75rem" }} richColors closeButton />
          </StoreProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
