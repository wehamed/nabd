"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getTokens } from "@/lib/api";

interface Client {
  id: string;
  name: string | null;
  email: string;
  subscriptions: { status: string; plan: { name: string }; currentPeriodEnd: string | null }[];
}

export default function CoachClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const { accessToken } = getTokens();
    if (!accessToken) { router.push("/login"); return; }
    api.programs.clients().then((res) => {
      setClients(res.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex justify-center py-12">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>
  );

  return (
    <div className="container-custom py-8">
      <h1 className="text-3xl font-extrabold mb-8">العملاء</h1>
      {clients.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-accent-500 text-lg">لا يوجد عملاء مسجلين بعد</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-accent-50">
                <th className="text-right px-4 py-3 text-sm font-semibold text-accent-700">الاسم</th>
                <th className="text-right px-4 py-3 text-sm font-semibold text-accent-700">البريد الإلكتروني</th>
                <th className="text-right px-4 py-3 text-sm font-semibold text-accent-700">حالة الاشتراك</th>
                <th className="text-right px-4 py-3 text-sm font-semibold text-accent-700">الخطة</th>
                <th className="text-right px-4 py-3 text-sm font-semibold text-accent-700">تاريخ الانتهاء</th>
              </tr>
            </thead>
            <tbody>
              {clients.map((client) => {
                const activeSub = client.subscriptions[0];
                return (
                  <tr key={client.id} className="border-b border-accent-100 hover:bg-accent-50/50">
                    <td className="px-4 py-3 font-medium">{client.name || "-"}</td>
                    <td className="px-4 py-3 text-accent-600">{client.email}</td>
                    <td className="px-4 py-3">
                      {activeSub ? (
                        <span className={`inline-block px-2 py-1 rounded-full text-xs font-semibold ${activeSub.status === "ACTIVE" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                          {activeSub.status === "ACTIVE" ? "نشط" : "منتهي"}
                        </span>
                      ) : (
                        <span className="inline-block px-2 py-1 rounded-full text-xs font-semibold bg-accent-100 text-accent-600">لا يوجد</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-accent-600">{activeSub?.plan?.name || "-"}</td>
                    <td className="px-4 py-3 text-accent-600">
                      {activeSub?.currentPeriodEnd ? new Date(activeSub.currentPeriodEnd).toLocaleDateString("ar-SA") : "-"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
