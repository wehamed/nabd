"use client";

import { useEffect, useState } from "react";
import { api, getTokens } from "@/lib/api";
import { useRouter } from "next/navigation";

interface Plan {
  id: string;
  name: string;
  amount: number;
  currency: string;
  interval: string;
  trialDays: number;
}

export default function PricingPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState(false);
  const router = useRouter();

  useEffect(() => {
    api.plans.list().then((res) => {
      setPlans(res.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const handleSubscribe = async (priceId: string) => {
    const { accessToken } = getTokens();
    if (!accessToken) {
      router.push("/login?redirect=/pricing");
      return;
    }
    setSubscribing(true);
    try {
      const res = await api.subscriptions.createCheckout(priceId);
      window.location.href = res.data.url;
    } catch (err: any) {
      alert(err.message);
      setSubscribing(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>
  );

  return (
    <div className="container-custom py-20">
      <div className="text-center mb-16">
        <h1 className="text-4xl md:text-5xl font-extrabold mb-4">اختر خطتك المثالية</h1>
        <p className="text-lg text-accent-600 max-w-2xl mx-auto">
          ابدأ رحلة تحولك الرياضي مع خطط مرنة تناسب جميع الاحتياجات
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
        {plans.length === 0 && (
          <div className="col-span-full text-center text-accent-500">
            لا توجد خطط متاحة حالياً. يرجى العودة لاحقاً.
          </div>
        )}
        {plans.map((plan) => (
          <div key={plan.id} className="card flex flex-col">
            <div className="flex-1">
              <h3 className="text-2xl font-bold mb-2">{plan.name}</h3>
              <div className="mb-6">
                <span className="text-4xl font-extrabold text-primary-600">
                  {(plan.amount / 100).toFixed(0)}
                </span>
                <span className="text-accent-500 mr-1">
                  {plan.currency.toUpperCase()} / {plan.interval === "MONTH" ? "شهرياً" : "سنوياً"}
                </span>
              </div>
              {plan.trialDays > 0 && (
                <p className="text-sm text-primary-600 bg-primary-50 rounded-lg px-3 py-1 inline-block mb-4">
                  {plan.trialDays} يوم تجربة مجانية
                </p>
              )}
              <ul className="space-y-3 mb-8">
                <li className="flex items-center gap-2 text-accent-700">
                  <svg className="w-5 h-5 text-primary-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  وصول كامل لجميع الفيديوهات
                </li>
                <li className="flex items-center gap-2 text-accent-700">
                  <svg className="w-5 h-5 text-primary-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  خطط غذائية PDF قابلة للتحميل
                </li>
                <li className="flex items-center gap-2 text-accent-700">
                  <svg className="w-5 h-5 text-primary-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  متابعة مع مدرب شخصي
                </li>
              </ul>
            </div>
            <button
              onClick={() => handleSubscribe(plan.id)}
              disabled={subscribing}
              className="btn-primary w-full text-center disabled:opacity-50"
            >
              {subscribing ? "جاري التحويل..." : "اشترك الآن"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
