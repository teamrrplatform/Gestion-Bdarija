import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Menu, X, GraduationCap, BookOpen, ArrowLeft,
  CheckCircle2, Scale, Building2,
  Calculator, Monitor, Megaphone, FileText,
  ChartNoAxesCombined, Laptop, BriefcaseBusiness
} from "lucide-react";
import { supabase } from "../lib/supabase";

interface ModuleRow {
  code: string;
  name: string;
  description: string;
  icon: string;
  color: string;
}

const iconComponents = {
  BriefcaseBusiness, Scale, Building2, Calculator, Monitor,
  Megaphone, FileText, ChartNoAxesCombined, Laptop,
};

const fallbackModules = [
  { code: "M101", name: "Métier et formation", description: "Découverte du secteur de la gestion, de l'environnement de l'entreprise et du cursus.", icon: "BriefcaseBusiness", color: "green" },
  { code: "M102", name: "Droit fondamental", description: "Bases juridiques, droit commercial, droit des obligations et cadre légal des sociétés.", icon: "Scale", color: "blue" },
  { code: "M103", name: "Management des organisations", description: "Structure de l'entreprise, fonctions de direction, organisation et prise de décision.", icon: "Building2", color: "purple" },
  { code: "M104", name: "Comptabilité générale 1", description: "Concepts de base, bilan, compte de produits et charges (CPC) et écritures courantes.", icon: "Calculator", color: "green" },
  { code: "M105", name: "Gestion électronique des données", description: "Maîtrise des outils bureautiques (Excel avancé, Word) et traitement des données.", icon: "Monitor", color: "blue" },
  { code: "M106", name: "Marketing", description: "Étude de marché, comportement du consommateur et marketing mix (4P).", icon: "Megaphone", color: "purple" },
  { code: "M107", name: "Comptabilité générale 2", description: "Travaux d'inventaire, amortissements, provisions et régularisations de fin d'exercice.", icon: "Calculator", color: "green" },
  { code: "M108", name: "Écrits professionnels", description: "Rédaction de courriers commerciaux, rapports, comptes rendus et notes de service.", icon: "FileText", color: "blue" },
  { code: "M109", name: "Statistique", description: "Statistique descriptive, analyse de données chiffrées et indices économiques.", icon: "ChartNoAxesCombined", color: "purple" },
  { code: "M110", name: "Logiciel de Gestion Commerciale, Comptable", description: "Pratique sur des progiciels de gestion (type Sage) pour la facturation et la comptabilité.", icon: "Laptop", color: "green" },
];

