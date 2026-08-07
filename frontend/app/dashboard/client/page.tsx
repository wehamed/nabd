"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, getTokens } from "@/lib/api";

interface MySub {
  id: string;
  status: string;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  plan: { name: string; amount: number; currency: string; interval: string } | null;
}

export default function ClientDashboard() {
  const [sub, setSub] = useState<MySub | null>(null);
  const [loading, setLoading] = useState(true);
  const [portalLoading, setPortalLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const { accessToken } = getTokens();
    if (!accessToken) { router.push("/login"); return; }
    api.subscriptions.my().then((res) => {
      setSub(res.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const handlePortal = async () => {
    setPortalLoading(true);
    try {
      const res = await api.subscriptions.portal();
      window.location.href = res.data.url;
    } catch (err: any) {
      alert(err.message);
      setPortalLoading(false);
    }
  };

  if (loading) return (
    <div className="flex justify-center py-20">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>
  );

  const isActive = sub?.status === "ACTIVE";

  return (
    <div className="container-custom py-8">
      <h1 className="text-3xl font-extrabold mb-8">لوحة التحكم الخاصة بي</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="card">
          <h3 className="text-sm font-medium text-accent-500 mb-1">حالة الاشتراك</h3>
          {sub ? (
            <div>
              <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold mb-2 ${isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                {isActive ? "نشط" : sub.status === "PAST_DUE" ? "متأخر" : "منتهي"}
              </span>
              {isActive && sub.currentPeriodEnd && (
                <p className="text-sm text-accent-600">يجدد في {new Date(sub.currentPeriodEnd).toLocaleDateString("ar-SA")}</p>
              )}
            </div>
          ) : (
            <div>
              <span className="inline-block px-3 py-1 rounded-full text-sm font-semibold bg-accent-100 text-accent-600 mb-2">لا يوجد اشتراك</span>
            </div>
          )}
        </div>

        <div className="card">
          <h3 className="text-sm font-medium text-accent-500 mb-1">الباقة الحالية</h3>
          {sub?.plan ? (
            <p className="text-xl font-bold">{sub.plan.name}</p>
          ) : (
            <p className="text-accent-500">لا توجد باقة</p>
          )}
        </div>

        <div className="card">
          <h3 className="text-sm font-medium text-accent-500 mb-1">الإجراءات</h3>
          <div className="flex flex-col gap-2">
            {isActive ? (
              <button onClick={handlePortal} disabled={portalLoading} className="btn-secondary text-sm py-2 text-center">
                {portalLoading ? "جاري..." : "إدارة الاشتراك"}
              </button>
            ) : (
              <Link href="/pricing" className="btn-primary text-sm py-2 text-center">اشترك الآن</Link>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="text-xl font-bold mb-4">البرامج المتاحة</h2>
        {isActive ? (
          <Link href="/dashboard/client/programs" className="btn-primary inline-block">
            عرض البرامج
          </Link>
        ) : (
          <p className="text-accent-500">يجب أن يكون لديك اشتراك نشط لعرض البرامج التدريبية</p>
        )}
      </div>
    </div>
  );
}
