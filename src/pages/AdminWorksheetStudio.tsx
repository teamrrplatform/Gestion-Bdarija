import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Code2,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Instagram,
  Layers,
  Lock,
  LogOut,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import {
  DEFAULT_CHAT,
  MODULES_CATALOG,
} from "../data/curriculum";
import { type StudentProfileRecord } from "../lib/accessControl";
import {
  A4_PAGE_HEIGHT_PX,
  A4_PAGE_WIDTH_PX,
  buildPaginatedWorksheet,
  createWorksheetBlockId,
  downloadWorksheetPdf,
  generateWorksheetQrDataUrl,
  lessonToWorksheet,
  parseWorksheetJson,
  printWorksheetDirectly,
  serializeWorksheetForJson,
  WORKSHEET_PRESETS,
  WORKSHEET_THEMES,
  type BuiltWorksheetResult,
  type WorksheetBlock,
  type WorksheetData,
  type WorksheetFrameStyle,
  type WorksheetThemeId,
} from "../lib/worksheetPdf";
import {
  fetchAllAdminLessons,
  fetchCurrentUserProfile,
  isSupabaseConfigured,
  supabase,
  type AdminLessonRecord,
} from "../lib/supabase";

const BLOCKS_2080_ADVANCED: WorksheetBlock["type"][] = [
  "xray_anatomy",
  "mind_tree",
  "journal_entry",
  "bilan_map",
  "mistake_xray",
  "cheat_matrix",
];

const BLOCKS_CORE_ESSENTIALS: WorksheetBlock["type"][] = [
  "analogy",
  "flowchart",
  "t_account",
  "calc_cascade",
  "quiz_hook",
  "concept",
  "formula",
  "steps",
  "table",
  "comparison",
  "practice",
  "callout",
  "vocab",
];

const BLOCK_TYPE_LABELS: Record<WorksheetBlock["type"], string> = {
  xray_anatomy: "تشريح X-Ray للقاعدة",
  mind_tree: "خريطة ذهنية هرمية",
  journal_entry: "القيد اليومي المغربي",
  bilan_map: "خريطة الميزانية Bilan",
  mistake_xray: "كاشف الخطأ القاتل ❌/✅",
  cheat_matrix: "مصفوفة القرار السريع",
  analogy: "تشبيه واقعي (خطاف)",
  flowchart: "خطاطة / مسار بصري",
  t_account: "حساب T المحاسبي",
  calc_cascade: "سلسلة حساب / فاتورة",
  quiz_hook: "سؤال تفاعلي للجمهور",
  concept: "فكرة / شرح",
  formula: "قاعدة / معادلة",
  steps: "خطوات مرقمة",
  table: "جدول تطبيقي",
  comparison: "مقارنة عمودين",
  practice: "تطبيق + مساحة للحل",
  callout: "تنبيه / فخ امتحان",
  vocab: "قاموس مصطلحات",
};

type PromptGoalId =
  | "lesson_2080_master"
  | "lesson_explain"
  | "accounting_practice"
  | "reels_hook";

const PROMPT_GOAL_LABELS: Record<PromptGoalId, string> = {
  lesson_2080_master: "2080: ورقة مستقبلة (تشريح X-Ray + خريطة + قيد + كاشف فخ)",
  lesson_explain: "شرح درس كامل (تشبيه + خطاطة + تطبيق)",
  accounting_practice: "تمرين محاسبة (حساب T + سلسلة + فراغات للحل)",
  reels_hook: "فيديو قصير / Reels (سؤال خطاف + خطاطة)",
};

function wrapSinglePagePreviewDoc(pageHtml: string): string {
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800;900&family=IBM+Plex+Mono:wght@500;600;700&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: ${A4_PAGE_WIDTH_PX}px;
      height: ${A4_PAGE_HEIGHT_PX}px;
      overflow: hidden;
      background-color: #ffffff;
      font-family: 'Cairo', 'Segoe UI', Tahoma, Arial, sans-serif;
    }
  </style>
