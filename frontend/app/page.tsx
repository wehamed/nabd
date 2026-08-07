import Link from "next/link";

export default function LandingPage() {
  return (
    <>
      <section className="bg-gradient-to-br from-primary-50 via-white to-accent-50 py-20 md:py-32">
        <div className="container-custom text-center">
          <h1 className="text-4xl md:text-6xl font-extrabold text-accent-900 mb-6 leading-tight">
            منصة التدريب الرياضي
            <span className="text-primary-600 block">المتكاملة</span>
          </h1>
          <p className="text-lg md:text-xl text-accent-600 max-w-2xl mx-auto mb-10 leading-relaxed">
            حوّل تدريباتك إلى تجربة احترافية مع برامج تدريب مخصصة، فيديوهات تعليمية، وخطط غذائية من نخبة المدربين
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/register" className="btn-primary text-lg px-8 py-4">
              ابدأ الآن مجاناً
            </Link>
            <Link href="/pricing" className="btn-outline text-lg px-8 py-4">
              عرض الباقات
            </Link>
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="container-custom">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-16">مميزات المنصة</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="card text-center">
              <div className="w-16 h-16 bg-primary-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <svg className="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-3">فيديوهات تدريبية</h3>
              <p className="text-accent-600 leading-relaxed">
                مكتبة متكاملة من الفيديوهات التدريبية عالية الجودة، يمكنك مشاهدتها في أي وقت ومن أي جهاز
              </p>
            </div>
            <div className="card text-center">
              <div className="w-16 h-16 bg-primary-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <svg className="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-3">خطط غذائية</h3>
              <p className="text-accent-600 leading-relaxed">
                خطط غذائية مخصصة مع ملفات PDF قابلة للتحميل، مصممة حسب أهدافك التدريبية
              </p>
            </div>
            <div className="card text-center">
              <div className="w-16 h-16 bg-primary-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <svg className="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-3">متابعة شخصية</h3>
              <p className="text-accent-600 leading-relaxed">
                تواصل مباشر مع المدربين ومتابعة مستمرة لتقدمك لتحقيق أفضل النتائج
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-accent-50 py-20">
        <div className="container-custom text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">ابدأ رحلة تحولك اليوم</h2>
          <p className="text-lg text-accent-600 max-w-2xl mx-auto mb-10">
            انضم إلى آلاف المتدربين الذين يحققون أهدافهم الرياضية مع FitPro
          </p>
          <Link href="/register" className="btn-primary text-lg px-8 py-4">
            اشترك الآن وابدأ مجاناً
          </Link>
        </div>
      </section>
    </>
  );
}
