"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, setTokens } from "@/lib/api";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"CLIENT" | "COACH">("CLIENT");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.auth.register({ name, email, password, role });
      setTokens(res.data.accessToken, res.data.refreshToken);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      router.push(res.data.user.role === "COACH" ? "/dashboard/coach" : "/dashboard/client");
    } catch (err: any) {
      setError(err.message || "فشل إنشاء الحساب");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-12">
      <div className="w-full max-w-md px-4">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-extrabold mb-2">إنشاء حساب جديد</h1>
          <p className="text-accent-600">انضم إلينا وابدأ رحلة تحولك الرياضي</p>
        </div>
        <form onSubmit={handleSubmit} className="card space-y-5">
          {error && (
            <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg text-sm">{error}</div>
          )}
          <div>
            <label className="block text-sm font-medium text-accent-700 mb-1">الاسم</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)}
              className="input-field" placeholder="محمد أحمد" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-accent-700 mb-1">البريد الإلكتروني</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
              className="input-field" placeholder="your@email.com" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-accent-700 mb-1">كلمة المرور</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
              className="input-field" placeholder="8 أحرف على الأقل" minLength={8} required />
          </div>
          <div>
            <label className="block text-sm font-medium text-accent-700 mb-1">نوع الحساب</label>
            <div className="flex gap-3">
              <button type="button" onClick={() => setRole("CLIENT")}
                className={`flex-1 py-3 rounded-lg border-2 font-medium transition-colors ${role === "CLIENT" ? "border-primary-500 bg-primary-50 text-primary-700" : "border-accent-200 text-accent-600 hover:border-accent-300"}`}>
                متدرب
              </button>
              <button type="button" onClick={() => setRole("COACH")}
                className={`flex-1 py-3 rounded-lg border-2 font-medium transition-colors ${role === "COACH" ? "border-primary-500 bg-primary-50 text-primary-700" : "border-accent-200 text-accent-600 hover:border-accent-300"}`}>
                مدرب
              </button>
            </div>
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "جاري إنشاء الحساب..." : "إنشاء حساب"}
          </button>
          <p className="text-center text-sm text-accent-600">
            لديك حساب بالفعل؟{" "}
            <Link href="/login" className="text-primary-600 font-semibold hover:underline">تسجيل الدخول</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
