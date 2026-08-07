"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { api, setTokens } from "@/lib/api";

function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.auth.login({ email, password });
      setTokens(res.data.accessToken, res.data.refreshToken);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      const redirect = searchParams.get("redirect") || (res.data.user.role === "COACH" ? "/dashboard/coach" : "/dashboard/client");
      router.push(redirect);
    } catch (err: any) {
      setError(err.message || "فشل تسجيل الدخول");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card space-y-5">
      {error && (
        <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg text-sm">{error}</div>
      )}
      <div>
        <label className="block text-sm font-medium text-accent-700 mb-1">البريد الإلكتروني</label>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
          className="input-field" placeholder="your@email.com" required />
      </div>
      <div>
        <label className="block text-sm font-medium text-accent-700 mb-1">كلمة المرور</label>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
          className="input-field" placeholder="••••••••" required />
      </div>
      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading ? "جاري تسجيل الدخول..." : "تسجيل الدخول"}
      </button>
      <p className="text-center text-sm text-accent-600">
        ليس لديك حساب؟{" "}
        <Link href="/register" className="text-primary-600 font-semibold hover:underline">إنشاء حساب جديد</Link>
      </p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center py-12">
      <div className="w-full max-w-md px-4">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-extrabold mb-2">تسجيل الدخول</h1>
          <p className="text-accent-600">مرحباً بعودتك! أدخل بياناتك للمتابعة</p>
        </div>
        <Suspense fallback={<div className="card text-center py-8 text-accent-500">جاري التحميل...</div>}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