const colors = {
  green: {
    icon: "bg-green-50 text-green-600",
    code: "bg-green-50 text-green-700",
    line: "bg-green-500",
  },
  blue: {
    icon: "bg-blue-50 text-blue-600",
    code: "bg-blue-50 text-blue-700",
    line: "bg-blue-500",
  },
  purple: {
    icon: "bg-purple-50 text-purple-600",
    code: "bg-purple-50 text-purple-700",
    line: "bg-purple-500",
  },
};

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [modules, setModules] = useState<ModuleRow[]>(fallbackModules);
  const navigate = useNavigate();

  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    const fetchModules = async () => {
      const { data, error } = await supabase
        .from("modules")
        .select("*")
        .order("id", { ascending: true });

      if (error) {
        console.error("Error fetching modules:", error);
      } else {
        setModules(data);
      }
    };

    fetchModules();
  }, []);

  const handleModuleClick = (code: string) => {
    navigate(`/module/${code}`);
  };

  return (
    <main dir="rtl" className="min-h-screen bg-white text-slate-900">

      {/* NAVBAR */}
      <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">

          <button
            onClick={() => setMenuOpen(true)}
            aria-label="فتح القائمة"
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-50 text-slate-700 transition hover:bg-green-50 hover:text-green-600"
          >
            <Menu size={24} />
          </button>

          <a href="#" className="flex items-center gap-2 text-xl font-black">
            <GraduationCap className="h-9 w-9 text-green-600" />
            <span>RR <span className="text-blue-800">GESTION</span></span>
          </a>

          <a
            href="#modules"
            className="hidden rounded-xl bg-purple-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-purple-700 sm:block"
          >
            الموديلات
          </a>

          <button
            onClick={() => setMenuOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-600 sm:hidden"
            aria-label="فتح القائمة"
          >
            <Menu size={21} />
          </button>
        </div>
      </header>

      {/* SIDE DRAWER */}
      <div
        onClick={closeMenu}
        className={`fixed inset-0 z-50 bg-slate-950/40 transition-opacity duration-300 ${
          menuOpen ? "visible opacity-100" : "invisible opacity-0"
        }`}
      />

      <aside
        dir="rtl"
        className={`fixed right-0 top-0 z-[60] flex h-full w-[300px] max-w-[85vw] flex-col bg-white p-6 shadow-2xl transition-transform duration-300 ${
          menuOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="mb-10 flex items-center justify-between">
          <div className="flex items-center gap-2 font-black text-xl">
            <GraduationCap className="h-9 w-9 text-green-600" />
            <span>RR <span className="text-blue-800">GESTION</span></span>
          </div>

          <button
            onClick={closeMenu}
            className="rounded-xl bg-slate-100 p-2 text-slate-600 hover:bg-red-50 hover:text-red-500"
            aria-label="إغلاق القائمة"
          >
            <X size={21} />
          </button>
        </div>

        <p className="mb-4 text-xs font-bold text-slate-400">
          MENU PRINCIPAL
        </p>

        <nav className="space-y-2">
          <a href="#" onClick={closeMenu} className="flex items-center gap-3 rounded-xl bg-green-50 p-4 font-bold text-green-700">
            <BookOpen size={20} />
            الرئيسية
          </a>

          <a href="#modules" onClick={closeMenu} className="flex items-center gap-3 rounded-xl p-4 text-slate-600 transition hover:bg-blue-50 hover:text-blue-600">
            <GraduationCap size={20} />
            الموديلات
          </a>

          <a href="#about" onClick={closeMenu} className="flex items-center gap-3 rounded-xl p-4 text-slate-600 transition hover:bg-purple-50 hover:text-purple-600">
            <CheckCircle2 size={20} />
            حول المنصة
          </a>
        </nav>

        <div className="mt-auto rounded-2xl bg-gradient-to-br from-green-50 to-blue-50 p-5">
          <GraduationCap className="mb-3 text-green-600" size={30} />
          <h3 className="font-black">تعلم بذكاء</h3>
          <p className="mt-2 text-sm leading-7 text-slate-500">
            كل ما تحتاجه لتطوير مستواك والاستعداد للنجاح.
          </p>
        </div>
      </aside>

      {/* HERO */}
      <section id="home" className="relative overflow-hidden bg-gradient-to-bl from-green-50 via-white to-blue-50">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-20 md:grid-cols-2 md:py-28">

          <div className="space-y-7">
            <span className="inline-flex items-center gap-2 rounded-full bg-green-100 px-4 py-2 text-sm font-bold text-green-700">
              <CheckCircle2 size={16} />
              Votre réussite commence ici
            </span>

            <h1 className="text-4xl font-black leading-tight md:text-6xl">
              RR <span className="text-blue-800">GESTION</span>
              <br />
              تعلم بذكاء و
              <span className="text-green-600"> استعد للنجاح</span>
            </h1>

            <p className="max-w-xl text-lg leading-9 text-slate-500">
              منصة تعليمية تساعدك على فهم دروس التسيير،
              تطوير مهاراتك والاستعداد الجيد لامتحاناتك.
            </p>

            <a
              href="#modules"
              className="inline-flex items-center gap-3 rounded-xl bg-green-600 px-8 py-4 font-bold text-white shadow-lg shadow-green-200 transition hover:-translate-y-1 hover:bg-green-700"
            >
              اكتشف الموديلات
              <ArrowLeft size={20} />
            </a>
          </div>

          <div className="flex items-center justify-center">
            <div className="relative flex h-64 w-64 items-center justify-center rounded-[3rem] border border-white bg-white/70 shadow-2xl backdrop-blur-xl md:h-80 md:w-80">
              <div className="absolute inset-4 rounded-full bg-gradient-to-tr from-green-100 to-blue-100 blur-2xl" />
              <GraduationCap className="relative h-36 w-36 text-blue-700 md:h-48 md:w-48" />
              <div className="absolute bottom-8 right-5 rounded-2xl bg-green-500 p-4 text-white shadow-xl">
                <BookOpen size={30} />
              </div>
            </div>
          </div>

        </div>
      </section>

      
      
    {/* MODULES */}
    <section id="modules" className="mx-auto max-w-7xl px-5 py-24">

      <div className="mb-12 text-center">
        <div className="mx-auto mb-4 h-1.5 w-20 rounded-full bg-gradient-to-l from-purple-500 to-green-500" />

        <h2 className="text-3xl font-black md:text-4xl">
          Nos Modules
        </h2>

        <p className="mt-3 text-slate-500">
          اختر الموديل وابدأ التعلم
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

        {modules.map((module) => {
          const Icon = iconComponents[module.icon as keyof typeof iconComponents];
          const color = colors[module.color as keyof typeof colors];

          return (
            <button
              key={module.code}
              type="button"
              onClick={() => handleModuleClick(module.code)}
              className="group flex min-h-[210px] flex-col items-center justify-center gap-5 rounded-3xl border border-slate-100 bg-white p-6 text-center shadow-sm transition-all duration-300 hover:-translate-y-2 hover:border-green-200 hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-green-500"
            >

              <div className={`flex h-20 w-20 items-center justify-center rounded-3xl transition-all duration-300 group-hover:scale-110 group-hover:rotate-3 ${color.icon}`}>
                <Icon size={42} strokeWidth={1.8} />
              </div>

              <div className="space-y-2">
                <span className={`text-xs font-black ${color.code.split(" ").at(-1)}`}>
                  {module.code}
                </span>

                <h3 className="text-base font-extrabold leading-7 text-slate-800 transition group-hover:text-green-700">
                  {module.name}
                </h3>
              </div>

            </button>
          );
        })}

      </div>
    </section>

      {/* FOOTER */}
      <footer id="about" className="border-t border-slate-100 bg-slate-50 py-8 text-center">
        <p className="font-black text-blue-900">RR GESTION</p>
        <p className="mt-2 text-sm text-slate-400">
          © 2026 RR GESTION. Tous droits réservés.
        </p>
      </footer>

    </main>
  );
}
