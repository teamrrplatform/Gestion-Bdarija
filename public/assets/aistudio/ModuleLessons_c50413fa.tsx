import { useEffect, useState } from "react";
import { ArrowLeft, BookOpen, ChevronRight, GraduationCap, Menu, X } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "../lib/supabase";

interface ModuleRow {
  code: string;
  name: string;
  description: string;
}

interface LessonRow {
  id: string;
  title: string;
  created_at: string;
}

export default function ModuleLessons() {
  const { moduleCode } = useParams();
  const navigate = useNavigate();
  const [module, setModule] = useState<ModuleRow | null>(null);
  const [lessons, setLessons] = useState<LessonRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!moduleCode) return;

    const fetchModuleLessons = async () => {
      setLoading(true);
      setError("");

      const [{ data: moduleData, error: moduleError }, { data: lessonData, error: lessonError }] =
        await Promise.all([
          supabase
            .from("modules")
            .select("code,name,description")
            .eq("code", moduleCode)
            .eq("is_published", true)
            .maybeSingle(),
          supabase
            .from("lessons")
            .select("id,title,created_at")
            .eq("module_code", moduleCode)
            .eq("is_published", true)
            .order("created_at", { ascending: true }),
        ]);

      if (moduleError || lessonError) {
        setError(moduleError?.message || lessonError?.message || "خطأ فـ تحميل الدروس");
      } else {
        setModule(moduleData);
        setLessons(lessonData ?? []);
      }

      setLoading(false);
    };

    fetchModuleLessons();
  }, [moduleCode]);

  return (
    <main dir="rtl" className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-700"
            aria-label="فتح القائمة"
          >
            <Menu size={22} />
          </button>

          <button
            type="button"
            onClick={() => navigate("/")}
            className="flex items-center gap-2 text-lg font-black"
          >
            <GraduationCap className="text-green-600" />
            <span>RR <span className="text-blue-800">GESTION</span></span>
          </button>

          <button
            type="button"
            onClick={() => navigate("/")}
            className="rounded-xl bg-slate-100 p-3 text-slate-600 hover:text-green-700"
            aria-label="الرجوع للرئيسية"
          >
            <ArrowLeft size={20} />
          </button>
        </div>
      </header>

      {menuOpen && (
        <button
          type="button"
          aria-label="إغلاق القائمة"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/30"
        />
      )}

      <aside
        className={`fixed right-0 top-0 z-50 h-full w-[280px] bg-white p-6 shadow-2xl transition-transform ${
          menuOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <button
          type="button"
          onClick={() => setMenuOpen(false)}
          className="mr-auto block rounded-xl bg-slate-100 p-2"
          aria-label="إغلاق القائمة"
        >
          <X size={21} />
        </button>
        <nav className="mt-8 space-y-2">
          <button onClick={() => navigate("/")} className="w-full rounded-xl p-4 text-right font-bold hover:bg-green-50">
            الرئيسية
          </button>
        </nav>
      </aside>

      <section className="mx-auto max-w-5xl px-5 py-14">
        <div className="mb-10 rounded-3xl bg-gradient-to-bl from-green-50 to-blue-50 p-7 md:p-10">
          <span className="text-sm font-black text-green-700">{moduleCode}</span>
          <h1 className="mt-2 text-3xl font-black md:text-4xl">
            {loading ? "جاري التحميل..." : module?.name ?? "الموديل غير موجود"}
          </h1>
          {module?.description && (
            <p className="mt-4 max-w-2xl leading-8 text-slate-600">{module.description}</p>
          )}
        </div>

        {error && (
          <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-4 font-bold text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-3xl bg-white p-8 text-center text-slate-500">جاري تحميل الدروس...</div>
        ) : lessons.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <BookOpen className="mx-auto mb-4 text-slate-400" size={42} />
            <p className="font-black text-slate-600">مازال ما كايناش دروس منشورة فهاد الموديل</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {lessons.map((lesson, index) => (
              <button
                key={lesson.id}
                type="button"
                onClick={() => navigate(`/module/${moduleCode}/lesson/${lesson.id}`)}
                className="group flex items-center gap-4 rounded-2xl border border-slate-100 bg-white p-5 text-right shadow-sm transition hover:-translate-y-1 hover:border-green-200 hover:shadow-lg"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-green-50 font-black text-green-700">
                  {index + 1}
                </div>

                <div className="min-w-0 flex-1">
                  <h2 className="font-black text-slate-800 group-hover:text-green-700">{lesson.title}</h2>
                  <p className="mt-1 text-xs text-slate-400">درس تفاعلي</p>
                </div>

                <ChevronRight className="rotate-180 text-slate-400 transition group-hover:text-green-600" size={22} />
              </button>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
