const loadModules = () => import("../pages/Modules");
const loadModuleLessons = () => import("../pages/ModuleLessons");
const loadLessonPrototype = () => import("../pages/LessonPrototype");
const loadDashboard = () => import("../pages/Dashboard");
const loadSubscribe = () => import("../pages/Subscribe");
const loadLogin = () => import("../pages/Login");
const loadAdminLessons = () => import("../pages/AdminLessons");
const loadAdminUsers = () => import("../pages/AdminUsers");
const loadAdminStudio = () => import("../pages/AdminInstagramStudio");
const loadAdminWorksheet = () => import("../pages/AdminWorksheetStudio");

export const routeLoaders = {
  modules: loadModules,
  moduleLessons: loadModuleLessons,
  lessonPrototype: loadLessonPrototype,
  dashboard: loadDashboard,
  subscribe: loadSubscribe,
  login: loadLogin,
  adminLessons: loadAdminLessons,
  adminUsers: loadAdminUsers,
  adminStudio: loadAdminStudio,
  adminWorksheet: loadAdminWorksheet,
};

const prefetchedKeys = new Set<string>();

function triggerOnce(key: string, loader: () => Promise<unknown>): void {
  if (prefetchedKeys.has(key)) return;
  prefetchedKeys.add(key);
  void loader().catch(() => {
    prefetchedKeys.delete(key);
  });
}

export function prefetchRoute(path: string): void {
  const cleanPath = path.split("?")[0].split("#")[0];
  if (cleanPath === "/modules") {
    triggerOnce("modules", loadModules);
    return;
  }
  if (cleanPath === "/dashboard") {
    triggerOnce("dashboard", loadDashboard);
    return;
  }
  if (cleanPath === "/subscribe") {
    triggerOnce("subscribe", loadSubscribe);
    return;
  }
  if (cleanPath === "/login") {
    triggerOnce("login", loadLogin);
    return;
  }
  if (cleanPath.startsWith("/admin/users")) {
    triggerOnce("adminUsers", loadAdminUsers);
    return;
  }
  if (cleanPath.startsWith("/admin/lessons")) {
    triggerOnce("adminLessons", loadAdminLessons);
    return;
  }
  if (cleanPath.startsWith("/admin/studio")) {
    triggerOnce("adminStudio", loadAdminStudio);
    return;
  }
  if (cleanPath.startsWith("/admin/worksheet")) {
    triggerOnce("adminWorksheet", loadAdminWorksheet);
    return;
  }
  if (cleanPath.includes("/lesson/") && cleanPath.startsWith("/module/")) {
    triggerOnce("lessonPrototype", loadLessonPrototype);
    return;
  }
  if (cleanPath.startsWith("/module/")) {
    triggerOnce("moduleLessons", loadModuleLessons);
  }
}

export function warmStudentRoutes(): void {
  triggerOnce("modules", loadModules);
  triggerOnce("moduleLessons", loadModuleLessons);
  triggerOnce("lessonPrototype", loadLessonPrototype);
}

