"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, getTokens } from "@/lib/api";

interface ProgramItem {
  id: string;
  title: string;
  description: string | null;
  _count?: { videos: number; nutritionPlans: number };
  createdAt: string;
}

export default function CoachDashboard() {
  const [programs, setPrograms] = useState<ProgramItem[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const { accessToken } = getTokens();
    if (!accessToken) { router.push("/login"); return; }
    api.programs.list().then((res) => {
      setPrograms(res.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("هل أنت متأكد من حذف هذا البرنامج؟")) return;
    try {
      await api.programs.delete(id);
      setPrograms((prev) => prev.filter((p) => p.id !== id));
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="container-custom py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-extrabold">لوحة التحكم</h1>
          <p className="text-accent-600">مرحباً بك في لوحة إدارة البرامج التدريبية</p>
        </div>
        <Link href="/dashboard/coach/programs/new" className="btn-primary">
          + برنامج جديد
        </Link>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      ) : programs.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-accent-500 text-lg mb-4">لا توجد برامج تدريبية بعد</p>
          <Link href="/dashboard/coach/programs/new" className="btn-primary">
            إنشاء أول برنامج
          </Link>
        </div>
      ) : (
        <div className="grid gap-6">
          {programs.map((program) => (
            <div key={program.id} className="card flex flex-col md:flex-row md:items-center gap-4">
              <div className="flex-1">
                <h3 className="text-xl font-bold mb-1">{program.title}</h3>
                <p className="text-accent-600 text-sm line-clamp-2 mb-2">{program.description}</p>
                <div className="flex gap-4 text-sm text-accent-500">
                  <span>{program._count?.videos ?? 0} فيديو</span>
                  <span>{program._count?.nutritionPlans ?? 0} خطة غذائية</span>
                </div>
              </div>
              <div className="flex gap-2">
                <Link href={`/dashboard/coach/programs/${program.id}`} className="btn-secondary text-sm py-2 px-4">
                  إدارة
                </Link>
                <button onClick={() => handleDelete(program.id)} className="btn-secondary text-sm py-2 px-4 text-red-600 hover:bg-red-50">
                  حذف
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
