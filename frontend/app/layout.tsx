import type { Metadata } from "next";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "FitPro | منصة التدريب الرياضي المتكاملة",
  description: "منصة متكاملة للتدريب الرياضي عبر الإنترنت - برامج تدريب، فيديوهات تعليمية، وخطط غذائية",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
