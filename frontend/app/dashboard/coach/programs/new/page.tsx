"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

export default function NewProgramPage() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.programs.create({ title, description: description || undefined });
      router.push(`/dashboard/coach/programs/${res.data.id}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-custom py-8 max-w-2xl">
      <h1 className="text-3xl font-extrabold mb-8">برنامج تدريبي جديد</h1>
      <form onSubmit={handleSubmit} className="card space-y-5">
        {error && <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg text-sm">{error}</div>}
        <div>
          <label className="block text-sm font-medium text-accent-700 mb-1">عنوان البرنامج</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)}
            className="input-field" placeholder="مثلاً: برنامج تحويل الجسم في 90 يوماً" required />
        </div>
        <div>
          <label className="block text-sm font-medium text-accent-700 mb-1">الوصف</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)}
            className="input-field h-32 resize-none" placeholder="وصف مختصر للبرنامج ومحتوياته..." />
        </div>
        <div className="flex gap-3">
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? "جاري الإنشاء..." : "إنشاء البرنامج"}
          </button>
          <button type="button" onClick={() => router.back()} className="btn-secondary">
            إلغاء
          </button>
        </div>
      </form>
    </div>
  );
}
