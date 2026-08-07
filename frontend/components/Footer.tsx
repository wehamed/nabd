export default function Footer() {
  return (
    <footer className="bg-accent-900 text-accent-300 py-12">
      <div className="container-custom">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <h3 className="text-white text-lg font-bold mb-4">FitPro</h3>
            <p className="text-sm leading-relaxed">
              منصة متكاملة للتدريب الرياضي عبر الإنترنت. نوفر لك برامج تدريب احترافية، فيديوهات تعليمية، وخطط غذائية مخصصة.
            </p>
          </div>
          <div>
            <h3 className="text-white text-lg font-bold mb-4">روابط سريعة</h3>
            <ul className="space-y-2 text-sm">
              <li><a href="/" className="hover:text-primary-400 transition-colors">الرئيسية</a></li>
              <li><a href="/pricing" className="hover:text-primary-400 transition-colors">الباقات</a></li>
              <li><a href="/login" className="hover:text-primary-400 transition-colors">تسجيل الدخول</a></li>
              <li><a href="/register" className="hover:text-primary-400 transition-colors">إنشاء حساب</a></li>
            </ul>
          </div>
          <div>
            <h3 className="text-white text-lg font-bold mb-4">تواصل معنا</h3>
            <p className="text-sm">support@fitpro.com</p>
          </div>
        </div>
        <div className="border-t border-accent-700 mt-8 pt-8 text-center text-sm">
          <p>© {new Date().getFullYear()} FitPro. جميع الحقوق محفوظة.</p>
        </div>
      </div>
    </footer>
  );
}
