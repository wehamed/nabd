"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getTokens, clearTokens } from "@/lib/api";

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const { accessToken } = getTokens();
    setIsLoggedIn(!!accessToken);
    try {
      const stored = localStorage.getItem("user");
      if (stored) {
        const user = JSON.parse(stored);
        setUserRole(user.role);
      }
    } catch {}
  }, [pathname]);

  const handleLogout = () => {
    clearTokens();
    setIsLoggedIn(false);
    setUserRole(null);
    router.push("/");
  };

  if (pathname.startsWith("/login") || pathname.startsWith("/register")) return null;

  return (
    <header className="bg-white shadow-sm border-b border-accent-100 sticky top-0 z-50">
      <div className="container-custom">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-2xl font-bold text-primary-600">FitPro</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            <Link href="/" className={`text-sm font-medium transition-colors ${pathname === "/" ? "text-primary-600" : "text-accent-600 hover:text-primary-600"}`}>
              الرئيسية
            </Link>
            <Link href="/pricing" className={`text-sm font-medium transition-colors ${pathname === "/pricing" ? "text-primary-600" : "text-accent-600 hover:text-primary-600"}`}>
              الباقات
            </Link>
            {isLoggedIn && userRole === "COACH" && (
              <Link href="/dashboard/coach" className={`text-sm font-medium transition-colors ${pathname.startsWith("/dashboard/coach") ? "text-primary-600" : "text-accent-600 hover:text-primary-600"}`}>
                لوحة التحكم
              </Link>
            )}
            {isLoggedIn && userRole === "CLIENT" && (
              <Link href="/dashboard/client" className={`text-sm font-medium transition-colors ${pathname.startsWith("/dashboard/client") ? "text-primary-600" : "text-accent-600 hover:text-primary-600"}`}>
                حسابي
              </Link>
            )}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {isLoggedIn ? (
              <button onClick={handleLogout} className="btn-secondary text-sm py-2 px-4">
                تسجيل الخروج
              </button>
            ) : (
              <>
                <Link href="/login" className="btn-secondary text-sm py-2 px-4">تسجيل الدخول</Link>
                <Link href="/register" className="btn-primary text-sm py-2 px-4">إنشاء حساب</Link>
              </>
            )}
          </div>

          <button className="md:hidden p-2" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            <svg className="w-6 h-6 text-accent-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {mobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-accent-100 py-4 space-y-3">
            <Link href="/" className="block text-accent-700 font-medium">الرئيسية</Link>
            <Link href="/pricing" className="block text-accent-700 font-medium">الباقات</Link>
            {isLoggedIn && userRole === "COACH" && (
              <Link href="/dashboard/coach" className="block text-accent-700 font-medium">لوحة التحكم</Link>
            )}
            {isLoggedIn && userRole === "CLIENT" && (
              <Link href="/dashboard/client" className="block text-accent-700 font-medium">حسابي</Link>
            )}
            {isLoggedIn ? (
              <button onClick={handleLogout} className="btn-secondary text-sm py-2 px-4 w-full">تسجيل الخروج</button>
            ) : (
              <div className="flex gap-2">
                <Link href="/login" className="btn-secondary text-sm py-2 px-4 flex-1 text-center">تسجيل الدخول</Link>
                <Link href="/register" className="btn-primary text-sm py-2 px-4 flex-1 text-center">إنشاء حساب</Link>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
