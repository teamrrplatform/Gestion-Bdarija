import { lazy, Suspense, useEffect, useState } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import Home from "./pages/Home";
import MobileBottomNav from "./components/MobileBottomNav";
import OfflineIndicator from "./components/OfflineIndicator";

import { routeLoaders } from "./lib/routePrefetch";

const Modules = lazy(routeLoaders.modules);
const ModuleLessons = lazy(routeLoaders.moduleLessons);
const LessonPrototype = lazy(routeLoaders.lessonPrototype);
const Dashboard = lazy(routeLoaders.dashboard);
const Subscribe = lazy(routeLoaders.subscribe);
const Login = lazy(routeLoaders.login);
const AdminLessons = lazy(routeLoaders.adminLessons);
const AdminUsers = lazy(routeLoaders.adminUsers);
const AdminInstagramStudio = lazy(routeLoaders.adminStudio);
const AdminWorksheetStudio = lazy(routeLoaders.adminWorksheet);

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const behavior: ScrollBehavior = prefersReducedMotion ? "auto" : "smooth";

    const rafId = window.requestAnimationFrame(() => {
      if (hash) {
        const target = document.getElementById(hash.slice(1));
        if (target) {
          target.scrollIntoView({ behavior, block: "start" });
          return;
        }
      }

      if (window.scrollY > 0 || window.scrollX > 0) {
        window.scrollTo({ top: 0, left: 0, behavior });
      }
    });

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [pathname, hash]);

  return null;
}

function PageLoader() {
  const [showSkeleton, setShowSkeleton] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setShowSkeleton(true);
    }, 220);
    return () => {
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50">
      <div className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-blue-100/70">
        <div className="animate-top-progress h-full w-1/2 rounded-full bg-gradient-to-r from-blue-600 via-emerald-500 to-blue-600" />
      </div>
      {showSkeleton && (
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
          <div className="space-y-4">
            <div className="h-6 w-44 animate-pulse rounded-lg bg-slate-200/70" />
            <div className="h-24 animate-pulse rounded-2xl border border-slate-200/70 bg-white/80" />
            <div className="h-24 animate-pulse rounded-2xl border border-slate-200/70 bg-white/60" />
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/modules" element={<Modules />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/subscribe" element={<Subscribe />} />
          <Route path="/login" element={<Login />} />
          <Route path="/admin/lessons" element={<AdminLessons />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/studio" element={<AdminInstagramStudio />} />
          <Route path="/admin/worksheet" element={<AdminWorksheetStudio />} />
          <Route path="/module/:moduleCode" element={<ModuleLessons />} />
          <Route
            path="/module/:moduleCode/lesson/:lessonId"
            element={<LessonPrototype />}
          />
          <Route path="*" element={<Home />} />
        </Routes>
      </Suspense>
      <MobileBottomNav />
      <OfflineIndicator />
    </BrowserRouter>
  );
}
