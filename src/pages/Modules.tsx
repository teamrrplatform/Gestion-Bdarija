import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  Calculator,
  ChartNoAxesCombined,
  CheckCircle2,
  ChevronLeft,
  FileText,
  Laptop,
  Megaphone,
  Monitor,
  Scale,
  Search,
  X,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import {
  LESSONS_CATALOG,
  MODULES_CATALOG,
  type ModuleCategory,
  type ModuleRow,
} from "../data/curriculum";
import { isPaidSubscriptionActive, type StudentProfileRecord } from "../lib/accessControl";
import {
  fetchCurrentUserProfile,
  fetchModules,
  fetchPublishedLessonCounts,
} from "../lib/supabase";

const iconComponents = {
  BriefcaseBusiness,
  Scale,
  Building2,
  Calculator,
  Monitor,
  Megaphone,
  FileText,
  ChartNoAxesCombined,
  Laptop,
};

const categoryAccentMap: Record<
  ModuleCategory,
  { iconBox: string; codeText: string }
> = {
  accounting: {
    iconBox: "bg-emerald-50 text-emerald-700",
    codeText: "text-emerald-700",
  },
  management: {
    iconBox: "bg-blue-100 text-blue-600",
    codeText: "text-blue-600",
  },
  law_comm: {
    iconBox: "bg-amber-50 text-amber-700",
    codeText: "text-amber-700",
  },
};

type FilterValue = "all" | "ready" | ModuleCategory;

const filterTabs: { id: FilterValue; label: string }[] = [
  { id: "all", label: "الكل" },
  { id: "ready", label: "جاهزة دابا" },
  { id: "accounting", label: "المحاسبة" },
  { id: "management", label: "التدبير" },
  { id: "law_comm", label: "القانون" },
];

export default function Modules() {
  const [modules, setModules] = useState<ModuleRow[]>(MODULES_CATALOG);
  const [lessonCounts, setLessonCounts] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    LESSONS_CATALOG.forEach((lesson) => {
      initial[lesson.module_code] = (initial[lesson.module_code] ?? 0) + 1;
    });
    return initial;
  });
  const [activeCategory, setActiveCategory] = useState<FilterValue>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [userProfile, setUserProfile] = useState<StudentProfileRecord | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    Promise.all([
      fetchModules(),
      fetchPublishedLessonCounts(),
      fetchCurrentUserProfile(),
    ]).then(([data, counts, profileRes]) => {
      if (!mounted) return;
      if (data.length > 0) {
        setModules(data);
      }
      setLessonCounts(counts);
      setUserProfile(profileRes.profile);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const getLessonCount = (code: string) => lessonCounts[code] ?? 0;

  const filteredModules = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return modules.filter((mod) => {
      const count = lessonCounts[mod.code] ?? 0;
      const matchesCategory =
        activeCategory === "all" ||
        (activeCategory === "ready" ? count > 0 : mod.category === activeCategory);
      const matchesSearch =
        !query ||
        mod.code.toLowerCase().includes(query) ||
        mod.name.toLowerCase().includes(query) ||
        mod.name_ar.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [modules, lessonCounts, activeCategory, searchQuery]);

  return (
    <div dir="rtl" className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {/* Clean Breadcrumb */}
        <div className="mb-6 flex items-center justify-between gap-3 text-xs font-semibold text-slate-500">
          <nav aria-label="مسار التنقل" className="flex items-center gap-2">
            <Link to="/" className="font-bold text-blue-600 hover:underline">
              الرئيسية
            </Link>
            <ChevronLeft size={14} aria-hidden="true" />
            <span className="font-extrabold text-slate-900">الموديلات</span>
          </nav>

          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1 font-bold text-blue-600 hover:underline whitespace-nowrap"
          >
            تقدمي ونقاطي
            <ArrowLeft size={13} />
          </Link>
        </div>

        {/* Clean Header & Search */}
        <div className="mb-6 flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-black text-slate-900 sm:text-3xl">
              الموديلات الدراسية
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              اختار الموديل ديالك وشوف الدروس اللي فيه.
            </p>
          </div>

          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث بالرمز أو الاسم..."
              aria-label="ابحث في الموديلات"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-10 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none sm:w-72"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="مسح البحث"
                className="absolute left-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>

        {/* Simple Single-Row Filter Tabs */}
        <div
          role="tablist"
          aria-label="تصفية الموديلات"
          className="mb-7 inline-flex flex-wrap items-center gap-1 rounded-xl border border-blue-200 bg-white p-1"
        >
          {filterTabs.map((tab) => {
            const isActive = activeCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCategory(tab.id)}
                className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 hover:bg-blue-50 hover:text-blue-700"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Clean Modules Grid */}
        {filteredModules.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="font-bold text-slate-700">ما لقيناش موديل بهاد البحث.</p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory("all");
                setSearchQuery("");
              }}
              className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
            >
              عرض الكل
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredModules.map((module) => {
              const Icon =
                iconComponents[module.icon as keyof typeof iconComponents] ?? BookOpen;
              const accent = categoryAccentMap[module.category] ?? categoryAccentMap.management;
              const lessonsCount = getLessonCount(module.code);

              return (
                <button
                  key={module.code}
                  type="button"
                  onClick={() => navigate(`/module/${module.code}`)}
                  className="group flex flex-col justify-between rounded-2xl border border-blue-200 bg-blue-50/35 p-6 text-right transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-400 hover:bg-blue-50/75 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  <div>
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <span className={`font-mono-num text-xs font-extrabold ${accent.codeText}`}>
                        {module.code} · {module.categoryLabel}
                      </span>

                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${accent.iconBox}`}
                      >
                        <Icon size={22} strokeWidth={1.9} />
                      </div>
                    </div>

                    <h2
                      dir="ltr"
                      className="text-right text-base font-extrabold text-blue-900 transition-colors group-hover:text-blue-600"
                    >
                      {module.name}
                    </h2>
                    <p className="mt-1 text-sm font-bold text-slate-700">
                      {module.name_ar}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-blue-100 pt-4 text-xs font-bold">
                    <div className="flex flex-wrap items-center gap-2">
                      {lessonsCount > 0 ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-700 tabular-nums">
                          <CheckCircle2 size={14} />
                          {lessonsCount} {lessonsCount === 1 ? "درس جاهز" : "دروس جاهزة"}
                        </span>
                      ) : (
                        <span className="text-slate-400">قريباً</span>
                      )}
                      {userProfile &&
                        userProfile.role !== "admin" &&
                        isPaidSubscriptionActive(userProfile, module.code) && (
                          <span className="text-blue-600">· مفعّل فـ اشتراكك</span>
                        )}
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 transition-colors whitespace-nowrap ${
                        lessonsCount > 0
                          ? "bg-blue-600 text-white group-hover:bg-blue-700"
                          : "bg-blue-100 text-blue-700 group-hover:bg-blue-600 group-hover:text-white"
                      }`}
                    >
                      {lessonsCount > 0 ? "ادخل" : "عرض"}
                      <ArrowLeft
                        size={14}
                        className="transition-transform group-hover:-translate-x-0.5"
                      />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
