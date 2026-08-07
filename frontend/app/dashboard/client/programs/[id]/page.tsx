"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api, Program } from "@/lib/api";

export default function ClientProgramDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [program, setProgram] = useState<Program | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentVideo, setCurrentVideo] = useState<{ title: string; url: string } | null>(null);

  useEffect(() => {
    api.client.program(id).then((res) => {
      setProgram(res.data);
      if (res.data.videos.length > 0) {
        setCurrentVideo({ title: res.data.videos[0].title, url: res.data.videos[0].videoUrl });
      }
      setLoading(false);
    }).catch((err) => {
      alert(err.message);
      router.push("/dashboard/client/programs");
    });
  }, [id]);

  if (loading) return (
    <div className="flex justify-center py-20">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>
  );

  if (!program) return null;

  return (
    <div className="container-custom py-8">
      <button onClick={() => router.back()} className="text-primary-600 hover:underline mb-4 inline-block">
        &larr; العودة إلى البرامج
      </button>

      <h1 className="text-3xl font-extrabold mb-6">{program.title}</h1>
      {program.description && <p className="text-accent-600 mb-8">{program.description}</p>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          {currentVideo ? (
            <div className="card">
              <h2 className="text-xl font-bold mb-4">{currentVideo.title}</h2>
              <div className="aspect-video bg-accent-100 rounded-lg overflow-hidden">
                <iframe
                  src={currentVideo.url}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          ) : (
            <div className="card text-center py-12">
              <p className="text-accent-500">لا توجد فيديوهات في هذا البرنامج بعد</p>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="card">
            <h2 className="text-lg font-bold mb-4">قائمة الفيديوهات</h2>
            {program.videos.length === 0 ? (
              <p className="text-accent-500 text-sm">لا توجد فيديوهات</p>
            ) : (
              <div className="space-y-2">
                {program.videos.map((video, i) => (
                  <button
                    key={video.id}
                    onClick={() => setCurrentVideo({ title: video.title, url: video.videoUrl })}
                    className={`w-full text-right p-3 rounded-lg transition-colors text-sm ${currentVideo?.url === video.videoUrl ? "bg-primary-50 text-primary-700 font-semibold" : "bg-accent-50 hover:bg-accent-100 text-accent-700"}`}
                  >
                    <span className="text-accent-400 ml-2">{i + 1}.</span>
                    {video.title}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <h2 className="text-lg font-bold mb-4">الخطط الغذائية</h2>
            {program.nutritionPlans.length === 0 ? (
              <p className="text-accent-500 text-sm">لا توجد خطط غذائية</p>
            ) : (
              <div className="space-y-2">
                {program.nutritionPlans.map((np) => (
                  <a
                    key={np.id}
                    href={np.pdfUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-3 p-3 rounded-lg bg-accent-50 hover:bg-accent-100 transition-colors"
                  >
                    <svg className="w-5 h-5 text-primary-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <span className="text-sm font-medium">{np.title}</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
