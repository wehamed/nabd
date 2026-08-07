"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, getTokens, Program } from "@/lib/api";

export default function ClientProgramsPage() {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [subInfo, setSubInfo] = useState<{ status: string; currentPeriodEnd: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const { accessToken } = getTokens();
    if (!accessToken) { router.push("/login"); return; }
    api.client.programs().then((res) => {
      setPrograms(res.data);
      setSubInfo(res.subscription);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex justify-center py-20">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>
  );

  if (!subInfo) {
    return (
      <div className="container-custom py-8 text-center">
        <h1 className="text-3xl font-extrabold mb-4">البرامج التدريبية</h1>
        <div className="card py-12">
          <p className="text-accent-500 text-lg mb-4">يجب أن يكون لديك اشتراك نشط لمشاهدة البرامج التدريبية</p>
          <Link href="/pricing" className="btn-primary">اشترك الآن</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container-custom py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-extrabold">البرامج التدريبية</h1>
          <p className="text-accent-600 text-sm mt-1">
            اشتراكك نشط حتى {new Date(subInfo.currentPeriodEnd).toLocaleDateString("ar-SA")}
          </p>
        </div>
      </div>

      {programs.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-accent-500 text-lg">لا توجد برامج متاحة حالياً</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {programs.map((program) => (
            <Link key={program.id} href={`/dashboard/client/programs/${program.id}`} className="card hover:shadow-lg transition-shadow">
              <h3 className="text-xl font-bold mb-2">{program.title}</h3>
              <p className="text-accent-600 text-sm line-clamp-2 mb-4">{program.description}</p>
              <div className="flex items-center gap-4 text-sm text-accent-500">
                <span className="flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {program._count?.videos || program.videos?.length || 0} فيديو
                </span>
                {program.coach?.name && (
                  <span className="flex items-center gap-1">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    {program.coach.name}
                  </span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