</head>
<body>${pageHtml}</body>
</html>`;
}

export default function AdminWorksheetStudio() {
  const [session, setSession] = useState<Session | null>(null);
  const [currentProfile, setCurrentProfile] =
    useState<StudentProfileRecord | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  const [worksheet, setWorksheet] = useState<WorksheetData>(
    () => WORKSHEET_PRESETS[0].data
  );
  const [activePresetId, setActivePresetId] = useState<string>(
    WORKSHEET_PRESETS[0].id
  );
  const [editorMode, setEditorMode] = useState<"manual" | "json">("manual");
  const [jsonDraft, setJsonDraft] = useState<string>(() =>
    serializeWorksheetForJson(WORKSHEET_PRESETS[0].data)
  );
  const [jsonError, setJsonError] = useState("");
  const [jsonApplied, setJsonApplied] = useState(false);
  const [promptGoal, setPromptGoal] = useState<PromptGoalId>("lesson_2080_master");
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const [adminLessons, setAdminLessons] = useState<AdminLessonRecord[]>([]);
  const [selectedImportLessonId, setSelectedImportLessonId] = useState<string>(
    "default-bilan"
  );

  const [builtResult, setBuiltResult] = useState<BuiltWorksheetResult | null>(
    null
  );
  const [buildingPreview, setBuildingPreview] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [printingPdf, setPrintingPdf] = useState(false);
  const [exportFeedback, setExportFeedback] = useState("");

  const previewContainerRef = useRef<HTMLDivElement | null>(null);
  const [previewContainerWidth, setPreviewContainerWidth] = useState<number>(620);

  const loadAdminState = async () => {
    const meRes = await fetchCurrentUserProfile();
    setCurrentProfile(meRes.profile);
    if (meRes.profile?.role === "admin") {
      const lessonsRes = await fetchAllAdminLessons();
      setAdminLessons(lessonsRes.lessons);
    }
  };

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setAuthChecked(true);
      return;
    }

    client.auth.getSession().then(async ({ data }) => {
      if (data.session) {
        const { error } = await client.auth.getUser();
        if (error) {
          await client.auth.signOut({ scope: "local" });
          setSession(null);
          setAuthChecked(true);
          return;
        }
      }
      setSession(data.session ?? null);
      setAuthChecked(true);
      void loadAdminState();
    });

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthChecked(true);
      void loadAdminState();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const el = previewContainerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const updateWidth = () => {
      const w = el.clientWidth;
      if (w > 120) setPreviewContainerWidth(w);
    };
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      void (async () => {
        setBuildingPreview(true);
        try {
          const qrDataUrl = worksheet.showQr
            ? await generateWorksheetQrDataUrl(
                worksheet.qrUrl || "https://gestion-bdarija.app"
              )
            : "";
          const result = await buildPaginatedWorksheet(worksheet, qrDataUrl);
          if (active) {
            setBuiltResult(result);
          }
        } finally {
          if (active) setBuildingPreview(false);
        }
      })();
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [worksheet]);

  const handleSignIn = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthLoading(true);
    setAuthError("");
    const { error } = await supabase.auth.signInWithPassword({
      email: authEmail.trim(),
      password: authPassword,
    });
    setAuthLoading(false);
    if (error) {
      setAuthError(error.message);
    } else {
      setAuthPassword("");
      void loadAdminState();
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  };

  const updateWorksheet = (updater: (prev: WorksheetData) => WorksheetData) => {
    setActivePresetId("");
    setWorksheet((prev) => {
      const next = updater(prev);
      return next;
    });
  };

  const applyPreset = (presetId: string) => {
    const found = WORKSHEET_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setActivePresetId(presetId);
    const cloned: WorksheetData = JSON.parse(JSON.stringify(found.data));
    setWorksheet(cloned);
    setJsonDraft(serializeWorksheetForJson(cloned));
    setJsonError("");
  };

  const handleImportFromLesson = () => {
    if (selectedImportLessonId === "default-bilan") {
      const converted = lessonToWorksheet(DEFAULT_CHAT);
      setActivePresetId("");
      setWorksheet(converted);
      setJsonDraft(serializeWorksheetForJson(converted));
      setJsonError("");
      return;
    }
    const found = adminLessons.find((l) => l.id === selectedImportLessonId);
    if (!found) return;
    const converted = lessonToWorksheet(found.content);
    setActivePresetId("");
    setWorksheet(converted);
    setJsonDraft(serializeWorksheetForJson(converted));
    setJsonError("");
  };

  const handleModuleSelect = (moduleCode: string) => {
    const mod = MODULES_CATALOG.find((m) => m.code === moduleCode);
    updateWorksheet((prev) => ({
      ...prev,
      moduleCode,
      moduleName: mod?.name || prev.moduleName,
      moduleNameAr: mod?.name_ar || prev.moduleNameAr,
      qrUrl: `https://gestion-bdarija.app/module/${moduleCode}`,
    }));
  };

  const handleSwitchMode = (mode: "manual" | "json") => {
    if (mode === "json") {
      setJsonDraft(serializeWorksheetForJson(worksheet));
      setJsonError("");
      setEditorMode("json");
      return;
    }
    try {
      const parsed = parseWorksheetJson(jsonDraft, worksheet);
      setWorksheet(parsed);
      setJsonError("");
      setEditorMode("manual");
    } catch (err) {
      setJsonError(
        err instanceof Error
          ? err.message
          : "صيغة JSON غير صحيحة، صلحها قبل الرجوع."
      );
    }
  };

  const handleApplyJson = () => {
    try {
      const parsed = parseWorksheetJson(jsonDraft, worksheet);
      setWorksheet(parsed);
      setJsonDraft(serializeWorksheetForJson(parsed));
      setJsonError("");
      setJsonApplied(true);
      setTimeout(() => setJsonApplied(false), 2200);
    } catch (err) {
      setJsonError(
        err instanceof Error ? err.message : "تحقق من صحة كود JSON."
      );
    }
  };

  const handleFormatJson = () => {
    try {
      const parsed = parseWorksheetJson(jsonDraft, worksheet);
      setJsonDraft(serializeWorksheetForJson(parsed));
      setJsonError("");
    } catch (err) {
      setJsonError(
        err instanceof Error ? err.message : "تعذر التنسيق: صيغة JSON غير صحيحة."
      );
    }
  };

  const handleCopyAiPrompt = async () => {
    const goalInstructions =
      promptGoal === "lesson_2080_master"
        ? `الهدف: ورقة عمل مستقبلية بأسلوب 2080 بلا أي غموض لتصوير فيديو احترافي.
التسلسل الذكي المطلوب في blocks (4 إلى 5 بلوكات):
1) "xray_anatomy": تفكيك القاعدة أو المعادلة أو الجملة الفرنسية إلى أجزاء ملونة (tokens) مع الدور والمعنى بالدارجة.
2) "mind_tree" أو "cheat_matrix": خريطة ذهنية هرمية للفروع أو مصفوفة قرار سريع (إلى لقيتي X → دير Y → الحساب/القاعدة).
3) "journal_entry" أو "bilan_map" أو "calc_cascade": تطبيق محاسبي مغربي أصيل (مع ترك مبلغ واحد فارغ "" باش نكتبوه بالقلم فالفيديو).
4) "mistake_xray": كاشف الخطأ القاتل (الطريقة الغالطة وعلاش ❌ مقابل الطريقة الصحيحة وعلاش ✅).
+ استعمل "frameStyle": "blueprint_2080" و "theme": "cyber_blueprint" أو "obsidian_gold" مع "roadmapText" واضح فالترويسة.`
        : promptGoal === "accounting_practice"
        ? `الهدف: ورقة تمرين تطبيقي للمحاسبة/التدبير لتصوير الحل المباشر بالقلم.
التسلسل المطلوب في blocks (4 إلى 5 بلوكات):
1) "xray_anatomy" أو "formula": تفكيك القاعدة الأساسية لي غنخدمو بها التمرين.
2) "calc_cascade" أو "journal_entry": اترك خانة أو أكثر فارغة ("" ) باش نكتبو الحل بالستيلو أثناء التصوير.
3) "t_account" أو "bilan_map": حساب T أو خريطة الميزانية برقم الحساب فـ Plan Comptable Marocain مع ترك مبلغ واحد على الأقل فارغ ("").
4) "practice": سؤال تطبيقي قصير مع مساحة كتابة ("answerSpaceLines": 5).
5) "mistake_xray": أشهر خطأ كيديروه الطلبة والطريقة المضمونة 20/20.`
        : promptGoal === "reels_hook"
        ? `الهدف: كبسولة فيديو قصير (Reels / TikTok — صفحة A4 واحدة فقط مركزة).
التسلسل المطلوب في blocks (3 بلوكات مركزة):
1) "quiz_hook": سؤال خطاف فـ 3 ثواني يطيح فيه الطالب ("correctIndex": null باش يجاوب الجمهور قبل التصحيح).
2) "cheat_matrix" أو "flowchart": مصفوفة قرار سريعة أو خطاطة أفقية بـ 3 خطوات قصيرة جداً.
3) "mistake_xray" أو "vocab": كاشف الفخ ولا أهم مصطلحين.`
        : `الهدف: ورقة شرح درس كامل لتوصيل المعلومة من الصفر بأعلى وضوح بصري.
التسلسل المطلوب في blocks (4 إلى 5 بلوكات):
1) "analogy": تشبيه ذكي من الواقع المغربي (دار، طوموبيل، حانوت، تليفون) يربط الحياة اليومية بالمفهوم.
2) "mind_tree" أو "flowchart": خريطة ذهنية أو خطاطة بصرية تلخص بنية الدرس.
3) "xray_anatomy" أو "comparison": تفكيك المصطلح الفرنسي الرسمي والقاعدة بالدارجة.
4) "practice": تطبيق مباشر بالقلم مع ترك 4 أو 5 سطور فارغة للحل أثناء التصوير.
5) "mistake_xray": فخ الامتحان المعروف فـ OFPPT / الجامعة وكيفاش تتفاداه.`;

    const promptText = `أنت أستاذ خبير في التسيير والمحاسبة بالمنهج المغربي (OFPPT / FSJES) ومصمم أوراق عمل تعليمية مستقبلية (نظام 2080) لمنصة "Gestion Bdarija" لتصوير فيديوهات الشرح على الورق (A4).

الموديل الحالي: ${worksheet.moduleCode} — ${worksheet.moduleName} (${worksheet.moduleNameAr})
${goalInstructions}

قواعد صارمة لجودة الشرح ومنع مشاكل الطباعة:
- الشرح بالدارجة المغربية الواضحة والمحترفة + المصطلحات الرسمية وأرقام الحسابات المغربية (Plan Comptable Marocain).
- كل عنوان قصير (أقل من 7 كلمات)، وكل نقطة مختصرة (أقل من 14 كلمة) باش تقرا مزيان فـ كاميرا الهاتف وتجي الورقة مهوّية ومرتبة بلا خروج عن الإطار.
- استعمل بلوكات 2080 المتقدمة (xray_anatomy, mind_tree, journal_entry, bilan_map, mistake_xray, cheat_matrix) لإزالة أي غموض نهائياً.
- أجب بصيغة Strict JSON فقط بدون أي شرح أو markdown.

البنية والبلوكات المسموحة:
{
  "theme": "cyber_blueprint | obsidian_gold | royal_emerald | cobalt_gold | emerald_sky | crimson_navy",
  "frameStyle": "blueprint_2080 | classic | minimal_focus",
  "fontScale": "balanced",
  "moduleCode": "${worksheet.moduleCode}",
  "moduleName": "${worksheet.moduleName}",
  "moduleNameAr": "${worksheet.moduleNameAr}",
  "title": "عنوان فرنسي / عربي جذاب",
  "subtitle": "جملة واحدة تشرح هدف الفيديو بالدارجة",
  "roadmapText": "1. التشبيه/التشريح ← 2. القاعدة/الخريطة ← 3. التطبيق ← 4. كاشف الفخ",
  "tag": "نظام 2080 البصري",
  "showQr": true,
  "qrUrl": "https://gestion-bdarija.app/module/${worksheet.moduleCode}",
  "footerNote": "@gestionbdarija · الشرح الكامل على المنصة",
  "blocks": [
    {
      "type": "xray_anatomy",
      "title": "تشريح القاعدة بالأشعة (X-Ray)",
      "expression": "TVA Due = TVA Facturée - TVA Récupérable",
      "expressionDir": "ltr",
      "tokens": [
        { "token": "TVA Facturée (4455)", "role": "المبيعات", "meaning": "لي جمعتي من الكليان", "color": "primary" },
        { "token": "TVA Récupérable (3455)", "role": "المشتريات", "meaning": "لي خلصتي على السلع والأصول", "color": "accent" },
        { "token": "TVA Due (4456)", "role": "الصافي", "meaning": "الفرق لي كيتعطى للدولة", "color": "secondary" }
      ],
      "takeaway": "الخلاصة الذهبية بجملة واحدة."
    },
    {
      "type": "mind_tree",
      "title": "الخريطة الذهنية للدرس",
      "rootTitle": "المفهوم المركزي",
      "rootSubtitle": "فكرة شاملة قصيرة",
      "branches": [
        { "title": "الفرع 1", "badge": "Cl.2", "items": ["نقطة 1", "نقطة 2"] },
        { "title": "الفرع 2", "badge": "Cl.3", "items": ["نقطة 1", "نقطة 2"] }
      ]
    },
    {
      "type": "journal_entry",
      "title": "القيد اليومي المغربي",
      "dateLabel": "15/03/2026",
      "lines": [
        { "side": "D", "accountCode": "6111", "accountName": "Achats de marchandises", "debitAmount": "10 000,00" },
        { "side": "D", "accountCode": "34552", "accountName": "État TVA récupérable/charges", "debitAmount": "2 000,00" },
        { "side": "C", "accountCode": "5141", "accountName": "Banques", "creditAmount": "" }
      ],
      "libelle": "Facture n°120 réglée par chèque"
    },
    {
      "type": "bilan_map",
      "title": "خريطة الميزانية (ACTIF vs PASSIF)",
      "leftHeader": "ACTIF (الاستعمالات)",
      "rightHeader": "PASSIF (المصادر)",
      "leftRows": [{ "codeTag": "Cl.2", "label": "Immobilisations", "amount": "150 000 DH" }, { "codeTag": "Cl.5", "label": "Banque", "amount": "" }],
      "rightRows": [{ "codeTag": "Cl.1", "label": "Capital", "amount": "200 000 DH" }],
      "balanceCheckNote": "Σ ACTIF = Σ PASSIF"
    },
    {
      "type": "mistake_xray",
      "title": "كاشف الخطأ القاتل",
      "trapLabel": "فخ متكرر",
      "wrongWay": "اشنو كيدير الطالب بالغلط",
      "whyWrong": "علاش هاد الحل غالط",
      "rightWay": "الطريقة المضمونة 20/20",
      "whyRight": "علاش هاد الطريقة صحيحة"
    },
    {
      "type": "cheat_matrix",
      "title": "مصفوفة القرار السريع",
      "conditionHeader": "إلى لقيتي فـ التمرين",
      "actionHeader": "دير هاد الخطوة مباشرة",
      "codeHeader": "الحساب / القاعدة",
      "rows": [{ "condition": "حالة معينة", "action": "الإجراء المباشر", "codeOrRule": "34551" }]
    },
    { "type": "analogy", "title": "تشبيه واقعي", "realWorld": "مثال من الواقع", "connection": "الرابط بالدرس" },
    { "type": "flowchart", "title": "خطاطة", "direction": "horizontal", "nodes": [{ "label": "1", "sublabel": "وصف" }, { "label": "2", "sublabel": "وصف" }] },
    { "type": "t_account", "title": "حساب T", "accountCode": "5141", "accountName": "Banque", "debitLabel": "Débit (+)", "creditLabel": "Crédit (-)", "debitItems": [{ "label": "Opération", "amount": "50 000 DH" }], "creditItems": [{ "label": "Paiement", "amount": "" }], "footerNote": "Solde = ........ DH" },
    { "type": "calc_cascade", "title": "سلسلة الحساب", "rows": [{ "label": "Brut HT", "operator": "", "value": "100 000 DH" }, { "label": "Net", "operator": "=", "value": "", "isHighlight": true }] },
    { "type": "quiz_hook", "title": "سؤال 3 ثواني", "question": "السؤال؟", "options": ["A", "B"], "correctIndex": null, "revealNote": "التصحيح التحت" },
    { "type": "concept", "title": "الفكرة", "fr": "Définition FR", "darija": "شرح بالدارجة" },
    { "type": "formula", "title": "القاعدة", "equation": "A = B + C", "note": "ملاحظة" },
    { "type": "steps", "title": "الخطوات", "items": ["خطوة 1", "خطوة 2"] },
    { "type": "comparison", "title": "مقارنة", "leftTitle": "1", "leftItems": ["أ"], "rightTitle": "2", "rightItems": ["ب"] },
    { "type": "table", "title": "جدول", "dir": "ltr", "headers": ["Col 1", "Col 2"], "rows": [["Val", ""]] },
    { "type": "practice", "title": "تطبيق بالقلم", "prompt": "السؤال", "answerSpaceLines": 4, "spaceStyle": "lined", "solutionHint": "تلميح" },
    { "type": "callout", "kind": "trap", "title": "فخ الامتحان", "text": "تنبيه مهم" },
    { "type": "vocab", "title": "مصطلحات", "items": [{ "fr": "Terme", "ar": "المعنى" }] }
  ]
}

الموضوع المطلوب تصميم الورقة عليه: [اكتب عنوان الدرس هنا]`;

    try {
      await navigator.clipboard.writeText(promptText);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2400);
    } catch {
      // Ignore clipboard errors
    }
  };

  const addBlock = (type: WorksheetBlock["type"]) => {
    const id = createWorksheetBlockId();
    let newBlock: WorksheetBlock;
    switch (type) {
      case "concept":
        newBlock = {
          id,
          type: "concept",
          title: "فكرة جديدة",
          fr: "",
          darija: "اكتب الشرح بالدارجة هنا بطريقة واضحة ومختصرة.",
        };
        break;
      case "formula":
        newBlock = {
          id,
          type: "formula",
          title: "القاعدة الأساسية",
          equation: "Résultat = Produits - Charges",
          note: "ملاحظة تطبيقية سريعة",
        };
        break;
      case "steps":
        newBlock = {
          id,
          type: "steps",
          title: "خطوات الإجابة",
          items: ["قراءة المعطيات بعناية", "تطبيق القاعدة", "التحقق من النتيجة"],
        };
        break;
      case "table":
        newBlock = {
          id,
          type: "table",
          title: "جدول تطبيقي",
          dir: "ltr",
          headers: ["Élément", "Montant", "Observation"],
          rows: [
            ["Élément 1", "10 000 DH", ""],
            ["Élément 2", "", ""],
          ],
        };
        break;
      case "comparison":
        newBlock = {
          id,
          type: "comparison",
          title: "مقارنة مركزة",
          leftTitle: "الجهة الأولى",
          leftItems: ["نقطة أولى", "نقطة ثانية"],
          rightTitle: "الجهة الثانية",
          rightItems: ["نقطة مقابلة 1", "نقطة مقابلة 2"],
        };
        break;
      case "practice":
        newBlock = {
          id,
          type: "practice",
          title: "تطبيق مباشر بالقلم",
          prompt: "اكتب سؤال التمرين هنا واترك المساحة لتسجيل الحل أثناء تصوير الفيديو.",
          answerSpaceLines: 5,
          spaceStyle: "lined",
          solutionHint: "",
        };
        break;
      case "callout":
        newBlock = {
          id,
          type: "callout",
          kind: "trap",
          title: "فخ شائع في الامتحان",
          text: "وضح الخطأ اللي كيطيحو فيه الطلبة وكيفاش يتفاداوه.",
        };
        break;
      case "vocab":
        newBlock = {
          id,
          type: "vocab",
          title: "مصطلحات الدرس",
          items: [
            { fr: "Actif", ar: "الأصول" },
            { fr: "Passif", ar: "الخصوم" },
          ],
        };
        break;
      case "analogy":
        newBlock = {
          id,
          type: "analogy",
          title: "تشبيه من الواقع باش تفهم دغيا",
          realWorld: "مثال بسيط من الحياة اليومية المغربية...",
          connection: "كيفاش كيرتبط مباشرة بالقاعدة فالدرس والامتحان...",
        };
        break;
      case "flowchart":
        newBlock = {
          id,
          type: "flowchart",
          title: "خطاطة الشرح السريعة",
          direction: "horizontal",
          nodes: [
            { label: "1. المعطيات", sublabel: "تحديد الفكرة" },
            { label: "2. التطبيق", sublabel: "القاعدة أو الحساب" },
            { label: "3. النتيجة", sublabel: "التحقق النهائي" },
          ],
        };
        break;
      case "t_account":
        newBlock = {
          id,
          type: "t_account",
          title: "حساب T المحاسبي",
          accountCode: "5141",
          accountName: "Banque",
          debitLabel: "Débit (+ دخلات)",
          creditLabel: "Crédit (- خرجات)",
          debitItems: [{ label: "Solde initial", amount: "100 000 DH" }],
          creditItems: [{ label: "Règlement fournisseur", amount: "" }],
          footerNote: "Solde = ...................... DH",
        };
        break;
      case "calc_cascade":
        newBlock = {
          id,
          type: "calc_cascade",
          title: "سلسلة الحساب خطوة بخطوة",
          rows: [
            { label: "Montant Brut HT", operator: "", value: "100 000 DH" },
            { label: "Remise 10%", operator: "-", value: "" },
            { label: "Net Commercial", operator: "=", value: "", isHighlight: true },
          ],
        };
        break;
      case "quiz_hook":
        newBlock = {
          id,
          type: "quiz_hook",
          title: "تحدي 3 ثواني — جاوب قبل ما نكملو!",
          question: "سؤال قصير كيشد الانتباه فبداية الفيديو...",
          options: ["الاختيار الأول", "الاختيار الثاني", "الاختيار الثالث"],
          correctIndex: null,
          revealNote: "جاوب فذهنك وشوف التصحيح فالشرح 👇",
        };
        break;
      case "xray_anatomy":
        newBlock = {
          id,
          type: "xray_anatomy",
          title: "تشريح القاعدة بالأشعة (X-Ray)",
          expression: "Résultat Net = Produits - Charges",
          expressionDir: "ltr",
          tokens: [
            {
              token: "Produits (Cl.7)",
              role: "المداخيل",
              meaning: "كل ما ربحات الشركة (مبيعات، فوائد...)",
              color: "secondary",
            },
            {
              token: "Charges (Cl.6)",
              role: "المصاريف",
              meaning: "كل ما صرفات الشركة باش تخدم",
              color: "accent",
            },
            {
              token: "Résultat (119)",
              role: "النتيجة الصافية",
              meaning: "ربح (+) ولا خسارة (-)",
              color: "primary",
            },
          ],
          takeaway: "ديما Produits ناقص Charges، عمرك تقلب الترتيب!",
        };
        break;
      case "mind_tree":
        newBlock = {
          id,
          type: "mind_tree",
          title: "الخريطة الذهنية للدرس",
          rootTitle: "تصنيف الحسابات فـ البيلان",
          rootSubtitle: "الأصناف من Class 1 حتى Class 5",
          branches: [
            {
              title: "Actif (الممتلكات)",
              badge: "Cl.2 / Cl.3 / Cl.5",
              items: ["Immobilisations (Cl.2)", "Stocks & Clients (Cl.3)"],
            },
            {
              title: "Passif (التمويل)",
              badge: "Cl.1 / Cl.4 / 55",
              items: ["Capitaux & Emprunts (Cl.1)", "Fournisseurs (Cl.4)"],
            },
          ],
        };
        break;
      case "journal_entry":
        newBlock = {
          id,
          type: "journal_entry",
          title: "القيد اليومي المغربي (Livre-Journal)",
          dateLabel: "15/03/2026",
          lines: [
            {
              side: "D",
              accountCode: "6111",
              accountName: "Achats de marchandises",
              debitAmount: "20 000,00",
            },
            {
              side: "D",
              accountCode: "34552",
              accountName: "État TVA récupérable sur charges",
              debitAmount: "4 000,00",
            },
            {
              side: "C",
              accountCode: "5141",
              accountName: "Banques",
              creditAmount: "",
            },
          ],
          libelle: "Facture n°104 réglée par chèque bancaire",
        };
        break;
      case "bilan_map":
        newBlock = {
          id,
          type: "bilan_map",
          title: "خريطة الميزانية (ACTIF vs PASSIF)",
          leftHeader: "ACTIF (الاستعمالات)",
          rightHeader: "PASSIF (المصادر)",
          leftRows: [
            { codeTag: "Cl.2", label: "Actif Immobilisé", amount: "150 000 DH" },
            { codeTag: "Cl.3", label: "Actif Circulant", amount: "45 000 DH" },
            { codeTag: "Cl.5", label: "Trésorerie - Actif", amount: "" },
          ],
          rightRows: [
            { codeTag: "Cl.1", label: "Financement Permanent", amount: "180 000 DH" },
            { codeTag: "Cl.4", label: "Passif Circulant", amount: "35 000 DH" },
          ],
          balanceCheckNote: "شرط التوازن: Total Actif = Total Passif = ............ DH",
        };
        break;
      case "mistake_xray":
        newBlock = {
          id,
          type: "mistake_xray",
          title: "كاشف الخطأ القاتل في الامتحان",
          trapLabel: "خطأ شائع",
          wrongWay: "تحسب TVA على المبلغ الخام (Brut) قبل ما تنقص التخفيض التجاري.",
          whyWrong: "الضريبة كتتحسب ديما على الصافي التجاري أو المالي، ماشي على الخام.",
          rightWay: "نقص Remise/Rabais عاد حسب TVA على Net Commercial.",
          whyRight: "هاد هو الترتيب الرسمي المعتمد في الفاتورة المغربية.",
        };
        break;
      case "cheat_matrix":
        newBlock = {
          id,
          type: "cheat_matrix",
          title: "مصفوفة القرار السريع (IF → THEN)",
          conditionHeader: "إلى لقيتي فـ التمرين",
          actionHeader: "دير هاد الخطوة مباشرة",
          codeHeader: "الحساب / القاعدة",
          rows: [
            {
              condition: "شراء حاسوب أو طوموبيل للشركة",
              action: "كيتسجل كأصل ثابت (Immobilisation)",
              codeOrRule: "Cl. 2 (2355/2340)",
            },
            {
              condition: "شراء سلعة لإعادة البيع",
              action: "كيتسجل كمصروف (Charge)",
              codeOrRule: "6111",
            },
          ],
        };
        break;
    }

    updateWorksheet((prev) => ({
      ...prev,
      blocks: [...prev.blocks, newBlock],
    }));
  };

  const updateBlock = (
    blockId: string,
    updater: (blk: WorksheetBlock) => WorksheetBlock
  ) => {
    updateWorksheet((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => (b.id === blockId ? updater(b) : b)),
    }));
  };

  const moveBlock = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    updateWorksheet((prev) => {
      if (target < 0 || target >= prev.blocks.length) return prev;
      const copy = [...prev.blocks];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return { ...prev, blocks: copy };
    });
  };

  const duplicateBlock = (index: number) => {
    updateWorksheet((prev) => {
      const source = prev.blocks[index];
      if (!source) return prev;
      const clone: WorksheetBlock = {
        ...JSON.parse(JSON.stringify(source)),
        id: createWorksheetBlockId(),
      };
      const copy = [...prev.blocks];
      copy.splice(index + 1, 0, clone);
      return { ...prev, blocks: copy };
    });
  };

  const removeBlock = (blockId: string) => {
    updateWorksheet((prev) => ({
      ...prev,
      blocks: prev.blocks.filter((b) => b.id !== blockId),
    }));
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    setExportFeedback("");
    try {
      await downloadWorksheetPdf(worksheet);
      setExportFeedback("تم تحميل ملف PDF بنجاح بمقاس A4 مضبوط.");
      setTimeout(() => setExportFeedback(""), 3500);
    } catch (err) {
      setExportFeedback(
        err instanceof Error ? err.message : "تعذر إنشاء ملف PDF، حاول مرة أخرى."
      );
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handlePrintNow = async () => {
    setPrintingPdf(true);
    setExportFeedback("");
    try {
      await printWorksheetDirectly(worksheet);
    } finally {
      setPrintingPdf(false);
    }
  };

  const previewScale = useMemo(() => {
    const available = Math.max(260, previewContainerWidth - 24);
    return Math.min(0.86, available / A4_PAGE_WIDTH_PX);
  }, [previewContainerWidth]);

  const isAdminUser = currentProfile?.role === "admin";
  const canAccess = Boolean(session && isAdminUser);

  return (
    <div dir="rtl" className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        {!authChecked || (session && !currentProfile) ? (
          <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <RefreshCw size={24} className="mx-auto mb-3 animate-spin text-blue-600" />
            <p className="text-sm font-bold text-slate-700">جاري التحقق من الصلاحيات...</p>
          </div>
        ) : !isSupabaseConfigured ? (
          <div className="mx-auto max-w-lg rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center text-xs text-amber-950">
            <AlertTriangle size={24} className="mx-auto mb-2 text-amber-700" />
            <p className="text-sm font-extrabold">إعدادات Supabase غير مفعلة هنا</p>
            <p className="mt-1.5 leading-6">
              هاد الصفحة خاصة بالمشرفين فقط. فعّل مفاتيح Supabase فـ .env.local باش تسجل الدخول.
            </p>
            <Link
              to="/"
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
            >
              الرجوع للرئيسية
            </Link>
          </div>
        ) : !session ? (
          <section className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Lock size={20} />
              </div>
              <div>
                <h1 className="text-base font-black text-slate-900">
                  دخول المشرف — أوراق الفيديو PDF
                </h1>
                <p className="mt-0.5 text-xs text-slate-500">
                  سجل الدخول بحساب المشرف باش تقاد وتطبع أوراق الشرح.
                </p>
              </div>
            </div>

            <form onSubmit={(e) => void handleSignIn(e)} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  البريد الإلكتروني
                </label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="admin@example.com"
                  dir="ltr"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  كلمة المرور
                </label>
                <input
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                  dir="ltr"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>
              {authError && (
                <p className="rounded-lg bg-red-50 p-2.5 text-xs font-bold text-red-700">
                  {authError}
                </p>
              )}
              <button
                type="submit"
                disabled={authLoading}
                className="h-10 w-full rounded-lg bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {authLoading ? "جاري الدخول..." : "دخول المشرف"}
              </button>
            </form>
          </section>
        ) : !canAccess ? (
          <section className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs sm:p-8">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <AlertTriangle size={22} />
            </div>
            <h1 className="text-lg font-black text-slate-900">
              هاد الصفحة خاصة بالمشرف فقط
            </h1>
            <p className="mt-2 text-xs leading-6 text-slate-600">
              مسجل حالياً بحساب طالب (<span dir="ltr">{session.user.email}</span>).
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <Link
                to="/modules"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
              >
                الرجوع للموديلات
              </Link>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <LogOut size={14} />
                تسجيل الخروج
              </button>
            </div>
          </section>
        ) : (
          <>
            {/* Top Bar & Admin Switcher */}
            <div className="mb-6 flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-end">
              <div>
                <nav
                  aria-label="مسار التنقل"
                  className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-500"
                >
                  <Link to="/" className="text-blue-600 hover:underline">
                    الرئيسية
                  </Link>
                  <span aria-hidden="true">/</span>
                  <span className="font-bold text-slate-900">أوراق الفيديو PDF</span>
                </nav>
                <h1 className="text-balance text-2xl font-black text-slate-900 sm:text-3xl">
                  استوديو أوراق العمل للطباعة وتصوير الفيديو
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  صاوب ورقة عمل A4 بلوجو كبير واسم الموديل وألوان واضحة بدون أي خروج عن الإطار — يدوياً أو بكود JSON.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-blue-200 bg-white p-1">
                  <Link
                    to="/admin/lessons"
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-600 whitespace-nowrap"
                  >
                    <BookOpen size={14} />
                    إدارة الدروس
                  </Link>
                  <Link
                    to="/admin/users"
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-600 whitespace-nowrap"
                  >
                    <Users size={14} />
                    إدارة المشتركين
                  </Link>
                  <Link
                    to="/admin/studio"
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-600 whitespace-nowrap"
                  >
                    <Instagram size={14} />
                    استوديو إنستغرام
                  </Link>
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white whitespace-nowrap">
                    <FileText size={14} />
                    أوراق الفيديو PDF
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  <LogOut size={14} />
                  خروج
                </button>
              </div>
            </div>

            {/* Main 2-Column Studio Workspace */}
            <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
              {/* Right Column: Controls (Manual Builder + JSON Mode) */}
              <div className="space-y-5 lg:col-span-5">
                {/* Presets & Lesson Importer */}
                <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-black text-slate-900">
                      قوالب جاهزة أو استيراد درس
                    </h2>
                    <button
                      type="button"
                      onClick={() => applyPreset(WORKSHEET_PRESETS[0].id)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-blue-600 whitespace-nowrap"
                    >
                      <RotateCcw size={13} />
                      إعادة ضبط
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {WORKSHEET_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applyPreset(preset.id)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                          activePresetId === preset.id
                            ? "border-blue-600 bg-blue-50 text-blue-700"
                            : "border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300"
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row">
                    <select
                      value={selectedImportLessonId}
                      onChange={(e) => setSelectedImportLessonId(e.target.value)}
                      className="h-9 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none"
                    >
                      <option value="default-bilan">
                        M104 · Le Bilan Comptable (الدرس النموذجي)
                      </option>
                      {adminLessons.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.module_code} · {l.title}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleImportFromLesson}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-xs font-bold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap shrink-0"
                    >
                      <FileSpreadsheet size={14} />
                      تحويل لورقة عمل
                    </button>
                  </div>
                </section>

                {/* Mode Switcher: Manual vs JSON */}
                <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="inline-flex rounded-lg bg-slate-100 p-1">
                      <button
                        type="button"
                        onClick={() => handleSwitchMode("manual")}
                        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                          editorMode === "manual"
                            ? "bg-white text-blue-700 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        <Pencil size={13} />
                        التعبئة اليدوية
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSwitchMode("json")}
                        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                          editorMode === "json"
                            ? "bg-white text-blue-700 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        <Code2 size={13} />
                        كود JSON
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <select
                        value={promptGoal}
                        onChange={(e) =>
                          setPromptGoal(e.target.value as PromptGoalId)
                        }
                        aria-label="هدف البرومبت"
                        className="h-8 max-w-[205px] rounded-lg border border-slate-200 bg-slate-50 px-2 text-[11px] font-bold text-slate-700 focus:border-blue-600 focus:outline-none"
                      >
                        {(Object.keys(PROMPT_GOAL_LABELS) as PromptGoalId[]).map(
                          (gKey) => (
                            <option key={gKey} value={gKey}>
                              {PROMPT_GOAL_LABELS[gKey]}
                            </option>
                          )
                        )}
                      </select>
                      <button
                        type="button"
                        onClick={() => void handleCopyAiPrompt()}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs font-bold text-blue-700 hover:bg-blue-100 whitespace-nowrap"
                      >
                        {copiedPrompt ? <Check size={13} /> : <Sparkles size={13} />}
                        {copiedPrompt ? "تم نسخ البرومبت!" : "نسخ برومبت AI"}
                      </button>
                    </div>
                  </div>

                  {editorMode === "json" ? (
                    <div className="space-y-3">
                      <p className="text-xs leading-6 text-slate-600">
                        لصّق كود JSON هنا أو عدّلو مباشرة، ومن بعد ضغط على «تطبيق الكود» باش يتحدث التصميم والمعاينة فوراً.
                      </p>

                      <textarea
                        value={jsonDraft}
                        onChange={(e) => setJsonDraft(e.target.value)}
                        rows={18}
                        dir="ltr"
                        spellCheck={false}
                        className="w-full rounded-xl border border-slate-200 bg-slate-950 p-3.5 font-mono-num text-xs leading-relaxed text-emerald-300 focus:border-blue-500 focus:outline-none"
                      />

                      {jsonError && (
                        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700">
                          {jsonError}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleApplyJson}
                          className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-bold text-white hover:bg-blue-700 whitespace-nowrap"
                        >
                          {jsonApplied ? <Check size={15} /> : <Copy size={15} />}
                          {jsonApplied ? "تم التطبيق على الورقة!" : "تطبيق الكود على المعاينة"}
                        </button>
                        <button
                          type="button"
                          onClick={handleFormatJson}
                          className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                        >
                          تنسيق JSON
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-5">
                      {/* Header & Theme Settings */}
                      <div className="space-y-3">
                        <h3 className="text-xs font-black text-slate-900">
                          1. الترويسة، الموديل والألوان
                        </h3>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-xs font-bold text-slate-700">
                              اختر الموديل
                            </label>
                            <select
                              value={worksheet.moduleCode}
                              onChange={(e) => handleModuleSelect(e.target.value)}
                              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-bold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                            >
                              {MODULES_CATALOG.map((m) => (
                                <option key={m.code} value={m.code}>
                                  {m.code} — {m.name_ar}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-bold text-slate-700">
                              شارة أعلى اليسار
                            </label>
                            <input
                              type="text"
                              value={worksheet.tag}
                              onChange={(e) =>
                                updateWorksheet((prev) => ({
                                  ...prev,
                                  tag: e.target.value,
                                }))
                              }
                              placeholder="ورقة شرح الفيديو #01"
                              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-xs font-bold text-slate-700">
                              اسم الموديل بالعربية
                            </label>
                            <input
                              type="text"
                              value={worksheet.moduleNameAr}
                              onChange={(e) =>
                                updateWorksheet((prev) => ({
                                  ...prev,
                                  moduleNameAr: e.target.value,
                                }))
                              }
                              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-bold text-slate-700">
                              اسم الموديل بالفرنسية
                            </label>
                            <input
                              type="text"
                              dir="ltr"
                              value={worksheet.moduleName}
                              onChange={(e) =>
                                updateWorksheet((prev) => ({
                                  ...prev,
                                  moduleName: e.target.value,
                                }))
                              }
                              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-bold text-slate-700">
                            عنوان ورقة الشرح (كيظهر بخط عريض وواضح)
                          </label>
                          <input
                            type="text"
                            value={worksheet.title}
                            onChange={(e) =>
                              updateWorksheet((prev) => ({
                                ...prev,
                                title: e.target.value,
                              }))
                            }
                            placeholder="مثال: Le Bilan Comptable — الحصيلة المحاسبية"
                            className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-bold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-bold text-slate-700">
                            عنوان فرعي (اختياري)
                          </label>
                          <input
                            type="text"
                            value={worksheet.subtitle}
                            onChange={(e) =>
                              updateWorksheet((prev) => ({
                                ...prev,
                                subtitle: e.target.value,
                              }))
                            }
                            placeholder="شرح مبسط بالدارجة قبل الامتحان..."
                            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-bold text-slate-700">
                            شريط مسار الشرح فالترويسة (اختياري — كيرشد الطالب أثناء الفيديو)
                          </label>
                          <input
                            type="text"
                            value={worksheet.roadmapText ?? ""}
                            onChange={(e) =>
                              updateWorksheet((prev) => ({
                                ...prev,
                                roadmapText: e.target.value,
                              }))
                            }
                            placeholder="1. تشريح القاعدة ← 2. الخريطة الذهنية ← 3. التمرين ← 4. كاشف الفخ"
                            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                          />
                        </div>

                        {/* Palette Swatches */}
                        <div>
                          <label className="mb-1.5 block text-xs font-bold text-slate-700">
                            ألوان الورقة (واضحة للكاميرا والطباعة)
                          </label>
                          <div className="grid grid-cols-2 gap-2">
                            {(Object.keys(WORKSHEET_THEMES) as WorksheetThemeId[]).map(
                              (tKey) => {
                                const palette = WORKSHEET_THEMES[tKey];
                                const active = worksheet.theme === tKey;
                                return (
                                  <button
                                    key={tKey}
                                    type="button"
                                    onClick={() =>
                                      updateWorksheet((prev) => ({
                                        ...prev,
                                        theme: tKey,
                                      }))
                                    }
                                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-right text-xs font-bold transition-colors ${
                                      active
                                        ? "border-blue-600 bg-blue-50 text-blue-900"
                                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                                    }`}
                                  >
                                    <span className="flex shrink-0 items-center gap-1">
                                      <span
                                        className="h-4 w-4 rounded-sm"
                                        style={{ backgroundColor: palette.primary }}
                                      />
                                      <span
                                        className="h-4 w-4 rounded-sm"
                                        style={{ backgroundColor: palette.secondary }}
                                      />
                                    </span>
                                    <span className="truncate">{palette.label}</span>
                                  </button>
                                );
                              }
                            )}
                          </div>
                        </div>

                        {/* Frame Style 2080 vs Classic vs Minimal */}
                        <div>
                          <label className="mb-1.5 block text-xs font-bold text-slate-700">
                            نمط إطار الصفحة (تصميم 2080 مقابل الكلاسيكي)
                          </label>
                          <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
                            {(
                              [
                                { id: "blueprint_2080", label: "2080 هندسي" },
                                { id: "classic", label: "كلاسيكي بارز" },
                                { id: "minimal_focus", label: "بسيط للطباعة" },
                              ] as { id: WorksheetFrameStyle; label: string }[]
                            ).map((fs) => (
                              <button
                                key={fs.id}
                                type="button"
                                onClick={() =>
                                  updateWorksheet((prev) => ({
                                    ...prev,
                                    frameStyle: fs.id,
                                  }))
                                }
                                className={`rounded-md py-1.5 text-xs font-bold transition-colors ${
                                  (worksheet.frameStyle ?? "classic") === fs.id
                                    ? "bg-white text-blue-700 shadow-xs"
                                    : "text-slate-600 hover:text-slate-900"
                                }`}
                              >
                                {fs.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Font Scale + QR + Footer */}
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-xs font-bold text-slate-700">
                              حجم الخط
                            </label>
                            <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
                              <button
                                type="button"
                                onClick={() =>
                                  updateWorksheet((prev) => ({
                                    ...prev,
                                    fontScale: "video_large",
                                  }))
                                }
                                className={`rounded-md py-1.5 text-xs font-bold transition-colors ${
                                  worksheet.fontScale === "video_large"
                                    ? "bg-white text-blue-700 shadow-xs"
                                    : "text-slate-600"
                                }`}
                              >
                                كبير للفيديو
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateWorksheet((prev) => ({
                                    ...prev,
                                    fontScale: "balanced",
                                  }))
                                }
                                className={`rounded-md py-1.5 text-xs font-bold transition-colors ${
                                  worksheet.fontScale === "balanced"
                                    ? "bg-white text-blue-700 shadow-xs"
                                    : "text-slate-600"
                                }`}
                              >
                                قياسي مكثف
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-col justify-end">
                            <label className="flex h-9 cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-800">
                              <span>إظهار QR Code فالتذييل</span>
                              <input
                                type="checkbox"
                                checked={worksheet.showQr}
                                onChange={(e) =>
                                  updateWorksheet((prev) => ({
                                    ...prev,
                                    showQr: e.target.checked,
                                  }))
                                }
                                className="h-4 w-4 accent-blue-600"
                              />
                            </label>
                          </div>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-xs font-bold text-slate-700">
                              نص التذييل (أسفل الورقة)
                            </label>
                            <input
                              type="text"
                              value={worksheet.footerNote}
                              onChange={(e) =>
                                updateWorksheet((prev) => ({
                                  ...prev,
                                  footerNote: e.target.value,
                                }))
                              }
                              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                            />
                          </div>
                          {worksheet.showQr && (
                            <div>
                              <label className="mb-1 block text-xs font-bold text-slate-700">
                                رابط QR Code
                              </label>
                              <input
                                type="text"
                                dir="ltr"
                                value={worksheet.qrUrl}
                                onChange={(e) =>
                                  updateWorksheet((prev) => ({
                                    ...prev,
                                    qrUrl: e.target.value,
                                  }))
                                }
                                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-mono-num text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                              />
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Blocks Editor */}
                      <div className="space-y-3 border-t border-slate-200 pt-4">
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs font-black text-slate-900">
                            2. بلوكات الشرح والتمارين ({worksheet.blocks.length})
                          </h3>
                        </div>

                        <div className="space-y-3">
                          {worksheet.blocks.map((blk, idx) => (
                            <div
                              key={blk.id}
                              className="rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                            >
                              <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-slate-200/80 pb-2">
                                <span className="text-xs font-black text-blue-700">
                                  {String(idx + 1).padStart(2, "0")}.{" "}
                                  {BLOCK_TYPE_LABELS[blk.type]}
                                </span>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => moveBlock(idx, -1)}
                                    disabled={idx === 0}
                                    aria-label="تحريك للأعلى"
                                    className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                                  >
                                    <ArrowUp size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => moveBlock(idx, 1)}
                                    disabled={idx === worksheet.blocks.length - 1}
                                    aria-label="تحريك للأسفل"
                                    className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                                  >
                                    <ArrowDown size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => duplicateBlock(idx)}
                                    aria-label="نسخ البلوك"
                                    className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                                  >
                                    <Layers size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => removeBlock(blk.id)}
                                    aria-label="حذف البلوك"
                                    className="flex h-7 w-7 items-center justify-center rounded-md border border-red-200 bg-white text-red-600 hover:bg-red-50"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </div>

                              {/* Block-specific fields */}
                              {blk.type === "concept" && (
                                <div className="space-y-2">
                                  <input
                                    type="text"
                                    value={blk.title ?? ""}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "concept"
                                          ? { ...b, title: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="عنوان الفكرة (اختياري)"
                                    className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold"
                                  />
                                  <input
                                    type="text"
                                    dir="ltr"
                                    value={blk.fr ?? ""}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "concept"
                                          ? { ...b, fr: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="Phrase clé en français (optionnel)"
                                    className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                                  />
                                  <textarea
                                    rows={3}
                                    value={blk.darija}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "concept"
                                          ? { ...b, darija: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="الشرح بالدارجة..."
                                    className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs leading-6"
                                  />
                                </div>
                              )}

                              {blk.type === "formula" && (
                                <div className="space-y-2">
                                  <input
                                    type="text"
                                    value={blk.title}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "formula"
                                          ? { ...b, title: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="اسم القاعدة"
                                    className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold"
                                  />
                                  <input
                                    type="text"
                                    dir="ltr"
                                    value={blk.equation}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "formula"
                                          ? { ...b, equation: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="TOTAL ACTIF = TOTAL PASSIF"
                                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 font-mono-num text-xs font-bold"
                                  />
                                  <input
                                    type="text"
                                    value={blk.note ?? ""}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "formula"
                                          ? { ...b, note: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="ملاحظة سريعة بالدارجة (اختياري)"
                                    className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                                  />
                                </div>
                              )}

                              {blk.type === "steps" && (
                                <div className="space-y-2">
                                  <input
                                    type="text"
                                    value={blk.title}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "steps"
                                          ? { ...b, title: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="عنوان الخطوات"
                                    className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold"
                                  />
                                  <textarea
                                    rows={4}
                                    value={blk.items.join("\n")}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "steps"
                                          ? {
                                              ...b,
                                              items: e.target.value.split("\n"),
                                            }
                                          : b
                                      )
                                    }
                                    placeholder="كل خطوة في سطر جديد..."
                                    className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs leading-6"
                                  />
                                </div>
                              )}

                              {blk.type === "table" && (
                                <div className="space-y-2">
                                  <div className="flex gap-2">
                                    <input
                                      type="text"
                                      value={blk.title ?? ""}
                                      onChange={(e) =>
                                        updateBlock(blk.id, (b) =>
                                          b.type === "table"
                                            ? { ...b, title: e.target.value }
                                            : b
                                        )
                                      }
                                      placeholder="عنوان الجدول"
                                      className="h-8 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold"
                                    />
                                    <select
                                      value={blk.dir ?? "ltr"}
                                      onChange={(e) =>
                                        updateBlock(blk.id, (b) =>
                                          b.type === "table"
                                            ? {
                                                ...b,
                                                dir:
                                                  e.target.value === "rtl"
                                                    ? "rtl"
                                                    : "ltr",
                                              }
                                            : b
                                        )
                                      }
                                      className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-bold"
                                    >
                                      <option value="ltr">يسار ← يمين (فرنسي/أرقام)</option>
                                      <option value="rtl">يمين ← يسار (عربي)</option>
                                    </select>
                                  </div>

                                  {/* Headers Editor */}
                                  <div className="space-y-1">
                                    <span className="text-[11px] font-bold text-slate-500">
                                      عناوين الأعمدة:
                                    </span>
                                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                                      {blk.headers.map((h, hIdx) => (
                                        <input
                                          key={hIdx}
                                          type="text"
                                          value={h}
                                          onChange={(e) =>
                                            updateBlock(blk.id, (b) => {
                                              if (b.type !== "table") return b;
                                              const headers = [...b.headers];
                                              headers[hIdx] = e.target.value;
                                              return { ...b, headers };
                                            })
                                          }
                                          className="h-7 rounded border border-blue-200 bg-blue-50/50 px-2 text-xs font-bold"
                                        />
                                      ))}
                                    </div>
                                  </div>

                                  {/* Rows Editor */}
                                  <div className="space-y-1.5">
                                    <span className="text-[11px] font-bold text-slate-500">
                                      السطور (اترك الخانة فارغة باش تعمرها بالستيلو فالفيديو):
                                    </span>
                                    {blk.rows.map((row, rIdx) => (
                                      <div key={rIdx} className="flex items-center gap-1">
                                        <div className="grid flex-1 grid-cols-2 gap-1 sm:grid-cols-3">
                                          {blk.headers.map((_, cIdx) => (
                                            <input
                                              key={cIdx}
                                              type="text"
                                              value={row[cIdx] ?? ""}
                                              onChange={(e) =>
                                                updateBlock(blk.id, (b) => {
                                                  if (b.type !== "table") return b;
                                                  const rows = b.rows.map((r) => [...r]);
                                                  while (
                                                    rows[rIdx].length < b.headers.length
                                                  ) {
                                                    rows[rIdx].push("");
                                                  }
                                                  rows[rIdx][cIdx] = e.target.value;
                                                  return { ...b, rows };
                                                })
                                              }
                                              placeholder="فارغ للحل"
                                              className="h-7 rounded border border-slate-200 bg-white px-2 text-xs"
                                            />
                                          ))}
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            updateBlock(blk.id, (b) => {
                                              if (
                                                b.type !== "table" ||
                                                b.rows.length <= 1
                                              )
                                                return b;
                                              return {
                                                ...b,
                                                rows: b.rows.filter(
                                                  (_, idx2) => idx2 !== rIdx
                                                ),
                                              };
                                            })
                                          }
                                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-slate-200 bg-white text-red-500 hover:bg-red-50"
                                        >
                                          <Trash2 size={12} />
                                        </button>
                                      </div>
                                    ))}
                                  </div>

                                  <div className="flex flex-wrap gap-1.5 pt-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateBlock(blk.id, (b) =>
                                          b.type === "table"
                                            ? {
                                                ...b,
                                                rows: [
                                                  ...b.rows,
                                                  b.headers.map(() => ""),
                                                ],
                                              }
                                            : b
                                        )
                                      }
                                      className="rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                                    >
                                      + سطر
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateBlock(blk.id, (b) =>
                                          b.type === "table" && b.headers.length < 6
                                            ? {
                                                ...b,
                                                headers: [
                                                  ...b.headers,
                                                  `عمود ${b.headers.length + 1}`,
                                                ],
                                                rows: b.rows.map((r) => [...r, ""]),
                                              }
                                            : b
                                        )
                                      }
                                      className="rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                                    >
                                      + عمود
                                    </button>
                                    {blk.headers.length > 2 && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateBlock(blk.id, (b) =>
                                            b.type === "table" && b.headers.length > 2
                                              ? {
                                                  ...b,
                                                  headers: b.headers.slice(0, -1),
                                                  rows: b.rows.map((r) =>
                                                    r.slice(0, -1)
                                                  ),
                                                }
                                              : b
                                          )
                                        }
                                        className="rounded border border-red-200 bg-white px-2.5 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50"
                                      >
                                        - عمود
                                      </button>
                                    )}
                                  </div>
                                </div>
                              )}

                              {blk.type === "comparison" && (
                                <div className="space-y-2">
                                  <input
                                    type="text"
                                    value={blk.title ?? ""}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "comparison"
                                          ? { ...b, title: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="عنوان المقارنة (اختياري)"
                                    className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold"
                                  />
                                  <div className="grid gap-2 sm:grid-cols-2">
                                    <div className="space-y-1.5">
                                      <input
                                        type="text"
                                        value={blk.leftTitle}
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) =>
                                            b.type === "comparison"
                                              ? { ...b, leftTitle: e.target.value }
                                              : b
                                          )
                                        }
                                        placeholder="عنوان العمود 1"
                                        className="h-8 w-full rounded-lg border border-emerald-200 bg-white px-2.5 text-xs font-bold"
                                      />
                                      <textarea
                                        rows={3}
                                        value={blk.leftItems.join("\n")}
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) =>
                                            b.type === "comparison"
                                              ? {
                                                  ...b,
                                                  leftItems:
                                                    e.target.value.split("\n"),
                                                }
                                              : b
                                          )
                                        }
                                        placeholder="كل عنصر في سطر..."
                                        className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs"
                                      />
                                    </div>
                                    <div className="space-y-1.5">
                                      <input
                                        type="text"
                                        value={blk.rightTitle}
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) =>
                                            b.type === "comparison"
                                              ? { ...b, rightTitle: e.target.value }
                                              : b
                                          )
                                        }
                                        placeholder="عنوان العمود 2"
                                        className="h-8 w-full rounded-lg border border-blue-200 bg-white px-2.5 text-xs font-bold"
                                      />
                                      <textarea
                                        rows={3}
                                        value={blk.rightItems.join("\n")}
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) =>
                                            b.type === "comparison"
                                              ? {
                                                  ...b,
                                                  rightItems:
                                                    e.target.value.split("\n"),
                                                }
                                              : b
                                          )
                                        }
                                        placeholder="كل عنصر في سطر..."
                                        className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs"
                                      />
                                    </div>
                                  </div>
                                </div>
                              )}

                              {blk.type === "practice" && (
                                <div className="space-y-2">
                                  <input
                                    type="text"
                                    value={blk.title}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "practice"
                                          ? { ...b, title: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="عنوان التمرين"
                                    className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold"
                                  />
                                  <textarea
                                    rows={3}
                                    value={blk.prompt}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "practice"
                                          ? { ...b, prompt: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="نص السؤال أو التمرين..."
                                    className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs leading-6"
                                  />
                                  <div className="grid grid-cols-2 gap-2">
                                    <div>
                                      <label className="mb-1 block text-[11px] font-bold text-slate-600">
                                        شكل مساحة الكتابة
                                      </label>
                                      <select
                                        value={blk.spaceStyle}
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) =>
                                            b.type === "practice"
                                              ? {
                                                  ...b,
                                                  spaceStyle:
                                                    e.target.value === "grid" ||
                                                    e.target.value === "blank"
                                                      ? e.target.value
                                                      : "lined",
                                                }
                                              : b
                                          )
                                        }
                                        className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs font-bold"
                                      >
                                        <option value="lined">سطور متقطعة للكتابة</option>
                                        <option value="grid">شبكة مربعات (حسابات)</option>
                                        <option value="blank">إطار أبيض فارغ</option>
                                      </select>
                                    </div>
                                    <div>
                                      <label className="mb-1 block text-[11px] font-bold text-slate-600">
                                        عدد السطور ({blk.answerSpaceLines})
                                      </label>
                                      <input
                                        type="range"
                                        min={2}
                                        max={12}
                                        value={blk.answerSpaceLines}
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) =>
                                            b.type === "practice"
                                              ? {
                                                  ...b,
                                                  answerSpaceLines: Number(
                                                    e.target.value
                                                  ),
                                                }
                                              : b
                                          )
                                        }
                                        className="mt-1.5 w-full accent-blue-600"
                                      />
                                    </div>
                                  </div>
                                  <input
                                    type="text"
                                    value={blk.solutionHint ?? ""}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "practice"
                                          ? { ...b, solutionHint: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="تلميح صغير (اختياري)"
                                    className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                                  />
                                </div>
                              )}

                              {blk.type === "callout" && (
                                <div className="space-y-2">
                                  <div className="flex gap-2">
                                    <select
                                      value={blk.kind}
                                      onChange={(e) =>
                                        updateBlock(blk.id, (b) =>
                                          b.type === "callout"
                                            ? {
                                                ...b,
                                                kind:
                                                  e.target.value === "tip"
                                                    ? "tip"
                                                    : "trap",
                                              }
                                            : b
                                        )
                                      }
                                      className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-bold"
                                    >
                                      <option value="trap">فخ الامتحان (!)</option>
                                      <option value="tip">نصيحة مهمة (★)</option>
                                    </select>
                                    <input
                                      type="text"
                                      value={blk.title}
                                      onChange={(e) =>
                                        updateBlock(blk.id, (b) =>
                                          b.type === "callout"
                                            ? { ...b, title: e.target.value }
                                            : b
                                        )
                                      }
                                      placeholder="العنوان"
                                      className="h-8 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold"
                                    />
                                  </div>
                                  <textarea
                                    rows={2}
                                    value={blk.text}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "callout"
                                          ? { ...b, text: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="نص التنبيه..."
                                    className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs"
                                  />
                                </div>
                              )}

                              {blk.type === "vocab" && (
                                <div className="space-y-2">
                                  <input
                                    type="text"
                                    value={blk.title ?? ""}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "vocab"
                                          ? { ...b, title: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="عنوان القاموس"
                                    className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold"
                                  />
                                  {blk.items.map((item, vIdx) => (
                                    <div key={vIdx} className="flex items-center gap-1.5">
                                      <input
                                        type="text"
                                        dir="ltr"
                                        value={item.fr}
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) => {
                                            if (b.type !== "vocab") return b;
                                            const items = [...b.items];
                                            items[vIdx] = {
                                              ...items[vIdx],
                                              fr: e.target.value,
                                            };
                                            return { ...b, items };
                                          })
                                        }
                                        placeholder="Terme FR"
                                        className="h-7 flex-1 rounded border border-slate-200 bg-white px-2 text-xs"
                                      />
                                      <input
                                        type="text"
                                        value={item.ar}
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) => {
                                            if (b.type !== "vocab") return b;
                                            const items = [...b.items];
                                            items[vIdx] = {
                                              ...items[vIdx],
                                              ar: e.target.value,
                                            };
                                            return { ...b, items };
                                          })
                                        }
                                        placeholder="المعنى بالعربية"
                                        className="h-7 flex-1 rounded border border-slate-200 bg-white px-2 text-xs"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateBlock(blk.id, (b) =>
                                            b.type === "vocab"
                                              ? {
                                                  ...b,
                                                  items: b.items.filter(
                                                    (_, i2) => i2 !== vIdx
                                                  ),
                                                }
                                              : b
                                          )
                                        }
                                        className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 bg-white text-red-500 hover:bg-red-50"
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    </div>
                                  ))}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "vocab"
                                          ? {
                                              ...b,
                                              items: [...b.items, { fr: "", ar: "" }],
                                            }
                                          : b
                                      )
                                    }
                                    className="rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                                  >
                                    + مصطلح
                                  </button>
                                </div>
                              )}

                              {blk.type === "analogy" && (
                                <div className="space-y-2">
                                  <input
                                    type="text"
                                    value={blk.title ?? ""}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "analogy"
                                          ? { ...b, title: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="عنوان التشبيه"
                                    className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold"
                                  />
                                  <textarea
                                    rows={2}
                                    value={blk.realWorld}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "analogy"
                                          ? { ...b, realWorld: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="المثال من الحياة اليومية..."
                                    className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs"
                                  />
                                  <textarea
                                    rows={2}
                                    value={blk.connection}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "analogy"
                                          ? { ...b, connection: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="الرابط بالدرس والامتحان..."
                                    className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs"
                                  />
                                </div>
                              )}

                              {blk.type === "flowchart" && (
                                <div className="space-y-2">
                                  <div className="flex gap-2">
                                    <input
                                      type="text"
                                      value={blk.title}
                                      onChange={(e) =>
                                        updateBlock(blk.id, (b) =>
                                          b.type === "flowchart"
                                            ? { ...b, title: e.target.value }
                                            : b
                                        )
                                      }
                                      placeholder="عنوان الخطاطة"
                                      className="h-8 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold"
                                    />
                                    <select
                                      value={blk.direction}
                                      onChange={(e) =>
                                        updateBlock(blk.id, (b) =>
                                          b.type === "flowchart"
                                            ? {
                                                ...b,
                                                direction:
                                                  e.target.value === "vertical"
                                                    ? "vertical"
                                                    : "horizontal",
                                              }
                                            : b
                                        )
                                      }
                                      className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-bold"
                                    >
                                      <option value="horizontal">أفقية (مسار)</option>
                                      <option value="vertical">عمودية (تدفق)</option>
                                    </select>
                                  </div>
                                  {blk.nodes.map((node, nIdx) => (
                                    <div key={nIdx} className="flex items-center gap-1.5">
                                      <input
                                        type="text"
                                        value={node.label}
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) => {
                                            if (b.type !== "flowchart") return b;
                                            const nodes = [...b.nodes];
                                            nodes[nIdx] = {
                                              ...nodes[nIdx],
                                              label: e.target.value,
                                            };
                                            return { ...b, nodes };
                                          })
                                        }
                                        placeholder="عنوان المرحلة"
                                        className="h-7 flex-1 rounded border border-slate-200 bg-white px-2 text-xs font-bold"
                                      />
                                      <input
                                        type="text"
                                        value={node.sublabel ?? ""}
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) => {
                                            if (b.type !== "flowchart") return b;
                                            const nodes = [...b.nodes];
                                            nodes[nIdx] = {
                                              ...nodes[nIdx],
                                              sublabel: e.target.value,
                                            };
                                            return { ...b, nodes };
                                          })
                                        }
                                        placeholder="وصف قصير"
                                        className="h-7 flex-1 rounded border border-slate-200 bg-white px-2 text-xs"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateBlock(blk.id, (b) =>
                                            b.type === "flowchart" && b.nodes.length > 1
                                              ? {
                                                  ...b,
                                                  nodes: b.nodes.filter(
                                                    (_, i2) => i2 !== nIdx
                                                  ),
                                                }
                                              : b
                                          )
                                        }
                                        className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 bg-white text-red-500 hover:bg-red-50"
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    </div>
                                  ))}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "flowchart"
                                          ? {
                                              ...b,
                                              nodes: [
                                                ...b.nodes,
                                                {
                                                  label: `مرحلة ${b.nodes.length + 1}`,
                                                  sublabel: "",
                                                },
                                              ],
                                            }
                                          : b
                                      )
                                    }
                                    className="rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                                  >
                                    + مرحلة
                                  </button>
                                </div>
                              )}

                              {blk.type === "t_account" && (
                                <div className="space-y-2">
                                  <input
                                    type="text"
                                    value={blk.title ?? ""}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "t_account"
                                          ? { ...b, title: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="عنوان البلوك"
                                    className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold"
                                  />
                                  <div className="grid grid-cols-3 gap-1.5">
                                    <input
                                      type="text"
                                      dir="ltr"
                                      value={blk.accountCode}
                                      onChange={(e) =>
                                        updateBlock(blk.id, (b) =>
                                          b.type === "t_account"
                                            ? { ...b, accountCode: e.target.value }
                                            : b
                                        )
                                      }
                                      placeholder="5141"
                                      className="h-8 rounded-lg border border-slate-200 bg-white px-2 font-mono-num text-xs font-bold"
                                    />
                                    <input
                                      type="text"
                                      dir="ltr"
                                      value={blk.accountName}
                                      onChange={(e) =>
                                        updateBlock(blk.id, (b) =>
                                          b.type === "t_account"
                                            ? { ...b, accountName: e.target.value }
                                            : b
                                        )
                                      }
                                      placeholder="Banque"
                                      className="col-span-2 h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-bold"
                                    />
                                  </div>
                                  <div className="grid gap-2 sm:grid-cols-2">
                                    <div className="space-y-1 rounded-lg border border-emerald-200 bg-white p-2">
                                      <input
                                        type="text"
                                        value={blk.debitLabel ?? "Débit (+)"}
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) =>
                                            b.type === "t_account"
                                              ? { ...b, debitLabel: e.target.value }
                                              : b
                                          )
                                        }
                                        className="h-7 w-full rounded border border-emerald-200 bg-emerald-50/40 px-2 text-[11px] font-bold"
                                      />
                                      {blk.debitItems.map((d, dIdx) => (
                                        <div key={dIdx} className="flex gap-1">
                                          <input
                                            type="text"
                                            dir="ltr"
                                            value={d.label}
                                            onChange={(e) =>
                                              updateBlock(blk.id, (b) => {
                                                if (b.type !== "t_account") return b;
                                                const debitItems = [...b.debitItems];
                                                debitItems[dIdx] = {
                                                  ...debitItems[dIdx],
                                                  label: e.target.value,
                                                };
                                                return { ...b, debitItems };
                                              })
                                            }
                                            placeholder="Libellé"
                                            className="h-7 min-w-0 flex-1 rounded border border-slate-200 px-1.5 text-[11px]"
                                          />
                                          <input
                                            type="text"
                                            dir="ltr"
                                            value={d.amount}
                                            onChange={(e) =>
                                              updateBlock(blk.id, (b) => {
                                                if (b.type !== "t_account") return b;
                                                const debitItems = [...b.debitItems];
                                                debitItems[dIdx] = {
                                                  ...debitItems[dIdx],
                                                  amount: e.target.value,
                                                };
                                                return { ...b, debitItems };
                                              })
                                            }
                                            placeholder="فارغ للحل"
                                            className="h-7 w-20 rounded border border-slate-200 px-1.5 font-mono-num text-[11px]"
                                          />
                                        </div>
                                      ))}
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateBlock(blk.id, (b) =>
                                            b.type === "t_account"
                                              ? {
                                                  ...b,
                                                  debitItems: [
                                                    ...b.debitItems,
                                                    { label: "Opération", amount: "" },
                                                  ],
                                                }
                                              : b
                                          )
                                        }
                                        className="rounded border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700 hover:bg-slate-50"
                                      >
                                        + Débit
                                      </button>
                                    </div>
                                    <div className="space-y-1 rounded-lg border border-blue-200 bg-white p-2">
                                      <input
                                        type="text"
                                        value={blk.creditLabel ?? "Crédit (-)"}
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) =>
                                            b.type === "t_account"
                                              ? { ...b, creditLabel: e.target.value }
                                              : b
                                          )
                                        }
                                        className="h-7 w-full rounded border border-blue-200 bg-blue-50/40 px-2 text-[11px] font-bold"
                                      />
                                      {blk.creditItems.map((c, cIdx) => (
                                        <div key={cIdx} className="flex gap-1">
                                          <input
                                            type="text"
                                            dir="ltr"
                                            value={c.label}
                                            onChange={(e) =>
                                              updateBlock(blk.id, (b) => {
                                                if (b.type !== "t_account") return b;
                                                const creditItems = [...b.creditItems];
                                                creditItems[cIdx] = {
                                                  ...creditItems[cIdx],
                                                  label: e.target.value,
                                                };
                                                return { ...b, creditItems };
                                              })
                                            }
                                            placeholder="Libellé"
                                            className="h-7 min-w-0 flex-1 rounded border border-slate-200 px-1.5 text-[11px]"
                                          />
                                          <input
                                            type="text"
                                            dir="ltr"
                                            value={c.amount}
                                            onChange={(e) =>
                                              updateBlock(blk.id, (b) => {
                                                if (b.type !== "t_account") return b;
                                                const creditItems = [...b.creditItems];
                                                creditItems[cIdx] = {
                                                  ...creditItems[cIdx],
                                                  amount: e.target.value,
                                                };
                                                return { ...b, creditItems };
                                              })
                                            }
                                            placeholder="فارغ للحل"
                                            className="h-7 w-20 rounded border border-slate-200 px-1.5 font-mono-num text-[11px]"
                                          />
                                        </div>
                                      ))}
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateBlock(blk.id, (b) =>
                                            b.type === "t_account"
                                              ? {
                                                  ...b,
                                                  creditItems: [
                                                    ...b.creditItems,
                                                    { label: "Opération", amount: "" },
                                                  ],
                                                }
                                              : b
                                          )
                                        }
                                        className="rounded border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700 hover:bg-slate-50"
                                      >
                                        + Crédit
                                      </button>
                                    </div>
                                  </div>
                                  <input
                                    type="text"
                                    dir="ltr"
                                    value={blk.footerNote ?? ""}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "t_account"
                                          ? { ...b, footerNote: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="Solde final = ............ DH (اختياري)"
                                    className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 font-mono-num text-xs"
                                  />
                                </div>
                              )}

                              {blk.type === "calc_cascade" && (
                                <div className="space-y-2">
                                  <input
                                    type="text"
                                    value={blk.title}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "calc_cascade"
                                          ? { ...b, title: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="عنوان سلسلة الحساب"
                                    className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold"
                                  />
                                  {blk.rows.map((r, rIdx) => (
                                    <div key={rIdx} className="flex items-center gap-1">
                                      <select
                                        value={r.operator ?? ""}
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) => {
                                            if (b.type !== "calc_cascade") return b;
                                            const rows = [...b.rows];
                                            rows[rIdx] = {
                                              ...rows[rIdx],
                                              operator: e.target.value as
                                                | "+"
                                                | "-"
                                                | "×"
                                                | "="
                                                | "",
                                            };
                                            return { ...b, rows };
                                          })
                                        }
                                        className="h-7 w-12 rounded border border-slate-200 bg-white px-1 font-mono-num text-xs font-bold"
                                      >
                                        <option value="">•</option>
                                        <option value="+">+</option>
                                        <option value="-">-</option>
                                        <option value="×">×</option>
                                        <option value="=">=</option>
                                      </select>
                                      <input
                                        type="text"
                                        value={r.label}
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) => {
                                            if (b.type !== "calc_cascade") return b;
                                            const rows = [...b.rows];
                                            rows[rIdx] = {
                                              ...rows[rIdx],
                                              label: e.target.value,
                                            };
                                            return { ...b, rows };
                                          })
                                        }
                                        placeholder="العنصر"
                                        className="h-7 min-w-0 flex-1 rounded border border-slate-200 bg-white px-2 text-xs"
                                      />
                                      <input
                                        type="text"
                                        dir="ltr"
                                        value={r.value}
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) => {
                                            if (b.type !== "calc_cascade") return b;
                                            const rows = [...b.rows];
                                            rows[rIdx] = {
                                              ...rows[rIdx],
                                              value: e.target.value,
                                            };
                                            return { ...b, rows };
                                          })
                                        }
                                        placeholder="فارغ للحل"
                                        className="h-7 w-24 rounded border border-slate-200 bg-white px-2 font-mono-num text-xs"
                                      />
                                      <label
                                        title="تمييز النتيجة"
                                        className="flex h-7 items-center gap-1 rounded border border-slate-200 bg-white px-1.5 text-[10px] font-bold text-slate-600"
                                      >
                                        <input
                                          type="checkbox"
                                          checked={Boolean(r.isHighlight)}
                                          onChange={(e) =>
                                            updateBlock(blk.id, (b) => {
                                              if (b.type !== "calc_cascade") return b;
                                              const rows = [...b.rows];
                                              rows[rIdx] = {
                                                ...rows[rIdx],
                                                isHighlight: e.target.checked,
                                              };
                                              return { ...b, rows };
                                            })
                                          }
                                        />
                                        نتيجة
                                      </label>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateBlock(blk.id, (b) =>
                                            b.type === "calc_cascade" && b.rows.length > 1
                                              ? {
                                                  ...b,
                                                  rows: b.rows.filter(
                                                    (_, i2) => i2 !== rIdx
                                                  ),
                                                }
                                              : b
                                          )
                                        }
                                        className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 bg-white text-red-500 hover:bg-red-50"
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    </div>
                                  ))}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "calc_cascade"
                                          ? {
                                              ...b,
                                              rows: [
                                                ...b.rows,
                                                {
                                                  label: "عنصر جديد",
                                                  operator: "+",
                                                  value: "",
                                                  isHighlight: false,
                                                },
                                              ],
                                            }
                                          : b
                                      )
                                    }
                                    className="rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                                  >
                                    + سطر حسابي
                                  </button>
                                </div>
                              )}

                              {blk.type === "quiz_hook" && (
                                <div className="space-y-2">
                                  <input
                                    type="text"
                                    value={blk.title ?? ""}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "quiz_hook"
                                          ? { ...b, title: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="عنوان التحدي"
                                    className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold"
                                  />
                                  <textarea
                                    rows={2}
                                    value={blk.question}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "quiz_hook"
                                          ? { ...b, question: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="نص السؤال..."
                                    className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs"
                                  />
                                  <textarea
                                    rows={3}
                                    value={blk.options.join("\n")}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "quiz_hook"
                                          ? {
                                              ...b,
                                              options: e.target.value.split("\n"),
                                            }
                                          : b
                                      )
                                    }
                                    placeholder="كل اختيار في سطر..."
                                    className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs"
                                  />
                                  <input
                                    type="text"
                                    value={blk.revealNote ?? ""}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "quiz_hook"
                                          ? { ...b, revealNote: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="ملاحظة أسفل السؤال (اختياري)"
                                    className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                                  />
                                </div>
                              )}

                              {blk.type === "xray_anatomy" && (
                                <div className="space-y-2">
                                  <input
                                    type="text"
                                    value={blk.title}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "xray_anatomy"
                                          ? { ...b, title: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="عنوان التشريح"
                                    className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold"
                                  />
                                  <div className="flex gap-2">
                                    <input
                                      type="text"
                                      dir={blk.expressionDir === "rtl" ? "rtl" : "ltr"}
                                      value={blk.expression}
                                      onChange={(e) =>
                                        updateBlock(blk.id, (b) =>
                                          b.type === "xray_anatomy"
                                            ? { ...b, expression: e.target.value }
                                            : b
                                        )
                                      }
                                      placeholder="العبارة أو القاعدة الرئيسية..."
                                      className="h-8 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 font-mono-num text-xs font-bold"
                                    />
                                    <select
                                      value={blk.expressionDir ?? "ltr"}
                                      onChange={(e) =>
                                        updateBlock(blk.id, (b) =>
                                          b.type === "xray_anatomy"
                                            ? {
                                                ...b,
                                                expressionDir:
                                                  e.target.value === "rtl" ? "rtl" : "ltr",
                                              }
                                            : b
                                        )
                                      }
                                      className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-bold"
                                    >
                                      <option value="ltr">LTR</option>
                                      <option value="rtl">RTL</option>
                                    </select>
                                  </div>
                                  {blk.tokens.map((tk, tIdx) => (
                                    <div
                                      key={tIdx}
                                      className="space-y-1.5 rounded-lg border border-slate-200 bg-white p-2"
                                    >
                                      <div className="flex gap-1.5">
                                        <input
                                          type="text"
                                          dir="ltr"
                                          value={tk.token}
                                          onChange={(e) =>
                                            updateBlock(blk.id, (b) => {
                                              if (b.type !== "xray_anatomy") return b;
                                              const tokens = [...b.tokens];
                                              tokens[tIdx] = {
                                                ...tokens[tIdx],
                                                token: e.target.value,
                                              };
                                              return { ...b, tokens };
                                            })
                                          }
                                          placeholder="الجزء / المصطلح"
                                          className="h-7 flex-1 rounded border border-slate-200 px-2 font-mono-num text-[11px] font-bold"
                                        />
                                        <input
                                          type="text"
                                          value={tk.role}
                                          onChange={(e) =>
                                            updateBlock(blk.id, (b) => {
                                              if (b.type !== "xray_anatomy") return b;
                                              const tokens = [...b.tokens];
                                              tokens[tIdx] = {
                                                ...tokens[tIdx],
                                                role: e.target.value,
                                              };
                                              return { ...b, tokens };
                                            })
                                          }
                                          placeholder="الدور"
                                          className="h-7 flex-1 rounded border border-slate-200 px-2 text-[11px] font-bold"
                                        />
                                        <select
                                          value={tk.color ?? "primary"}
                                          onChange={(e) =>
                                            updateBlock(blk.id, (b) => {
                                              if (b.type !== "xray_anatomy") return b;
                                              const tokens = [...b.tokens];
                                              tokens[tIdx] = {
                                                ...tokens[tIdx],
                                                color: e.target.value as
                                                  | "primary"
                                                  | "secondary"
                                                  | "accent"
                                                  | "neutral",
                                              };
                                              return { ...b, tokens };
                                            })
                                          }
                                          className="h-7 rounded border border-slate-200 px-1.5 text-[10px] font-bold"
                                        >
                                          <option value="primary">رئيسي</option>
                                          <option value="secondary">ثانوي</option>
                                          <option value="accent">بارز</option>
                                          <option value="neutral">محايد</option>
                                        </select>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            updateBlock(blk.id, (b) =>
                                              b.type === "xray_anatomy" && b.tokens.length > 1
                                                ? {
                                                    ...b,
                                                    tokens: b.tokens.filter(
                                                      (_, i2) => i2 !== tIdx
                                                    ),
                                                  }
                                                : b
                                            )
                                          }
                                          className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 text-red-500 hover:bg-red-50"
                                        >
                                          <Trash2 size={12} />
                                        </button>
                                      </div>
                                      <input
                                        type="text"
                                        value={tk.meaning}
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) => {
                                            if (b.type !== "xray_anatomy") return b;
                                            const tokens = [...b.tokens];
                                            tokens[tIdx] = {
                                              ...tokens[tIdx],
                                              meaning: e.target.value,
                                            };
                                            return { ...b, tokens };
                                          })
                                        }
                                        placeholder="المعنى بالدارجة..."
                                        className="h-7 w-full rounded border border-slate-200 px-2 text-xs"
                                      />
                                    </div>
                                  ))}
                                  <div className="flex flex-wrap items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateBlock(blk.id, (b) =>
                                          b.type === "xray_anatomy"
                                            ? {
                                                ...b,
                                                tokens: [
                                                  ...b.tokens,
                                                  {
                                                    token: "Élément",
                                                    role: "الدور",
                                                    meaning: "الشرح بالدارجة",
                                                    color: "primary",
                                                  },
                                                ],
                                              }
                                            : b
                                        )
                                      }
                                      className="rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                                    >
                                      + جزء للتشريح
                                    </button>
                                  </div>
                                  <input
                                    type="text"
                                    value={blk.takeaway ?? ""}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "xray_anatomy"
                                          ? { ...b, takeaway: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="الخلاصة الذهبية أسفل التشريح (اختياري)"
                                    className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                                  />
                                </div>
                              )}

                              {blk.type === "mind_tree" && (
                                <div className="space-y-2">
                                  <input
                                    type="text"
                                    value={blk.title ?? ""}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "mind_tree"
                                          ? { ...b, title: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="عنوان الخريطة الذهنية"
                                    className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold"
                                  />
                                  <div className="grid gap-1.5 sm:grid-cols-2">
                                    <input
                                      type="text"
                                      value={blk.rootTitle}
                                      onChange={(e) =>
                                        updateBlock(blk.id, (b) =>
                                          b.type === "mind_tree"
                                            ? { ...b, rootTitle: e.target.value }
                                            : b
                                        )
                                      }
                                      placeholder="المفهوم المركزي (فوق)"
                                      className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold"
                                    />
                                    <input
                                      type="text"
                                      value={blk.rootSubtitle ?? ""}
                                      onChange={(e) =>
                                        updateBlock(blk.id, (b) =>
                                          b.type === "mind_tree"
                                            ? { ...b, rootSubtitle: e.target.value }
                                            : b
                                        )
                                      }
                                      placeholder="شرح مختصر للجذر (اختياري)"
                                      className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                                    />
                                  </div>
                                  {blk.branches.map((br, bIdx) => (
                                    <div
                                      key={bIdx}
                                      className="space-y-1.5 rounded-lg border border-slate-200 bg-white p-2"
                                    >
                                      <div className="flex gap-1.5">
                                        <input
                                          type="text"
                                          value={br.title}
                                          onChange={(e) =>
                                            updateBlock(blk.id, (b) => {
                                              if (b.type !== "mind_tree") return b;
                                              const branches = [...b.branches];
                                              branches[bIdx] = {
                                                ...branches[bIdx],
                                                title: e.target.value,
                                              };
                                              return { ...b, branches };
                                            })
                                          }
                                          placeholder="عنوان الفرع"
                                          className="h-7 flex-1 rounded border border-slate-200 px-2 text-xs font-bold"
                                        />
                                        <input
                                          type="text"
                                          value={br.badge ?? ""}
                                          onChange={(e) =>
                                            updateBlock(blk.id, (b) => {
                                              if (b.type !== "mind_tree") return b;
                                              const branches = [...b.branches];
                                              branches[bIdx] = {
                                                ...branches[bIdx],
                                                badge: e.target.value,
                                              };
                                              return { ...b, branches };
                                            })
                                          }
                                          placeholder="رمز (Cl.2)"
                                          className="h-7 w-24 rounded border border-slate-200 px-2 text-[11px] font-bold"
                                        />
                                        <button
                                          type="button"
                                          onClick={() =>
                                            updateBlock(blk.id, (b) =>
                                              b.type === "mind_tree" && b.branches.length > 1
                                                ? {
                                                    ...b,
                                                    branches: b.branches.filter(
                                                      (_, i2) => i2 !== bIdx
                                                    ),
                                                  }
                                                : b
                                            )
                                          }
                                          className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 text-red-500 hover:bg-red-50"
                                        >
                                          <Trash2 size={12} />
                                        </button>
                                      </div>
                                      <textarea
                                        rows={2}
                                        value={br.items.join("\n")}
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) => {
                                            if (b.type !== "mind_tree") return b;
                                            const branches = [...b.branches];
                                            branches[bIdx] = {
                                              ...branches[bIdx],
                                              items: e.target.value.split("\n"),
                                            };
                                            return { ...b, branches };
                                          })
                                        }
                                        placeholder="نقاط الفرع (كل نقطة فسطر)..."
                                        className="w-full rounded border border-slate-200 p-1.5 text-xs"
                                      />
                                    </div>
                                  ))}
                                  {blk.branches.length < 4 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateBlock(blk.id, (b) =>
                                          b.type === "mind_tree" && b.branches.length < 4
                                            ? {
                                                ...b,
                                                branches: [
                                                  ...b.branches,
                                                  {
                                                    title: `فرع ${b.branches.length + 1}`,
                                                    badge: "",
                                                    items: ["نقطة أساسية"],
                                                  },
                                                ],
                                              }
                                            : b
                                        )
                                      }
                                      className="rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                                    >
                                      + فرع جديد (حد أقصى 4)
                                    </button>
                                  )}
                                </div>
                              )}

                              {blk.type === "journal_entry" && (
                                <div className="space-y-2">
                                  <div className="flex gap-2">
                                    <input
                                      type="text"
                                      value={blk.title ?? ""}
                                      onChange={(e) =>
                                        updateBlock(blk.id, (b) =>
                                          b.type === "journal_entry"
                                            ? { ...b, title: e.target.value }
                                            : b
                                        )
                                      }
                                      placeholder="عنوان القيد اليومي"
                                      className="h-8 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold"
                                    />
                                    <input
                                      type="text"
                                      dir="ltr"
                                      value={blk.dateLabel}
                                      onChange={(e) =>
                                        updateBlock(blk.id, (b) =>
                                          b.type === "journal_entry"
                                            ? { ...b, dateLabel: e.target.value }
                                            : b
                                        )
                                      }
                                      placeholder="15/03/2026"
                                      className="h-8 w-28 rounded-lg border border-slate-200 bg-white px-2 font-mono-num text-xs font-bold"
                                    />
                                  </div>
                                  {blk.lines.map((ln, lIdx) => (
                                    <div key={lIdx} className="flex items-center gap-1">
                                      <select
                                        value={ln.side}
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) => {
                                            if (b.type !== "journal_entry") return b;
                                            const lines = [...b.lines];
                                            lines[lIdx] = {
                                              ...lines[lIdx],
                                              side: e.target.value === "C" ? "C" : "D",
                                            };
                                            return { ...b, lines };
                                          })
                                        }
                                        className="h-7 w-12 rounded border border-slate-200 bg-white px-1 font-mono-num text-xs font-bold"
                                      >
                                        <option value="D">D</option>
                                        <option value="C">C</option>
                                      </select>
                                      <input
                                        type="text"
                                        dir="ltr"
                                        value={ln.accountCode}
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) => {
                                            if (b.type !== "journal_entry") return b;
                                            const lines = [...b.lines];
                                            lines[lIdx] = {
                                              ...lines[lIdx],
                                              accountCode: e.target.value,
                                            };
                                            return { ...b, lines };
                                          })
                                        }
                                        placeholder="Code"
                                        className="h-7 w-16 rounded border border-slate-200 bg-white px-1.5 font-mono-num text-[11px] font-bold"
                                      />
                                      <input
                                        type="text"
                                        dir="ltr"
                                        value={ln.accountName}
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) => {
                                            if (b.type !== "journal_entry") return b;
                                            const lines = [...b.lines];
                                            lines[lIdx] = {
                                              ...lines[lIdx],
                                              accountName: e.target.value,
                                            };
                                            return { ...b, lines };
                                          })
                                        }
                                        placeholder="Intitulé du compte"
                                        className="h-7 min-w-0 flex-1 rounded border border-slate-200 bg-white px-1.5 text-[11px]"
                                      />
                                      <input
                                        type="text"
                                        dir="ltr"
                                        value={
                                          ln.side === "D"
                                            ? ln.debitAmount ?? ""
                                            : ln.creditAmount ?? ""
                                        }
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) => {
                                            if (b.type !== "journal_entry") return b;
                                            const lines = [...b.lines];
                                            if (ln.side === "D") {
                                              lines[lIdx] = {
                                                ...lines[lIdx],
                                                debitAmount: e.target.value,
                                              };
                                            } else {
                                              lines[lIdx] = {
                                                ...lines[lIdx],
                                                creditAmount: e.target.value,
                                              };
                                            }
                                            return { ...b, lines };
                                          })
                                        }
                                        placeholder="فارغ للحل"
                                        className="h-7 w-24 rounded border border-slate-200 bg-white px-1.5 font-mono-num text-[11px]"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateBlock(blk.id, (b) =>
                                            b.type === "journal_entry" && b.lines.length > 1
                                              ? {
                                                  ...b,
                                                  lines: b.lines.filter(
                                                    (_, i2) => i2 !== lIdx
                                                  ),
                                                }
                                              : b
                                          )
                                        }
                                        className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 bg-white text-red-500 hover:bg-red-50"
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    </div>
                                  ))}
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateBlock(blk.id, (b) =>
                                          b.type === "journal_entry"
                                            ? {
                                                ...b,
                                                lines: [
                                                  ...b.lines,
                                                  {
                                                    side: "C",
                                                    accountCode: "4411",
                                                    accountName: "Fournisseurs",
                                                    creditAmount: "",
                                                  },
                                                ],
                                              }
                                            : b
                                        )
                                      }
                                      className="rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                                    >
                                      + سطر قيد
                                    </button>
                                  </div>
                                  <input
                                    type="text"
                                    dir="ltr"
                                    value={blk.libelle}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "journal_entry"
                                          ? { ...b, libelle: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="Libellé de l'opération..."
                                    className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                                  />
                                </div>
                              )}

                              {blk.type === "bilan_map" && (
                                <div className="space-y-2">
                                  <input
                                    type="text"
                                    value={blk.title}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "bilan_map"
                                          ? { ...b, title: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="عنوان خريطة الميزانية"
                                    className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold"
                                  />
                                  <div className="grid gap-2 sm:grid-cols-2">
                                    <div className="space-y-1.5 rounded-lg border border-blue-200 bg-white p-2">
                                      <input
                                        type="text"
                                        value={blk.leftHeader}
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) =>
                                            b.type === "bilan_map"
                                              ? { ...b, leftHeader: e.target.value }
                                              : b
                                          )
                                        }
                                        className="h-7 w-full rounded border border-blue-200 bg-blue-50/40 px-2 text-[11px] font-bold"
                                      />
                                      {blk.leftRows.map((lr, lrIdx) => (
                                        <div key={lrIdx} className="flex gap-1">
                                          <input
                                            type="text"
                                            dir="ltr"
                                            value={lr.codeTag ?? ""}
                                            onChange={(e) =>
                                              updateBlock(blk.id, (b) => {
                                                if (b.type !== "bilan_map") return b;
                                                const leftRows = [...b.leftRows];
                                                leftRows[lrIdx] = {
                                                  ...leftRows[lrIdx],
                                                  codeTag: e.target.value,
                                                };
                                                return { ...b, leftRows };
                                              })
                                            }
                                            placeholder="Cl.2"
                                            className="h-7 w-12 rounded border border-slate-200 px-1 font-mono-num text-[10px] font-bold"
                                          />
                                          <input
                                            type="text"
                                            dir="ltr"
                                            value={lr.label}
                                            onChange={(e) =>
                                              updateBlock(blk.id, (b) => {
                                                if (b.type !== "bilan_map") return b;
                                                const leftRows = [...b.leftRows];
                                                leftRows[lrIdx] = {
                                                  ...leftRows[lrIdx],
                                                  label: e.target.value,
                                                };
                                                return { ...b, leftRows };
                                              })
                                            }
                                            placeholder="Rubrique"
                                            className="h-7 min-w-0 flex-1 rounded border border-slate-200 px-1.5 text-[11px]"
                                          />
                                          <input
                                            type="text"
                                            dir="ltr"
                                            value={lr.amount}
                                            onChange={(e) =>
                                              updateBlock(blk.id, (b) => {
                                                if (b.type !== "bilan_map") return b;
                                                const leftRows = [...b.leftRows];
                                                leftRows[lrIdx] = {
                                                  ...leftRows[lrIdx],
                                                  amount: e.target.value,
                                                };
                                                return { ...b, leftRows };
                                              })
                                            }
                                            placeholder="فارغ"
                                            className="h-7 w-20 rounded border border-slate-200 px-1.5 font-mono-num text-[11px]"
                                          />
                                        </div>
                                      ))}
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateBlock(blk.id, (b) =>
                                            b.type === "bilan_map"
                                              ? {
                                                  ...b,
                                                  leftRows: [
                                                    ...b.leftRows,
                                                    { codeTag: "Cl.3", label: "Élément", amount: "" },
                                                  ],
                                                }
                                              : b
                                          )
                                        }
                                        className="rounded border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700 hover:bg-slate-50"
                                      >
                                        + Actif
                                      </button>
                                    </div>
                                    <div className="space-y-1.5 rounded-lg border border-emerald-200 bg-white p-2">
                                      <input
                                        type="text"
                                        value={blk.rightHeader}
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) =>
                                            b.type === "bilan_map"
                                              ? { ...b, rightHeader: e.target.value }
                                              : b
                                          )
                                        }
                                        className="h-7 w-full rounded border border-emerald-200 bg-emerald-50/40 px-2 text-[11px] font-bold"
                                      />
                                      {blk.rightRows.map((rr, rrIdx) => (
                                        <div key={rrIdx} className="flex gap-1">
                                          <input
                                            type="text"
                                            dir="ltr"
                                            value={rr.codeTag ?? ""}
                                            onChange={(e) =>
                                              updateBlock(blk.id, (b) => {
                                                if (b.type !== "bilan_map") return b;
                                                const rightRows = [...b.rightRows];
                                                rightRows[rrIdx] = {
                                                  ...rightRows[rrIdx],
                                                  codeTag: e.target.value,
                                                };
                                                return { ...b, rightRows };
                                              })
                                            }
                                            placeholder="Cl.1"
                                            className="h-7 w-12 rounded border border-slate-200 px-1 font-mono-num text-[10px] font-bold"
                                          />
                                          <input
                                            type="text"
                                            dir="ltr"
                                            value={rr.label}
                                            onChange={(e) =>
                                              updateBlock(blk.id, (b) => {
                                                if (b.type !== "bilan_map") return b;
                                                const rightRows = [...b.rightRows];
                                                rightRows[rrIdx] = {
                                                  ...rightRows[rrIdx],
                                                  label: e.target.value,
                                                };
                                                return { ...b, rightRows };
                                              })
                                            }
                                            placeholder="Rubrique"
                                            className="h-7 min-w-0 flex-1 rounded border border-slate-200 px-1.5 text-[11px]"
                                          />
                                          <input
                                            type="text"
                                            dir="ltr"
                                            value={rr.amount}
                                            onChange={(e) =>
                                              updateBlock(blk.id, (b) => {
                                                if (b.type !== "bilan_map") return b;
                                                const rightRows = [...b.rightRows];
                                                rightRows[rrIdx] = {
                                                  ...rightRows[rrIdx],
                                                  amount: e.target.value,
                                                };
                                                return { ...b, rightRows };
                                              })
                                            }
                                            placeholder="فارغ"
                                            className="h-7 w-20 rounded border border-slate-200 px-1.5 font-mono-num text-[11px]"
                                          />
                                        </div>
                                      ))}
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateBlock(blk.id, (b) =>
                                            b.type === "bilan_map"
                                              ? {
                                                  ...b,
                                                  rightRows: [
                                                    ...b.rightRows,
                                                    { codeTag: "Cl.4", label: "Élément", amount: "" },
                                                  ],
                                                }
                                              : b
                                          )
                                        }
                                        className="rounded border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700 hover:bg-slate-50"
                                      >
                                        + Passif
                                      </button>
                                    </div>
                                  </div>
                                  <input
                                    type="text"
                                    value={blk.balanceCheckNote ?? ""}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "bilan_map"
                                          ? { ...b, balanceCheckNote: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="ملاحظة التوازن الأسفل (اختياري)"
                                    className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                                  />
                                </div>
                              )}

                              {blk.type === "mistake_xray" && (
                                <div className="space-y-2">
                                  <div className="flex gap-2">
                                    <input
                                      type="text"
                                      value={blk.title ?? ""}
                                      onChange={(e) =>
                                        updateBlock(blk.id, (b) =>
                                          b.type === "mistake_xray"
                                            ? { ...b, title: e.target.value }
                                            : b
                                        )
                                      }
                                      placeholder="عنوان كاشف الفخ"
                                      className="h-8 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold"
                                    />
                                    <input
                                      type="text"
                                      value={blk.trapLabel ?? ""}
                                      onChange={(e) =>
                                        updateBlock(blk.id, (b) =>
                                          b.type === "mistake_xray"
                                            ? { ...b, trapLabel: e.target.value }
                                            : b
                                        )
                                      }
                                      placeholder="نوع الفخ"
                                      className="h-8 w-28 rounded-lg border border-slate-200 bg-white px-2 text-xs font-bold"
                                    />
                                  </div>
                                  <div className="grid gap-2 sm:grid-cols-2">
                                    <div className="space-y-1.5 rounded-lg border border-red-200 bg-red-50/40 p-2">
                                      <textarea
                                        rows={2}
                                        value={blk.wrongWay}
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) =>
                                            b.type === "mistake_xray"
                                              ? { ...b, wrongWay: e.target.value }
                                              : b
                                          )
                                        }
                                        placeholder="❌ الطريقة الغالطة..."
                                        className="w-full rounded border border-red-200 bg-white p-1.5 text-xs"
                                      />
                                      <textarea
                                        rows={2}
                                        value={blk.whyWrong}
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) =>
                                            b.type === "mistake_xray"
                                              ? { ...b, whyWrong: e.target.value }
                                              : b
                                          )
                                        }
                                        placeholder="علاش غالطة؟"
                                        className="w-full rounded border border-red-200 bg-white p-1.5 text-xs"
                                      />
                                    </div>
                                    <div className="space-y-1.5 rounded-lg border border-emerald-200 bg-emerald-50/40 p-2">
                                      <textarea
                                        rows={2}
                                        value={blk.rightWay}
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) =>
                                            b.type === "mistake_xray"
                                              ? { ...b, rightWay: e.target.value }
                                              : b
                                          )
                                        }
                                        placeholder="✅ الطريقة الصحيحة..."
                                        className="w-full rounded border border-emerald-200 bg-white p-1.5 text-xs"
                                      />
                                      <textarea
                                        rows={2}
                                        value={blk.whyRight}
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) =>
                                            b.type === "mistake_xray"
                                              ? { ...b, whyRight: e.target.value }
                                              : b
                                          )
                                        }
                                        placeholder="علاش صحيحة؟"
                                        className="w-full rounded border border-emerald-200 bg-white p-1.5 text-xs"
                                      />
                                    </div>
                                  </div>
                                </div>
                              )}

                              {blk.type === "cheat_matrix" && (
                                <div className="space-y-2">
                                  <input
                                    type="text"
                                    value={blk.title}
                                    onChange={(e) =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "cheat_matrix"
                                          ? { ...b, title: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="عنوان مصفوفة القرار السريع"
                                    className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold"
                                  />
                                  {blk.rows.map((r, rIdx) => (
                                    <div
                                      key={rIdx}
                                      className="space-y-1 rounded-lg border border-slate-200 bg-white p-2"
                                    >
                                      <div className="flex gap-1.5">
                                        <input
                                          type="text"
                                          value={r.condition}
                                          onChange={(e) =>
                                            updateBlock(blk.id, (b) => {
                                              if (b.type !== "cheat_matrix") return b;
                                              const rows = [...b.rows];
                                              rows[rIdx] = {
                                                ...rows[rIdx],
                                                condition: e.target.value,
                                              };
                                              return { ...b, rows };
                                            })
                                          }
                                          placeholder="إلى لقيتي فـ التمرين..."
                                          className="h-7 flex-1 rounded border border-slate-200 px-2 text-xs font-bold"
                                        />
                                        <input
                                          type="text"
                                          dir="ltr"
                                          value={r.codeOrRule}
                                          onChange={(e) =>
                                            updateBlock(blk.id, (b) => {
                                              if (b.type !== "cheat_matrix") return b;
                                              const rows = [...b.rows];
                                              rows[rIdx] = {
                                                ...rows[rIdx],
                                                codeOrRule: e.target.value,
                                              };
                                              return { ...b, rows };
                                            })
                                          }
                                          placeholder="34551 / القاعدة"
                                          className="h-7 w-28 rounded border border-slate-200 px-2 font-mono-num text-[11px] font-bold"
                                        />
                                        <button
                                          type="button"
                                          onClick={() =>
                                            updateBlock(blk.id, (b) =>
                                              b.type === "cheat_matrix" && b.rows.length > 1
                                                ? {
                                                    ...b,
                                                    rows: b.rows.filter(
                                                      (_, i2) => i2 !== rIdx
                                                    ),
                                                  }
                                                : b
                                            )
                                          }
                                          className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 text-red-500 hover:bg-red-50"
                                        >
                                          <Trash2 size={12} />
                                        </button>
                                      </div>
                                      <input
                                        type="text"
                                        value={r.action}
                                        onChange={(e) =>
                                          updateBlock(blk.id, (b) => {
                                            if (b.type !== "cheat_matrix") return b;
                                            const rows = [...b.rows];
                                            rows[rIdx] = {
                                              ...rows[rIdx],
                                              action: e.target.value,
                                            };
                                            return { ...b, rows };
                                          })
                                        }
                                        placeholder="دير هاد الخطوة مباشرة..."
                                        className="h-7 w-full rounded border border-slate-200 px-2 text-xs"
                                      />
                                    </div>
                                  ))}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateBlock(blk.id, (b) =>
                                        b.type === "cheat_matrix"
                                          ? {
                                              ...b,
                                              rows: [
                                                ...b.rows,
                                                {
                                                  condition: "حالة جديدة",
                                                  action: "الإجراء المناسب",
                                                  codeOrRule: "القاعدة",
                                                },
                                              ],
                                            }
                                          : b
                                      )
                                    }
                                    className="rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                                  >
                                    + قاعدة قرار
                                  </button>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>

                        {/* Add Block Buttons */}
                        <div className="space-y-3 rounded-xl border border-dashed border-blue-300 bg-blue-50/40 p-3">
                          <div>
                            <p className="mb-1.5 text-xs font-black text-slate-900">
                              إضافة بلوكات 2080 البصرية المتقدمة:
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {BLOCKS_2080_ADVANCED.map((bType) => (
                                <button
                                  key={bType}
                                  type="button"
                                  onClick={() => addBlock(bType)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-900 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-blue-700 hover:border-blue-700 whitespace-nowrap"
                                >
                                  <Plus size={12} />
                                  {BLOCK_TYPE_LABELS[bType]}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="border-t border-blue-200/70 pt-2.5">
                            <p className="mb-1.5 text-xs font-black text-slate-800">
                              البلوكات الأساسية للشرح والتمارين:
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {BLOCKS_CORE_ESSENTIALS.map((bType) => (
                                <button
                                  key={bType}
                                  type="button"
                                  onClick={() => addBlock(bType)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-xs font-bold text-blue-700 transition-colors hover:bg-blue-600 hover:text-white whitespace-nowrap"
                                >
                                  <Plus size={12} />
                                  {BLOCK_TYPE_LABELS[bType]}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </section>
              </div>

              {/* Left Column: Live A4 WYSIWYG Preview & Export Actions */}
              <div className="lg:sticky lg:top-20 lg:col-span-7">
                <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-sm font-black text-slate-900">
                        معاينة الطباعة الحقيقية (مقاس A4 مضبوط)
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {builtResult
                          ? `${builtResult.pageCount} ${
                              builtResult.pageCount === 1 ? "صفحة A4" : "صفحات A4"
                            } — ما كاين حتى خروج عن الإطار`
                          : "جاري تحضير المعاينة..."}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handlePrintNow()}
                        disabled={printingPdf || downloadingPdf}
                        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-60 whitespace-nowrap"
                      >
                        <Printer size={15} className="text-blue-600" />
                        {printingPdf ? "جاري التجهيز..." : "طباعة فورية (A4)"}
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleDownloadPdf()}
                        disabled={downloadingPdf || printingPdf}
                        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-xs font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60 whitespace-nowrap"
                      >
                        <Download size={15} />
                        {downloadingPdf ? "جاري إنشاء PDF..." : "تحميل PDF للطباعة"}
                      </button>
                    </div>
                  </div>

                  {exportFeedback && (
                    <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-900">
                      {exportFeedback}
                    </div>
                  )}

                  {builtResult && builtResult.overflowedBlockIds.length > 0 && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs font-bold text-amber-950">
                      <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-700" />
                      <span>
                        كاين بلوك طويل بزاف على صفحة A4 وحدة. قسمو على جوج بلوكات أو اختار حجم خط «قياسي مكثف» باش يبان كامل.
                      </span>
                    </div>
                  )}

                  <div
                    ref={previewContainerRef}
                    className="mt-4 flex flex-col items-center gap-5 rounded-xl border border-slate-200 bg-slate-100/90 p-3 sm:p-4"
                  >
                    {buildingPreview && !builtResult ? (
                      <div className="flex h-96 items-center justify-center text-xs font-bold text-slate-500">
                        <RefreshCw size={18} className="ml-2 animate-spin text-blue-600" />
                        جاري ترتيب الصفحات...
                      </div>
                    ) : (
                      builtResult?.previewPagesHtml.map((pageHtml, idx) => {
                        const scaledW = Math.round(A4_PAGE_WIDTH_PX * previewScale);
                        const scaledH = Math.round(A4_PAGE_HEIGHT_PX * previewScale);
                        return (
                          <div key={idx} className="flex flex-col items-center gap-1.5">
                            <span className="text-[11px] font-bold text-slate-500 tabular-nums">
                              صفحة {idx + 1} من {builtResult.pageCount} (A4)
                            </span>
                            <div
                              dir="ltr"
                              style={{ width: `${scaledW}px`, height: `${scaledH}px` }}
                              className="relative overflow-hidden rounded-lg bg-white shadow-md ring-1 ring-slate-300/70"
                            >
                              <iframe
                                title={`معاينة صفحة ${idx + 1}`}
                                srcDoc={wrapSinglePagePreviewDoc(pageHtml)}
                                style={{
                                  position: "absolute",
                                  top: 0,
                                  left: 0,
                                  width: `${A4_PAGE_WIDTH_PX}px`,
                                  height: `${A4_PAGE_HEIGHT_PX}px`,
                                  transform: `scale(${previewScale})`,
                                  transformOrigin: "top left",
                                  border: 0,
                                  pointerEvents: "none",
                                  display: "block",
                                }}
                              />
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </section>
              </div>
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
