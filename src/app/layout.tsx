import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/ui/toast";

export const metadata: Metadata = {
  title: {
    default: "Personal Records Tracker",
    template: "%s | Personal Records Tracker",
  },
  description: "Minimalist, keyboard-first tracker with automated daily, weekly, and monthly rollups.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Personal Records",
  },
  formatDetection: {
    telephone: false,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground antialiased selection:bg-slate-200 dark:selection:bg-slate-800">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
