import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import MobileBottomNav from "./components/MobileBottomNav";
import OfflineIndicator from "./components/OfflineIndicator";

const Modules = lazy(() => import("./pages/Modules"));
const ModuleLessons = lazy(() => import("./pages/ModuleLessons"));
const LessonPrototype = lazy(() => import("./pages/LessonPrototype"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Subscribe = lazy(() => import("./pages/Subscribe"));
const Login = lazy(() => import("./pages/Login"));
const AdminLessons = lazy(() => import("./pages/AdminLessons"));
const AdminUsers = lazy(() => import("./pages/AdminUsers"));
const AdminInstagramStudio = lazy(() => import("./pages/AdminInstagramStudio"));
const AdminWorksheetStudio = lazy(() => import("./pages/AdminWorksheetStudio"));

function PageLoader() {
  return (
    <div
      dir="rtl"
      className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-4"
    >
      <div className="flex flex-col items-center gap-3">
        <div className="h-9 w-9 animate-spin rounded-full border-3 border-blue-200 border-t-blue-600" />
        <p className="text-xs font-bold text-slate-500">جاري التحميل...</p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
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
