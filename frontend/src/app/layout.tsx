import type { Metadata } from "next";
import AppErrorBoundary from "@/components/AppErrorBoundary";
import "@/styles/tokens.css";

export const metadata: Metadata = {
  title: "VideoMeet - Video Conferencing",
  icons: { icon: "/favicon.ico" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <body className="m-0 min-h-full">
        <AppErrorBoundary>{children}</AppErrorBoundary>
      </body>
    </html>
  );
}
