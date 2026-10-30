import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import { Providers } from "@/components/ThemeProvider";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "AnchorAI Admin",
  description: "AnchorAI Admin panel",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>
          <div className="flex flex-col h-screen bg-[#f8f9fc] dark:bg-gray-950 font-sans text-gray-800 dark:text-gray-100 overflow-hidden transition-colors duration-300">
            <Header />
            <div className="flex flex-1 overflow-hidden p-6 gap-6 min-h-0">
              <Sidebar />
              <main className="flex-1 overflow-y-auto custom-scrollbar pr-2">
                {children}
              </main>
            </div>
          </div>
        </Providers>
      </body>
    </html>
  );
}