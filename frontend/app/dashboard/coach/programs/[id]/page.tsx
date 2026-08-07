"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api, Program } from "@/lib/api";

export default function EditProgramPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [program, setProgram] = useState<Program | null>(null);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const [videoTitle, setVideoTitle] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");

  const [nutritionTitle, setNutritionTitle] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");

  const [error, setError] = useState("");

  useEffect(() => {
    api.programs.get(id).then((res) => {
      setProgram(res.data);
      setTitle(res.data.title);
      setDescription(res.data.description || "");
      setLoading(false);
    }).catch(() => { router.push("/dashboard/coach"); });
  }, [id]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.programs.update(id, { title, description: description || undefined });
      setProgram(res.data);
      setError("");
    } catch (err: any) { setError(err.message); }
  };

  const handleAddVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.programs.addVideo(id, {
        title: videoTitle,
        videoUrl,
        thumbnailUrl: thumbnailUrl || undefined,
      });
      setProgram((prev) => prev ? { ...prev, videos: [...prev.videos, res.data] } : prev);
      setVideoTitle(""); setVideoUrl(""); setThumbnailUrl("");
    } catch (err: any) { setError(err.message); }
  };

  const handleRemoveVideo = async (videoId: string) => {
    if (!confirm("حذف هذا الفيديو؟")) return;
    try {
      await api.programs.removeVideo(id, videoId);
      setProgram((prev) => prev ? { ...prev, videos: prev.videos.filter((v) => v.id !== videoId) } : prev);
    } catch (err: any) { alert(err.message); }
  };

  const handleAddNutrition = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.programs.addNutrition(id, { title: nutritionTitle, pdfUrl });
      setProgram((prev) => prev ? { ...prev, nutritionPlans: [...prev.nutritionPlans, res.data] } : prev);
      setNutritionTitle(""); setPdfUrl("");
    } catch (err: any) { setError(err.message); }
  };

  const handleRemoveNutrition = async (nutritionId: string) => {
    if (!confirm("حذف هذه الخطة الغذائية؟")) return;
    try {
      await api.programs.removeNutrition(id, nutritionId);
      setProgram((prev) => prev ? { ...prev, nutritionPlans: prev.nutritionPlans.filter((n) => n.id !== nutritionId) } : prev);
    } catch (err: any) { alert(err.message); }
  };

  if (loading) return (
    <div className="flex justify-center py-20">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>
  );

  if (!program) return null;

  return (
    <div className="container-custom py-8">
      <h1 className="text-3xl font-extrabold mb-8">إدارة البرنامج: {program.title}</h1>

      {error && <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg text-sm mb-4">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-8">
          <form onSubmit={handleUpdate} className="card space-y-4">
            <h2 className="text-xl font-bold">تعديل البرنامج</h2>
            <div>
              <label className="block text-sm font-medium text-accent-700 mb-1">العنوان</label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="input-field" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-accent-700 mb-1">الوصف</label>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="input-field h-24 resize-none" />
            </div>
            <button type="submit" className="btn-primary">حفظ التغييرات</button>
          </form>

          <form onSubmit={handleAddVideo} className="card space-y-4">
            <h2 className="text-xl font-bold">إضافة فيديو</h2>
            <div>
              <label className="block text-sm font-medium text-accent-700 mb-1">عنوان الفيديو</label>
              <input type="text" value={videoTitle} onChange={(e) => setVideoTitle(e.target.value)} className="input-field" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-accent-700 mb-1">رابط الفيديو</label>
              <input type="url" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} className="input-field" placeholder="https://vimeo.com/..." required />
            </div>
            <div>
              <label className="block text-sm font-medium text-accent-700 mb-1">رابط الصورة المصغرة</label>
              <input type="url" value={thumbnailUrl} onChange={(e) => setThumbnailUrl(e.target.value)} className="input-field" placeholder="https://..." />
            </div>
            <button type="submit" className="btn-primary">إضافة الفيديو</button>
          </form>

          <form onSubmit={handleAddNutrition} className="card space-y-4">
            <h2 className="text-xl font-bold">إضافة خطة غذائية</h2>
            <div>
              <label className="block text-sm font-medium text-accent-700 mb-1">عنوان الخطة</label>
              <input type="text" value={nutritionTitle} onChange={(e) => setNutritionTitle(e.target.value)} className="input-field" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-accent-700 mb-1">رابط ملف PDF</label>
              <input type="url" value={pdfUrl} onChange={(e) => setPdfUrl(e.target.value)} className="input-field" placeholder="https://..." required />
            </div>
            <button type="submit" className="btn-primary">إضافة الخطة</button>
          </form>
        </div>

        <div className="space-y-8">
          <div className="card">
            <h2 className="text-xl font-bold mb-4">الفيديوهات ({program.videos.length})</h2>
            {program.videos.length === 0 ? (
              <p className="text-accent-500">لا توجد فيديوهات بعد</p>
            ) : (
              <div className="space-y-3">
                {program.videos.map((video, i) => (
                  <div key={video.id} className="flex items-start gap-3 bg-accent-50 rounded-lg p-3">
                    <span className="text-accent-400 text-sm font-medium mt-1">{i + 1}.</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{video.title}</p>
                      <a href={video.videoUrl} target="_blank" rel="noreferrer" className="text-primary-600 text-xs hover:underline truncate block">
                        {video.videoUrl}
                      </a>
                    </div>
                    <button onClick={() => handleRemoveVideo(video.id)} className="text-red-500 hover:text-red-700 text-sm flex-shrink-0">حذف</button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <h2 className="text-xl font-bold mb-4">الخطط الغذائية ({program.nutritionPlans.length})</h2>
            {program.nutritionPlans.length === 0 ? (
              <p className="text-accent-500">لا توجد خطط غذائية بعد</p>
            ) : (
              <div className="space-y-3">
                {program.nutritionPlans.map((np) => (
                  <div key={np.id} className="flex items-center gap-3 bg-accent-50 rounded-lg p-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{np.title}</p>
                      <a href={np.pdfUrl} target="_blank" rel="noreferrer" className="text-primary-600 text-xs hover:underline truncate block">
                        {np.pdfUrl}
                      </a>
                    </div>
                    <button onClick={() => handleRemoveNutrition(np.id)} className="text-red-500 hover:text-red-700 text-sm flex-shrink-0">حذف</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
