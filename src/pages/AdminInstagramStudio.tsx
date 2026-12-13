import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import {
  AlertTriangle,
  BookOpen,
  Calculator,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  CopyPlus,
  Download,
  Eye,
  EyeOff,
  FileText,
  Instagram,
  Layers,
  Lock,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Table2,
  Trash2,
  Users,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { MODULES_CATALOG } from "../data/curriculum";
import { type StudentProfileRecord } from "../lib/accessControl";
import {
  DEFAULT_ACCOUNTING_DATA,
  INSTAGRAM_CAROUSEL_PRESETS,
  INSTAGRAM_FORMATS,
  INSTAGRAM_PRESETS,
  INSTAGRAM_THEMES,
  parseInstagramCarouselJson,
  renderInstagramPostToCanvas,
  type InstagramAccountingData,
  type InstagramAccountingRow,
  type InstagramDesignState,
  type InstagramFormatId,
  type InstagramLayoutId,
  type InstagramThemeId,
} from "../lib/instagramCanvas";
import {
  fetchCurrentUserProfile,
  isSupabaseConfigured,
  supabase,
} from "../lib/supabase";

const DEFAULT_CAROUSEL_SLIDES: InstagramDesignState[] =
  INSTAGRAM_CAROUSEL_PRESETS[0].slides.map((s) => ({
    format: "post_portrait",
    showSafeZone: true,
    ...s,
  }));

const GENERAL_LAYOUT_OPTIONS: { id: InstagramLayoutId; label: string }[] = [
  { id: "mini_lesson", label: "درس + مثال" },
  { id: "roadmap", label: "خطوات الشرح" },
  { id: "versus_trap", label: "فخ ومقارنة" },
  { id: "tip_card", label: "قواعد مركزة" },
  { id: "reels_hook", label: "غلاف خطاف" },
];

const ACCOUNTING_LAYOUT_OPTIONS: { id: InstagramLayoutId; label: string }[] = [
  { id: "acct_journal", label: "قيد اليومية" },
  { id: "acct_t_account", label: "حساب T" },
  { id: "acct_bilan", label: "جدول Bilan" },
  { id: "acct_table", label: "جدول محاسبي" },
];

const ACCOUNTING_MODULES = MODULES_CATALOG.filter(
  (m) => m.category === "accounting"
);

const ACCOUNTING_MODULE_CONTEXT: Record<string, string> = {
  M104: `سياق M104 (المحاسبة العامة 1 — CGNC المغربي):
- التزم بالمخطط المحاسبي المغربي CGNC: الصنف 1 (Financement Permanent)، 2 (Actif Immobilisé)، 3 (Actif Circulant)، 4 (Passif Circulant)، 5 (Trésorerie)، 6 (Charges)، 7 (Produits).
- استعمل الأرقام الرسمية للحسابات (مثل 6111، 7111، 34552، 4455، 3421، 4411، 5141، 5161، 1111، 1481).
- في الفواتير: طبّق الترتيب المغربي الصحيح (Montant Brut → Rabais/Remise/Ristourne → Net Commercial → Escompte → Net Financier → TVA 20%/14%/10%/7% → Port/Emballages → Net à Payer TTC).
- تأكد حسابياً 100% أن Total Débit = Total Crédit في كل قيد، وأن Total Actif = Total Passif في أي Bilan.`,
  M107: `سياق M107 (المحاسبة العامة 2 — أشغال نهاية السنة CGNC):
- التزم بمعايير تسوية نهاية السنة في المغرب: الاهتلاك الخطي والمتناقص (Amortissement linéaire / dégressif)، قاعدة Prorata Temporis بالشهور (m/12)، المؤونات (Provisions pour dépréciation / risques et charges)، والتنازل عن الأصول (Cession d'immobilisations: VNA + Sortie 6513/283x + Prix de cession 7513).
- في قيود 31/12 استعمل الحسابات الدقيقة: 6193 (DEA)، 283x (Amortissements)، 6196/3942 (Provisions clients)، 7196 (Reprises)، 3491/4491 (Régularisation des charges et produits).
- اجعل الأرقام في جدول الاهتلاك أو التسوية متناسقة 100% مع القيد اليومي.`,
  M109: `سياق M109 (الإحصاء الوصفي — Statistique Descriptive):
- استعمل جداول إحصائية واضحة بـ "acct_table": الفئات أو القيم (xi / [a ; b[)، التكرارات (ni)، الترددات (fi)، التكرار المتجمع الصاعد (Ni cumulé)، مركز الفئة (ci)، أو حساب المتوسط الحسابي (Moyenne x̄)، الوسيط (Médiane)، المنوال (Mode)، التباين والانحراف المعياري (Variance / Écart-type).
- تحقق حسابياً من كل المجاميع (Σni = N، Σfi = 1 أو 100%).`,
  M110: `سياق M110 (برمجيات التدبير والمحاسبة — Sage / Gestion Commerciale):
- ركز على التطبيق العملي داخل برمجيات التدبير والمحاسبة: إنشاء الملف، ضبط Journaux (AC, VT, BQ, CA)، حسابات Plan Comptable، رموز TVA، وإدخال الفواتير والقيود الآلية (Devis → Bon de livraison → Facture → Règlement).`,
};

type StudioTrackTab = "accounting" | "general" | "lesson_summary";
type IgPromptMode = "carousel_mini_lesson" | "single_mini_lesson";
type AcctTableFocus = "auto" | "journal_t" | "bilan" | "table_calc";
type LessonJsonPurpose = "summary" | "travail_a_faire";
type LessonSummaryOutputMode = "direct_image" | "image_prompt_only";

const DEFAULT_LESSON_SUMMARY_CTA =
  "بغيتي تفهم كاع الدروس والتمارين بالدارجة؟ اشترك دابا فـ منصة Gestion Bdarija · @gestionbdarija";

const DEFAULT_TRAVAIL_A_FAIRE_CTA =
  "التصحيح ديال التمرين غادي نقاشوه فالمجموعة ديالك فالواتساب مع صحابك";

const ACCT_FOCUS_LABELS: Record<AcctTableFocus, string> = {
  auto: "اختيار ذكي للجدول المناسب للدرس",
  journal_t: "قيد اليومية (Livre-Journal) + حساب T",
  bilan: "جدول الميزانية (Bilan Actif / Passif)",
  table_calc: "جدول حسابي (فاتورة / اهتلاك / مؤونات / إحصاء)",
};

function isAccountingLayout(layout: InstagramLayoutId): boolean {
  return (
    layout === "acct_journal" ||
    layout === "acct_t_account" ||
    layout === "acct_bilan" ||
    layout === "acct_table"
  );
}

function buildInstagramMiniLessonPrompt(options: {
  track: StudioTrackTab;
  mode: IgPromptMode;
  moduleCode: string;
  acctFocus: AcctTableFocus;
  topic: string;
  sourceNotes: string;
  format: InstagramFormatId;
  theme: InstagramThemeId;
}): string {
  const matchedMod = MODULES_CATALOG.find(
    (m) => m.code.toUpperCase() === options.moduleCode.toUpperCase()
  );
  const modLabel = matchedMod
    ? `${matchedMod.code} — ${matchedMod.name} (${matchedMod.name_ar})`
    : options.moduleCode;
  const cleanTopic = options.topic.trim() || "[اكتب موضوع الدرس أو العملية هنا]";
  const cleanNotes = options.sourceNotes.trim();
  const safeFormat =
    options.format === "reels_cover" ? "post_portrait" : options.format;

  if (options.track === "accounting") {
    const contextRules =
      ACCOUNTING_MODULE_CONTEXT[options.moduleCode.toUpperCase()] ??
      ACCOUNTING_MODULE_CONTEXT.M104;

    const preferredLayoutHint =
      options.acctFocus === "journal_t"
        ? `استعمل في سلايدات الجداول تخطيط "acct_journal" (قيد اليومية) و "acct_t_account" (حساب T).`
        : options.acctFocus === "bilan"
        ? `استعمل في سلايد الجدول تخطيط "acct_bilan" (جدول الميزانية Actif / Passif) متوازن 100%.`
        : options.acctFocus === "table_calc"
        ? `استعمل تخطيط "acct_table" لعرض الجدول المحاسبي/الإحصائي المحلول بالكامل، وإذا كان للدرس قيد محاسبي أضف سلايد "acct_journal".`
        : `اختر تخطيط الجدول المحاسبي الأنسب للدرس ("acct_journal" للقيود، "acct_t_account" لحركة الحساب، "acct_bilan" للميزانية، "acct_table" للفاتورة/الاهتلاك/المؤونات/الإحصاء).`;

    if (options.mode === "single_mini_lesson") {
      return `أنت أستاذ مغربي متخصص في المحاسبة والمالية (OFPPT / FSJES) لمنصة "Gestion Bdarija".
الهدف: تصايب بوست إنستغرام واحد فيه **جدول محاسبي حقيقي ومحلول بالأرقام** مع شرح ذكي بالدارجة لتصوير الحالة وفهم المنطق (ماشي كلام نظري فارغ).

بيانات المادة:
- الموديل: ${modLabel}
- موضوع البوست: ${cleanTopic}
${cleanNotes ? `- معطيات التمرين / الفقرة:\n"""\n${cleanNotes}\n"""` : ""}

قواعد سياق المادة:
${contextRules}
- ${preferredLayoutHint}

بنية الـ JSON المطلوبة (أجب بـ Strict JSON فقط بدون \`\`\`json):
{
  "format": "${safeFormat}",
  "theme": "${options.theme}",
  "layout": "acct_journal | acct_t_account | acct_bilan | acct_table",
  "badgeText": "${options.moduleCode} · تطبيق محاسبي",
  "headline": "عنوان قصير يوضح العملية أو المشكل المحاسبي",
  "highlightBox": "",
  "point1": "",
  "point2": "",
  "point3": "",
  "point4": "",
  "ctaText": "سجّل الجدول عندك للمراجعة · الرابط فالبايو",
  "handleText": "@gestionbdarija",
  "accountingData": {
    "dateOrCode": "التاريخ أو كود الحساب أو عنوان الجدول (بالفرنسية)",
    "leftTitle": "Débit (+) أو ACTIF (الاستعمالات)",
    "rightTitle": "Crédit (-) أو PASSIF (المصادر)",
    "headers": ["Col1", "Col2", "Col3", "Col4"],
    "rows": [
      { "side": "D", "col1": "6111", "col2": "Achats de marchandises", "col3": "10 000,00", "col4": "" },
      { "side": "C", "col1": "5141", "col2": "Banques", "col3": "", "col4": "10 000,00" }
    ],
    "summaryLine": "Libellé أو Solde أو Équilibre (مع التحقق الحسابي الصحيح)",
    "darijaNote": "شرح أستاذ مختصر ومفيد بالدارجة كيبين علاش حطينا كل رقم فـ هاد البلاصة (2 جمل واضحة)."
  }
}

ملاحظة تقنية مهمة لحقول rows حسب التخطيط المختار:
- في "acct_journal": "side" يكون "D" أو "C"، "col1"=رقم الحساب، "col2"=اسم الحساب بالفرنسية، "col3"=مبلغ Débit (أو "")، "col4"=مبلغ Crédit (أو "").
- في "acct_t_account": "side" يكون "L" (لـ Débit) أو "R" (لـ Crédit)، "col1"=البيان، "col2"=المبلغ، "col3"="".
- في "acct_bilan": "side" يكون "L" (لـ ACTIF) أو "R" (لـ PASSIF)، "col1"=الصنف (مثل Cl.2)، "col2"=اسم العنصر، "col3"=المبلغ.
- في "acct_table": "headers" فيها 2 إلى 4 أعمدة، وكل صف يملأ "col1", "col2", "col3", "col4" مع "highlight": true لسطر المجموع/النتيجة.`;
    }

    return `أنت أستاذ مغربي متخصص في المحاسبة والمالية (OFPPT / FSJES) لمنصة "Gestion Bdarija".
الهدف: تصايب **كاروسيل إنستغرام تعليمي من 5 سلايدات** فيه شرح بالدارجة + **جداول محاسبية حقيقية محلولة بالأرقام المغربية (CGNC)** حتى يتعلم الطالب من البوست نيشان ويدير Save.

بيانات المادة:
- الموديل: ${modLabel}
- موضوع الدرس: ${cleanTopic}
${cleanNotes ? `- معطيات التمرين / البوليكوب:\n"""\n${cleanNotes}\n"""` : ""}

قواعد سياق المادة (${options.moduleCode}):
${contextRules}
- ${preferredLayoutHint}

تسلسل الـ 5 سلايدات:
1. **السلايد 1 (layout: "reels_hook"):** سؤال خطاف أو معطيات تمرين واقعي كيحصلو فيه الطلبة (بلا ما يبان إشهار).
2. **السلايد 2 (layout: "mini_lesson"):** المنطق المحاسبي قبل الأرقام ("علاش هاد الحساب كيمشي لـ Débit وهادا لـ Crédit؟") + القاعدة بالفرنسية.
3. **السلايد 3 (تخطيط جدول محاسبي: "acct_journal" أو "acct_bilan" أو "acct_table"):** التطبيق الكامل في جدول محاسبي رسمي بأرقام حقيقية متوازنة + ملاحظة الأستاذ في "darijaNote".
4. **السلايد 4 (تخطيط مكمل: "acct_t_account" أو "acct_journal" أو "versus_trap"):** إما تتبع الحساب في Compte en T / القيد المكمل في الجدول، أو كشف الفخ القاتل فالامتحان.
5. **السلايد 5 (layout: "tip_card"):** 3 قواعد ذهبية للحفظ قبل الامتحان + دعوة ناعمة للمنصة في آخر نقطة.

أجب بـ Strict JSON فقط بدون أي نص إضافي وبدون \`\`\`json:
{
  "format": "${safeFormat}",
  "theme": "${options.theme}",
  "handleText": "@gestionbdarija",
  "slides": [
    {
      "layout": "reels_hook",
      "badgeText": "${options.moduleCode} · درس مصغر (1/5)",
      "headline": "...",
      "highlightBox": "معطيات العملية أو التمرين بالأرقام...",
      "point1": "...",
      "point2": "...",
      "point3": "",
      "point4": "",
      "ctaText": "اسحب لليسار للحل والشرح ◀"
    },
    {
      "layout": "mini_lesson",
      "badgeText": "${options.moduleCode} · المنطق (2/5)",
      "headline": "...",
      "highlightBox": "...",
      "point1": "التحليل بالدارجة: Emploi / Ressource أو المنطق الاقتصادي...",
      "point2": "...",
      "point3": "القاعدة والحسابات الرسمية بالفرنسية...",
      "point4": "الحسابات بالأرقام (HT / TVA / TTC)...",
      "ctaText": "شوف الجدول المحلول ◀"
    },
    {
      "layout": "acct_journal",
      "badgeText": "${options.moduleCode} · الجدول التطبيقي (3/5)",
      "headline": "...",
      "highlightBox": "",
      "point1": "",
      "point2": "",
      "point3": "",
      "point4": "",
      "ctaText": "اسحب للمرحلة الموالية ◀",
      "accountingData": {
        "dateOrCode": "15/03/2026",
        "leftTitle": "Débit",
        "rightTitle": "Crédit",
        "headers": ["N° Cpte", "Comptes", "Débit", "Crédit"],
        "rows": [
          { "side": "D", "col1": "6111", "col2": "Achats de marchandises", "col3": "10 000,00", "col4": "" },
          { "side": "C", "col1": "5141", "col2": "Banques", "col3": "", "col4": "10 000,00" }
        ],
        "summaryLine": "Libellé أو شرط التوازن",
        "darijaNote": "شرح الأستاذ بالدارجة أسفل الجدول..."
      }
    },
    {
      "layout": "acct_t_account",
      "badgeText": "${options.moduleCode} · التتبع / الفخ (4/5)",
      "headline": "...",
      "highlightBox": "",
      "point1": "",
      "point2": "",
      "point3": "",
      "point4": "",
      "ctaText": "شوف الخلاصة للحفظ ◀",
      "accountingData": {
        "dateOrCode": "5141 · Banques",
        "leftTitle": "Débit (+)",
        "rightTitle": "Crédit (-)",
        "headers": ["Libellé", "Montant"],
        "rows": [
          { "side": "L", "col1": "Solde initial", "col2": "50 000 DH", "col3": "" },
          { "side": "R", "col1": "Opération", "col2": "10 000 DH", "col3": "" }
        ],
        "summaryLine": "Solde Débiteur = 40 000 DH",
        "darijaNote": "ملاحظة الأستاذ بالدارجة..."
      }
    },
    {
      "layout": "tip_card",
      "badgeText": "${options.moduleCode} · الخلاصة (5/5)",
      "headline": "...",
      "highlightBox": "...",
      "point1": "...",
      "point2": "...",
      "point3": "بغيتي تمارين ${options.moduleCode} كاملة بالدارجة؟ الرابط فالبايو.",
      "point4": "",
      "ctaText": "سجّل البوست للمراجعة قبل الفرض"
    }
  ]
}`;
  }

  // General modules (Management, Law, Marketing, Languages)
  if (options.mode === "single_mini_lesson") {
    return `أنت أستاذ مغربي شاطر في التسيير والقانون والتسويق واللغات (OFPPT / FSJES) كتكتب لمنصة "Gestion Bdarija".
الهدف: تصايب بوست إنستغرام واحد عبارة عن **درس مصغر غني ومفيد** كيخلّي الطالب يتعلم معلومة عملية أو يحل مشكل ديال الامتحان في 30 ثانية (ماشي إعلان!).

بيانات الدرس:
- الموديل: ${modLabel}
- الموضوع: ${cleanTopic}
${cleanNotes ? `- نص مرجعي من الكور/التمرين للاعتماد عليه:\n"""\n${cleanNotes}\n"""` : ""}

قواعد الأسلوب:
- اشرح بدارجة مغربية طبيعية دافئة بحال أستاذ كيهضر مع طالب، وخلي المصطلحات والقواعد الرسمية بالفرنسية (أو الإنجليزية لـ EN-PRO) كما كتجي فالامتحان.
- عطِي مثال حقيقي ملموس أو قارن بين الخطأ الشائع والجواب الصحيح.
- جاوب بـ Strict JSON فقط بدون أي كلام قبل أو بعد الكود وبدون \`\`\`json:
{
  "format": "${options.format}",
  "theme": "${options.theme}",
  "layout": "mini_lesson | versus_trap | roadmap | tip_card",
  "badgeText": "${options.moduleCode} · درس مصغر",
  "headline": "سؤال خطاف أو عنوان كيشد الانتباه علاش هاد النقطة مهمة",
  "highlightBox": "القاعدة الذهبية أو المعطى الأساسي",
  "point1": "الشرح المبسط والمنطق: علاش القاعدة كتخدم هكا؟",
  "point2": "تفصيل مهم أو تنبيه كيزيل الغموض",
  "point3": "مثال تطبيقي واقعي من المقاولة المغربية",
  "point4": "النتيجة أو النصيحة السريعة للامتحان",
  "ctaText": "سجّل البوست عندك للمراجعة · الرابط فالبايو",
  "handleText": "@gestionbdarija"
}`;
  }

  return `أنت أستاذ مغربي محبوب في شعبة التسيير والقانون والتسويق (OFPPT / FSJES) كتكتب لمنصة "Gestion Bdarija".
الهدف: تصايب **كاروسيل إنستغرام من 5 سلايدات عبارة عن درس مصغر متكامل** (كل سلايد كيعطي قيمة حقيقية حتى يحس الطالب أنه فهم درس كامل من إنستغرام، ويدير Save و Share!).

بيانات الدرس:
- الموديل: ${modLabel}
- الموضوع: ${cleanTopic}
${cleanNotes ? `- نص مرجعي من البوليكوب / التمرين للاعتماد عليه:\n"""\n${cleanNotes}\n"""` : ""}

هندسة الـ 5 سلايدات:
1. **السلايد 1 (layout: "reels_hook") — الغلاف الخطاف:** سؤال مستفز أو فخ كيطيحو فيه الطلبة فالإمتحان.
2. **السلايد 2 (layout: "mini_lesson") — المنطق والفكرة بالدارجة:** اشرح "علاش" بتشبيه مغربي بسيط في "point1" و "point2"، وحط القاعدة الرسمية في "point3" و "point4".
3. **السلايد 3 (layout: "roadmap") — مثال تطبيقي خطوة بخطوة:** حالة واقعية من الامتحان محلولة خطوة بخطوة في "point1" حتى "point4".
4. **السلايد 4 (layout: "versus_trap") — الخطأ القاتل ❌ مقابل الصواب ✅.**
5. **السلايد 5 (layout: "tip_card") — الزبدة + دعوة ناعمة للمنصة.**

أجب بـ Strict JSON فقط بدون أي كلام خارج الكود وبدون \`\`\`json:
{
  "format": "${safeFormat}",
  "theme": "${options.theme}",
  "handleText": "@gestionbdarija",
  "slides": [
    {
      "layout": "reels_hook",
      "badgeText": "${options.moduleCode} · درس مصغر (1/5)",
      "headline": "...",
      "highlightBox": "...",
      "point1": "...",
      "point2": "...",
      "point3": "",
      "point4": "",
      "ctaText": "اسحب لليسار باش تشوف الشرح والمثال ◀"
    },
    {
      "layout": "mini_lesson",
      "badgeText": "${options.moduleCode} · المنطق (2/5)",
      "headline": "...",
      "highlightBox": "...",
      "point1": "...",
      "point2": "...",
      "point3": "...",
      "point4": "...",
      "ctaText": "اسحب للمثال التطبيقي ◀"
    },
    {
      "layout": "roadmap",
      "badgeText": "${options.moduleCode} · تطبيق عملي (3/5)",
      "headline": "...",
      "highlightBox": "...",
      "point1": "...",
      "point2": "...",
      "point3": "...",
      "point4": "...",
      "ctaText": "شوف الفخ اللي كيضيّع النقط ◀"
    },
    {
      "layout": "versus_trap",
      "badgeText": "${options.moduleCode} · فخ الامتحان (4/5)",
      "headline": "...",
      "highlightBox": "...",
      "point1": "...",
      "point2": "...",
      "point3": "...",
      "point4": "",
      "ctaText": "سلايد أخير: الخلاصة للحفظ ◀"
    },
    {
      "layout": "tip_card",
      "badgeText": "${options.moduleCode} · الخلاصة (5/5)",
      "headline": "...",
      "highlightBox": "...",
      "point1": "...",
      "point2": "...",
      "point3": "...",
      "point4": "",
      "ctaText": "سجّل البوست للمراجعة · الرابط فالبايو"
    }
  ]
}`;
}

function buildLessonJsonToSummaryPrompt(options: {
  lessonJson: string;
  purpose: LessonJsonPurpose;
  outputMode: LessonSummaryOutputMode;
  promoCta: string;
}): string {
  const trimmedLesson = options.lessonJson.trim();
  const defaultCta =
    options.purpose === "travail_a_faire"
      ? DEFAULT_TRAVAIL_A_FAIRE_CTA
      : DEFAULT_LESSON_SUMMARY_CTA;
  const cleanCta = options.promoCta.trim() || defaultCta;

  if (options.purpose === "travail_a_faire") {
    const taskDirective =
      options.outputMode === "direct_image"
        ? `TASK:
Read and analyze the Lesson JSON provided at the bottom, extract or synthesize ONE practical "Travail à faire" exercise strictly matching this lesson (WITHOUT ANY SOLUTIONS), and DIRECTLY GENERATE ONE single horizontal exercise sheet image using your image generation capability.
IMPORTANT: Do NOT reply with code, JSON, or a long text explanation — output the generated exercise image directly.`
        : `TASK:
Read and analyze the Lesson JSON provided at the bottom, extract or synthesize ONE practical "Travail à faire" exercise strictly matching this lesson (WITHOUT ANY SOLUTIONS), and output ONLY ONE clean, ready-to-paste image generation prompt (no extra commentary before or after) that instructs an AI image generator to draw the exact image described below with the exercise text baked in.`;

    return `You are an expert Moroccan educational visual designer, exam writer, and comic-sketchnote illustrator for the platform "Gestion Bdarija".

${taskDirective}

STEP 1 — HOW TO EXTRACT "TRAVAIL À FAIRE" FROM THE LESSON JSON (FLEXIBLE FOR ANY CONTENT):
1. Detect the module code ("module"), lesson title ("title"), and Darija subtitle ("subtitle_darija").
2. Scan all "nodes" ("messages", "example", "table", "calculationMatrix", "quiz", "input_quiz", "roleplay", "steps", "formula") to understand the exact concepts, rules, calculations, or skills taught in this lesson.
3. Build ONE cohesive, realistic **"Travail à faire"** practical exercise directly based on this lesson's content:
   - If the lesson contains practical examples/operations/quiz scenarios, adapt and unify them into a clean exam-style "Travail à faire" exercise (changing/cleaning phrasing if needed so it reads like a fresh challenge).
   - If the lesson is conceptual, create a realistic mini-case scenario + 3 to 5 clear numbered "Travail à faire" tasks/questions that test those exact concepts.
   - For accounting/calculation modules, include crisp amounts in DH, dates, or rates; for management/law/marketing/languages, include a brief realistic company/workplace case and clear numbered questions.
4. **STRICT NO-SOLUTIONS CONSTRAINT:**
   - Include **ONLY the exercise statement and the numbered "Travail à faire" tasks/operations**.
   - **DO NOT include ANY solutions, answers, corrections, Débit/Crédit entries, or final calculations** anywhere on the image.
5. Keep the exercise text in crisp academic French (or English if EN-PRO) as students see in exams, keeping each task concise (max 10–16 words per item) so every word stays sharp and legible on a phone screen.

STEP 2 — MANDATORY IMAGE SPECIFICATIONS (EXACT SAME BRAND IDENTITY):
- ASPECT RATIO & ORIENTATION: Horizontal landscape widescreen (16:9 aspect ratio).
- BACKGROUND: Pure, clean, solid bright WHITE background (#FFFFFF) — crisp whiteboard / clean comic-sheet look (NO dark background, NO noisy textures).
- VISUAL STYLE: Cartoon / hand-drawn educational sketchnote illustration style — expressive clean-line cartoon doodles (e.g., friendly Moroccan student with pen/notebook, thinking speech bubble, mini checklist/calculator/briefcase doodles around the exercise panels) making the exercise engaging and inviting rather than dry.
- STRICT COLOR PALETTE (WHITE + BLACK + ROYAL BLUE ONLY):
  1. Logo (Top Corner Header): Rounded square icon with "GB" + brand name "Gestion Bdarija" in **Royal Blue (#2563EB)**, plus a small Royal Blue badge showing "[MODULE] · Travail à faire" (e.g. "M104 · Travail à faire").
  2. Main Exercise Title (Top Center/Right): Large, bold, ultra-legible headline in **Royal Blue (#2563EB)** reading "Travail à faire : [Short Lesson Topic]".
  3. All Case Data, Numbered Operations/Questions & Cartoon Ink Outlines: Crisp solid **BLACK (#000000)** lettering and clean black ink line-art (with only very light pale-blue #EFF6FF subtle shading inside the case statement box if needed).
- COMPOSITION (16:9 HORIZONTAL FLOW):
  - Top Zone: Blue "GB Gestion Bdarija" logo + module "Travail à faire" tag + bold Blue Title.
  - Center Zone (Main Area): A clean scenario/context card + neatly organized numbered "Travail à faire" items (e.g., 01 to 04 or 05) arranged cleanly across the horizontal white canvas alongside fun black-ink cartoon illustrations.
  - Bottom Promotional Strip (Footer Banner): Full-width clean promotional call-to-action bar at the very bottom in Royal Blue (#2563EB) with crisp readable text displaying the EXACT Arabic/Darija message:
    "${cleanCta}"
- QUALITY & LEGIBILITY: Crisp, accurately spelled French/English and Arabic/Darija text, generous white breathing room, zero overlapping text, no gibberish characters, no watermarks.

LESSON JSON INPUT TO EXTRACT "TRAVAIL À FAIRE" FROM:
"""
${trimmedLesson || "[لصّق كود JSON الكامل ديال الدرس هنا]"}
"""`;
  }

  const taskDirective =
    options.outputMode === "direct_image"
      ? `TASK:
Read and analyze the Lesson JSON provided at the bottom, summarize its core educational value internally, and DIRECTLY GENERATE ONE single horizontal educational summary image using your image generation capability.
IMPORTANT: Do NOT reply with code, JSON, or a long text explanation — output the generated summary image directly.`
      : `TASK:
Read and analyze the Lesson JSON provided at the bottom, summarize its core educational value, and output ONLY ONE clean, ready-to-paste image generation prompt (no extra commentary before or after) that instructs an AI image generator to draw the exact image described below with the summarized Arabic/Darija + French content baked in.`;

  return `You are an expert Moroccan educational visual designer and comic-sketchnote illustrator for the platform "Gestion Bdarija".

${taskDirective}

STEP 1 — HOW TO READ THE LESSON JSON (FLEXIBLE FOR ANY MODULE OR CONTENT):
1. Detect the module code ("module"), lesson title ("title"), and Darija subtitle ("subtitle_darija").
2. Scan all "nodes" and extract ONLY the essential educational core from "messages" ("fr", "darija", "formula", "vocab", "comparison", "table", "steps", "example", "important", "trap", "calculationMatrix", "analogy", "roleplay").
3. Ignore interactive quiz mechanics ("choices", "wrong_feedback", "expected_answer", "confidenceCheck", "revealCard").
4. Distill the entire lesson into 3 to 4 super clear, bite-sized visual points (using concise Moroccan Darija for easy understanding + exact French/English academic keywords from the lesson + any key formula or contrast).
5. Invent a clever, friendly cartoon visual metaphor/scenes that match this specific lesson's subject (for example: cartoon balance scale for Bilan, cartoon store/cash register for invoices/TVA, cartoon office desk/characters for Management/Languages, cartoon arrows/steps for methodology).

STEP 2 — MANDATORY IMAGE SPECIFICATIONS (STRICT BRAND IDENTITY):
- ASPECT RATIO & ORIENTATION: Horizontal landscape widescreen (16:9 aspect ratio).
- BACKGROUND: Pure, clean, solid bright WHITE background (#FFFFFF) — crisp whiteboard / clean comic-sheet look (NO dark background, NO noisy textures).
- VISUAL STYLE: Cartoon / hand-drawn educational sketchnote illustration style — expressive clean-line cartoon characters (e.g., friendly Moroccan teacher/student doodles), hand-drawn speech bubbles, lightbulbs, arrows, and clean comic panels that visually explain the lesson at a glance.
- STRICT COLOR PALETTE (WHITE + BLACK + ROYAL BLUE ONLY):
  1. Logo (Top Corner Header): Rounded square icon with "GB" + brand name "Gestion Bdarija" in **Royal Blue (#2563EB)**, plus a small Royal Blue badge showing the module code (e.g. M104).
  2. Main Lesson Title (Top Center/Right): Large, bold, ultra-legible headline in **Royal Blue (#2563EB)** summarizing the lesson clearly.
  3. All Body Text, Summary Points, Formulas, Labels & Cartoon Ink Outlines: Crisp solid **BLACK (#000000)** lettering and clean black ink line-art (with only very light pale-blue #EFF6FF subtle shading inside cartoon callout boxes if needed).
- COMPOSITION (16:9 HORIZONTAL FLOW):
  - Top Zone: Blue "GB Gestion Bdarija" logo + module tag + bold Blue Lesson Title.
  - Center Zone (Main Area): 3 to 4 neatly spaced cartoon-illustrated sketchnote panels/blocks arranged horizontally across the white canvas, each pairing a fun black-ink cartoon drawing with short, crisp, high-contrast black text (max 8–14 words per block so every word is sharp and readable on mobile).
  - Bottom Promotional Strip (Footer Banner): Full-width clean promotional call-to-action bar at the very bottom in Royal Blue (#2563EB) with crisp readable text displaying:
    "${cleanCta}"
- QUALITY & LEGIBILITY: Crisp, accurately spelled Arabic/Darija and French text, generous white breathing room, zero overlapping text, no gibberish characters, no watermarks.

LESSON JSON INPUT TO SUMMARIZE INTO THIS IMAGE:
"""
${trimmedLesson || "[لصّق كود JSON الكامل ديال الدرس هنا]"}
"""`;
}

export default function AdminInstagramStudio() {
  const [session, setSession] = useState<Session | null>(null);
  const [currentProfile, setCurrentProfile] = useState<StudentProfileRecord | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  const [studioTrack, setStudioTrack] = useState<StudioTrackTab>("accounting");
  const [slides, setSlides] = useState<InstagramDesignState[]>(DEFAULT_CAROUSEL_SLIDES);
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);
  const [activePresetId, setActivePresetId] = useState<string>(
    INSTAGRAM_CAROUSEL_PRESETS[0].id
  );
  const [editorMode, setEditorMode] = useState<"visual" | "json">("visual");

  // Smart Mini-Lesson Prompt Generator state
  const [promptMode, setPromptMode] = useState<IgPromptMode>("carousel_mini_lesson");
  const [promptModuleCode, setPromptModuleCode] = useState<string>("M104");
  const [acctFocus, setAcctFocus] = useState<AcctTableFocus>("auto");
  const [promptTopic, setPromptTopic] = useState<string>("");
  const [promptSourceNotes, setPromptSourceNotes] = useState<string>("");
  const [lessonJsonInput, setLessonJsonInput] = useState<string>("");
  const [lessonJsonPurpose, setLessonJsonPurpose] =
    useState<LessonJsonPurpose>("summary");
  const [summaryOutputMode, setSummaryOutputMode] =
    useState<LessonSummaryOutputMode>("direct_image");
  const [summaryPromoCta, setSummaryPromoCta] = useState<string>(
    DEFAULT_LESSON_SUMMARY_CTA
  );
  const [showPromptPreview, setShowPromptPreview] = useState<boolean>(false);

  const serializeSlidesForJson = (items: InstagramDesignState[]) => {
    const serializeSlide = (s: InstagramDesignState, includeMeta: boolean) => ({
      ...(includeMeta
        ? { format: s.format, theme: s.theme }
        : {}),
      layout: s.layout,
      badgeText: s.badgeText,
      headline: s.headline,
      highlightBox: s.highlightBox,
      point1: s.point1,
      point2: s.point2,
      point3: s.point3,
      point4: s.point4,
      ctaText: s.ctaText,
      ...(includeMeta ? { handleText: s.handleText } : {}),
      ...(isAccountingLayout(s.layout) && s.accountingData
        ? { accountingData: s.accountingData }
        : {}),
    });

    if (items.length === 1) {
      return JSON.stringify(serializeSlide(items[0], true), null, 2);
    }

    return JSON.stringify(
      {
        format: items[0].format,
        theme: items[0].theme,
        handleText: items[0].handleText,
        slides: items.map((s) => serializeSlide(s, false)),
      },
      null,
      2
    );
  };

  const [jsonDraft, setJsonDraft] = useState<string>(() =>
    serializeSlidesForJson(DEFAULT_CAROUSEL_SLIDES)
  );
  const [jsonError, setJsonError] = useState("");
  const [jsonApplied, setJsonApplied] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadedOnce, setDownloadedOnce] = useState(false);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const safeSlideIndex = Math.min(activeSlideIndex, Math.max(0, slides.length - 1));
  const design = slides[safeSlideIndex] ?? DEFAULT_CAROUSEL_SLIDES[0];

  const updateCurrentSlide = (
    updater: (prev: InstagramDesignState) => InstagramDesignState
  ) => {
    setSlides((prev) =>
      prev.map((s, idx) => (idx === safeSlideIndex ? updater(s) : s))
    );
  };

  const updateCurrentAccounting = (
    updater: (prev: InstagramAccountingData) => InstagramAccountingData
  ) => {
    updateCurrentSlide((prev) => ({
      ...prev,
      accountingData: updater(prev.accountingData ?? DEFAULT_ACCOUNTING_DATA),
    }));
  };

  const switchLessonJsonPurpose = (nextPurpose: LessonJsonPurpose) => {
    setLessonJsonPurpose(nextPurpose);
    setSummaryPromoCta((prev) => {
      const trimmed = prev.trim();
      if (
        nextPurpose === "travail_a_faire" &&
        (!trimmed || trimmed === DEFAULT_LESSON_SUMMARY_CTA)
      ) {
        return DEFAULT_TRAVAIL_A_FAIRE_CTA;
      }
      if (
        nextPurpose === "summary" &&
        (!trimmed || trimmed === DEFAULT_TRAVAIL_A_FAIRE_CTA)
      ) {
        return DEFAULT_LESSON_SUMMARY_CTA;
      }
      return prev;
    });
  };

  const switchTrackTab = (nextTrack: StudioTrackTab) => {
    setStudioTrack(nextTrack);
    if (nextTrack === "lesson_summary") {
      return;
    }
    if (nextTrack === "accounting") {
      if (!ACCOUNTING_MODULES.some((m) => m.code === promptModuleCode)) {
        setPromptModuleCode("M104");
      }
    } else {
      const nonAcct = MODULES_CATALOG.find((m) => m.category !== "accounting");
      if (ACCOUNTING_MODULES.some((m) => m.code === promptModuleCode) && nonAcct) {
        setPromptModuleCode(nonAcct.code);
      }
    }
  };

  const applyFormatAndThemeToAll = () => {
    setSlides((prev) =>
      prev.map((s) => ({
        ...s,
        format: design.format,
        theme: design.theme,
        handleText: design.handleText,
      }))
    );
  };

  const loadAdminProfile = async () => {
    const meRes = await fetchCurrentUserProfile();
    setCurrentProfile(meRes.profile);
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
      void loadAdminProfile();
    });

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthChecked(true);
      void loadAdminProfile();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (typeof document !== "undefined" && document.fonts) {
      document.fonts.ready.then(() => {
        if (active) setFontsLoaded(true);
      });
    } else {
      setFontsLoaded(true);
    }
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    renderInstagramPostToCanvas(canvas, design, {
      includeSafeZoneOverlay: design.showSafeZone,
      slideIndex: safeSlideIndex,
      totalSlides: slides.length,
    });
  }, [design, safeSlideIndex, slides.length, fontsLoaded]);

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
      void loadAdminProfile();
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  };

  const applyCarouselPreset = (presetId: string) => {
    const found = INSTAGRAM_CAROUSEL_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setActivePresetId(presetId);
    const currentFmt =
      design.format === "reels_cover" ? "post_portrait" : design.format;
    const nextSlides: InstagramDesignState[] = found.slides.map((s) => ({
      format: currentFmt,
      showSafeZone: design.showSafeZone,
      ...s,
    }));
    setSlides(nextSlides);
    setActiveSlideIndex(0);
    setJsonDraft(serializeSlidesForJson(nextSlides));
    setJsonError("");
  };

  const applySinglePreset = (presetId: string) => {
    const found = INSTAGRAM_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setActivePresetId(presetId);
    const nextState: InstagramDesignState = {
      ...design,
      ...found.state,
      format:
        found.state.layout === "reels_hook"
          ? "reels_cover"
          : design.format === "reels_cover"
          ? "post_portrait"
          : design.format,
    };
    const nextSlides = [nextState];
    setSlides(nextSlides);
    setActiveSlideIndex(0);
    setJsonDraft(serializeSlidesForJson(nextSlides));
    setJsonError("");
  };

  const handleReset = () => {
    setActivePresetId(INSTAGRAM_CAROUSEL_PRESETS[0].id);
    setSlides(DEFAULT_CAROUSEL_SLIDES);
    setActiveSlideIndex(0);
    setJsonDraft(serializeSlidesForJson(DEFAULT_CAROUSEL_SLIDES));
    setJsonError("");
  };

  const handleSelectLayout = (layoutId: InstagramLayoutId) => {
    updateCurrentSlide((prev) => {
      if (isAccountingLayout(layoutId) && !prev.accountingData) {
        const presetAcct: InstagramAccountingData =
          layoutId === "acct_bilan"
            ? {
                dateOrCode: "01/01/2026",
                leftTitle: "ACTIF (الاستعمالات)",
                rightTitle: "PASSIF (المصادر)",
                headers: ["Masse", "Montant"],
                rows: [
                  { side: "L", col1: "Cl.2", col2: "Actif Immobilisé", col3: "180 000 DH" },
                  { side: "L", col1: "Cl.3", col2: "Actif Circulant", col3: "70 000 DH" },
                  { side: "L", col1: "Cl.5", col2: "Trésorerie - Actif", col3: "50 000 DH" },
                  { side: "R", col1: "Cl.1", col2: "Financement Permanent", col3: "240 000 DH" },
                  { side: "R", col1: "Cl.4", col2: "Passif Circulant", col3: "60 000 DH" },
                ],
                summaryLine: "TOTAL ACTIF (300 000) = TOTAL PASSIF (300 000)",
                darijaNote: "ديما مجموع الأصول كيساوي مجموع الخصوم.",
              }
            : layoutId === "acct_t_account"
            ? {
                dateOrCode: "5141 · Banques",
                leftTitle: "Débit (+ دخلات)",
                rightTitle: "Crédit (- خرجات)",
                headers: ["Libellé", "Montant"],
                rows: [
                  { side: "L", col1: "Solde initial", col2: "50 000 DH", col3: "" },
                  { side: "R", col1: "Facture n°104", col2: "12 000 DH", col3: "" },
                ],
                summaryLine: "Solde Débiteur = 38 000 DH",
                darijaNote: "حساب البنكة كيزيد فـ Débit وكينقص فـ Crédit.",
              }
            : layoutId === "acct_table"
            ? {
                dateOrCode: "Tableau Synthèse",
                leftTitle: "",
                rightTitle: "",
                headers: ["Élément", "Base", "Taux", "Montant"],
                rows: [
                  { col1: "Montant Brut HT", col2: "10 000", col3: "-", col4: "10 000 DH" },
                  { col1: "Remise 10%", col2: "10 000", col3: "10%", col4: "- 1 000 DH" },
                  { col1: "Net Commercial", col2: "-", col3: "-", col4: "9 000 DH", highlight: true },
                ],
                summaryLine: "Net Commercial = Brut - Remise",
                darijaNote: "الـ TVA كتتحسب على الصافي التجاري ماشي على الخام.",
              }
            : DEFAULT_ACCOUNTING_DATA;

        return {
          ...prev,
          layout: layoutId,
          highlightBox: "",
          accountingData: presetAcct,
        };
      }
      return {
        ...prev,
        layout: layoutId,
      };
    });
  };

  const addAccountingRow = () => {
    updateCurrentAccounting((prev) => ({
      ...prev,
      rows: [
        ...prev.rows,
        design.layout === "acct_bilan"
          ? { side: "L", col1: "Cl.3", col2: "Nouveau poste", col3: "10 000 DH" }
          : design.layout === "acct_t_account"
          ? { side: "L", col1: "Opération", col2: "5 000 DH", col3: "" }
          : design.layout === "acct_table"
          ? { col1: "Nouvelle ligne", col2: "-", col3: "-", col4: "0 DH" }
          : { side: "D", col1: "6111", col2: "Compte", col3: "0,00", col4: "" },
      ],
    }));
  };

  const updateAccountingRow = (
    rowIdx: number,
    patch: Partial<InstagramAccountingRow>
  ) => {
    updateCurrentAccounting((prev) => ({
      ...prev,
      rows: prev.rows.map((r, i) => (i === rowIdx ? { ...r, ...patch } : r)),
    }));
  };

  const removeAccountingRow = (rowIdx: number) => {
    updateCurrentAccounting((prev) => ({
      ...prev,
      rows: prev.rows.length > 1 ? prev.rows.filter((_, i) => i !== rowIdx) : prev.rows,
    }));
  };

  const addSlide = () => {
    const newIndex = slides.length + 1;
    const isAcct = studioTrack === "accounting";
    const newSlide: InstagramDesignState = {
      ...design,
      layout: isAcct ? "acct_journal" : "mini_lesson",
      badgeText: `${promptModuleCode} · (${newIndex}/${newIndex})`,
      headline: isAcct
        ? "العملية المحاسبية في الجدول"
        : "عنوان الفكرة الجديدة...",
      highlightBox: isAcct ? "" : "القاعدة أو الخلاصة السريعة",
      point1: isAcct ? "" : "اشرح هنا المنطق بالدارجة...",
      point2: "",
      point3: isAcct ? "" : "مثال تطبيقي بالأرقام أو الحالة...",
      point4: "",
      ctaText: "اسحب لليسار للمزيد ◀",
      ...(isAcct ? { accountingData: DEFAULT_ACCOUNTING_DATA } : {}),
    };
    const nextSlides = [...slides, newSlide];
    setSlides(nextSlides);
    setActiveSlideIndex(nextSlides.length - 1);
  };

  const duplicateCurrentSlide = () => {
    const copy: InstagramDesignState = JSON.parse(JSON.stringify(design));
    const nextSlides = [
      ...slides.slice(0, safeSlideIndex + 1),
      copy,
      ...slides.slice(safeSlideIndex + 1),
    ];
    setSlides(nextSlides);
    setActiveSlideIndex(safeSlideIndex + 1);
  };

  const removeCurrentSlide = () => {
    if (slides.length <= 1) return;
    const nextSlides = slides.filter((_, idx) => idx !== safeSlideIndex);
    setSlides(nextSlides);
    setActiveSlideIndex(Math.max(0, safeSlideIndex - 1));
  };

  const moveCurrentSlide = (direction: -1 | 1) => {
    const target = safeSlideIndex + direction;
    if (target < 0 || target >= slides.length) return;
    const nextSlides = [...slides];
    const [item] = nextSlides.splice(safeSlideIndex, 1);
    nextSlides.splice(target, 0, item);
    setSlides(nextSlides);
    setActiveSlideIndex(target);
  };

  const handleSwitchEditorMode = (mode: "visual" | "json") => {
    if (mode === "json") {
      setJsonDraft(serializeSlidesForJson(slides));
      setJsonError("");
      setEditorMode("json");
      return;
    }

    try {
      const parsedSlides = parseInstagramCarouselJson(jsonDraft, design);
      setSlides(parsedSlides);
      setActiveSlideIndex(0);
      setJsonError("");
      setEditorMode("visual");
    } catch (err) {
      setJsonError(
        err instanceof Error ? err.message : "صيغة JSON غير صحيحة، أصلحها قبل الرجوع."
      );
    }
  };

  const handleApplyJson = () => {
    try {
      const parsedSlides = parseInstagramCarouselJson(jsonDraft, design);
      setSlides(parsedSlides);
      setActiveSlideIndex(0);
      setJsonDraft(serializeSlidesForJson(parsedSlides));
      setJsonError("");
      setJsonApplied(true);
      setTimeout(() => setJsonApplied(false), 2200);
    } catch (err) {
      setJsonError(err instanceof Error ? err.message : "تحقق من صحة كود JSON.");
    }
  };

  const parsedLessonInfo = useMemo(() => {
    const raw = lessonJsonInput.trim();
    if (!raw) return null;
    try {
      const clean = raw
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/```\s*$/i, "")
        .trim();
      const obj = JSON.parse(clean) as Record<string, unknown>;
      if (!obj || typeof obj !== "object") return { valid: false as const };
      const mod = typeof obj.module === "string" ? obj.module.trim() : "";
      const title = typeof obj.title === "string" ? obj.title.trim() : "";
      const nodesCount = Array.isArray(obj.nodes) ? obj.nodes.length : 0;
      if (!mod && !title && nodesCount === 0) return { valid: false as const };
      return { valid: true as const, module: mod, title, nodesCount };
    } catch {
      return { valid: false as const };
    }
  }, [lessonJsonInput]);

  const generatedPrompt = useMemo(
    () =>
      studioTrack === "lesson_summary"
        ? buildLessonJsonToSummaryPrompt({
            lessonJson: lessonJsonInput,
            purpose: lessonJsonPurpose,
            outputMode: summaryOutputMode,
            promoCta: summaryPromoCta,
          })
        : buildInstagramMiniLessonPrompt({
            track: studioTrack,
            mode: promptMode,
            moduleCode: promptModuleCode,
            acctFocus,
            topic: promptTopic,
            sourceNotes: promptSourceNotes,
            format: design.format,
            theme: design.theme,
          }),
    [
      studioTrack,
      lessonJsonInput,
      lessonJsonPurpose,
      summaryOutputMode,
      summaryPromoCta,
      promptMode,
      promptModuleCode,
      acctFocus,
      promptTopic,
      promptSourceNotes,
      design.format,
      design.theme,
    ]
  );

  const handleCopyInstagramPrompt = async () => {
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2200);
    } catch {
      // Ignore clipboard failures
    }
  };

  const exportSingleSlidePng = async (
    slideState: InstagramDesignState,
    idx: number,
    total: number
  ) => {
    const offscreen = document.createElement("canvas");
    renderInstagramPostToCanvas(offscreen, slideState, {
      includeSafeZoneOverlay: false,
      slideIndex: idx,
      totalSlides: total,
    });

    const blob = await new Promise<Blob | null>((resolve) =>
      offscreen.toBlob((result) => resolve(result), "image/png", 1)
    );

    const filename =
      total > 1
        ? `gestion-bdarija-slide-${idx + 1}-of-${total}.png`
        : `gestion-bdarija-${slideState.format}-${slideState.theme}.png`;

    if (blob) {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } else {
      const dataUrl = offscreen.toDataURL("image/png", 1);
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleDownloadCurrentPng = async () => {
    setDownloading(true);
    try {
      if (typeof document !== "undefined" && document.fonts) {
        await document.fonts.ready;
      }
      await exportSingleSlidePng(design, safeSlideIndex, slides.length);
      setDownloadedOnce(true);
      setTimeout(() => setDownloadedOnce(false), 2600);
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadAllPngs = async () => {
    setDownloading(true);
    try {
      if (typeof document !== "undefined" && document.fonts) {
        await document.fonts.ready;
      }
      for (let i = 0; i < slides.length; i += 1) {
        await exportSingleSlidePng(slides[i], i, slides.length);
        await new Promise((r) => setTimeout(r, 260));
      }
      setDownloadedOnce(true);
      setTimeout(() => setDownloadedOnce(false), 2600);
    } finally {
      setDownloading(false);
    }
  };

  const isAdminUser = !isSupabaseConfigured || currentProfile?.role === "admin";
  const formatSpec = INSTAGRAM_FORMATS[design.format];
  const isVersusLayout = design.layout === "versus_trap";
  const isMiniLessonLayout = design.layout === "mini_lesson";
  const isAcct = isAccountingLayout(design.layout);
  const acct = design.accountingData ?? DEFAULT_ACCOUNTING_DATA;

  const filteredCarousels = INSTAGRAM_CAROUSEL_PRESETS.filter((p) =>
    studioTrack === "accounting"
      ? p.category === "accounting"
      : p.category !== "accounting"
  );

  const selectableModules =
    studioTrack === "accounting"
      ? ACCOUNTING_MODULES
      : MODULES_CATALOG.filter((m) => m.category !== "accounting");

  return (
    <div dir="rtl" className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        {!authChecked ? (
          <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <RefreshCw size={24} className="mx-auto mb-3 animate-spin text-blue-600" />
            <p className="text-sm font-bold text-slate-700">جاري التحقق من الصلاحيات...</p>
          </div>
        ) : isSupabaseConfigured && !session ? (
          <section className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Lock size={20} />
              </div>
              <div>
                <h1 className="text-base font-black text-slate-900">
                  دخول المشرف — استوديو إنستغرام
                </h1>
                <p className="mt-0.5 text-xs text-slate-500">
                  سجل الدخول بحساب المشرف باش تصمم وتحمل منشورات المنصة.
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
        ) : !isAdminUser ? (
          <section className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs sm:p-8">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <AlertTriangle size={22} />
            </div>
            <h1 className="text-lg font-black text-slate-900">
              هاد الصفحة خاصة بالمشرف فقط
            </h1>
            <p className="mt-2 text-xs leading-6 text-slate-600">
              مسجل حالياً بحساب طالب (<span dir="ltr">{session?.user.email}</span>).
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
            <div className="mb-6 flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
              <div>
                <nav
                  aria-label="مسار التنقل"
                  className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-500"
                >
                  <Link to="/" className="text-blue-600 hover:underline">
                    الرئيسية
                  </Link>
                  <span aria-hidden="true">/</span>
                  <span className="font-bold text-slate-900">استوديو الدروس المصغرة</span>
                </nav>
                <h1 className="text-2xl font-black text-slate-900 sm:text-3xl">
                  استوديو بوستات وكاروسيل الدروس المصغرة
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  يتضمن قسم خاص بمواد المحاسبة (جداول اليومية، حساب T، البيلان، والاهتلاك) + برومبتات في سياق كل مادة.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl border border-blue-200 bg-white p-1">
                  <Link
                    to="/admin/lessons"
                    className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-600 whitespace-nowrap"
                  >
                    <BookOpen size={14} />
                    إدارة الدروس
                  </Link>
                  <Link
                    to="/admin/users"
                    className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-600 whitespace-nowrap"
                  >
                    <Users size={14} />
                    إدارة المشتركين
                  </Link>
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-bold text-white whitespace-nowrap">
                    <Instagram size={14} />
                    استوديو إنستغرام
                  </span>
                  <Link
                    to="/admin/worksheet"
                    className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-600 whitespace-nowrap"
                  >
                    <FileText size={14} />
                    أوراق الفيديو PDF
                  </Link>
                </div>

                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  <RotateCcw size={14} />
                  إعادة ضبط
                </button>
              </div>
            </div>

            {/* Track Switcher: Accounting vs General Subjects vs Lesson JSON Summary */}
            <div className="mb-5 grid grid-cols-1 gap-2 rounded-2xl border border-slate-200 bg-white p-2 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => switchTrackTab("accounting")}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-black transition-colors sm:text-sm ${
                  studioTrack === "accounting"
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Calculator size={16} className="shrink-0" />
                <span>قسم المحاسبة والإحصاء (جداول CGNC)</span>
              </button>
              <button
                type="button"
                onClick={() => switchTrackTab("general")}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-black transition-colors sm:text-sm ${
                  studioTrack === "general"
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Sparkles size={16} className="shrink-0" />
                <span>باقي المواد (التدبير · القانون · اللغات)</span>
              </button>
              <button
                type="button"
                onClick={() => switchTrackTab("lesson_summary")}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-black transition-colors sm:text-sm ${
                  studioTrack === "lesson_summary"
                    ? "bg-slate-900 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <BookOpen size={16} className="shrink-0" />
                <span>ملخص أو تمارين من JSON</span>
              </button>
            </div>

            {/* Studio Grid: Controls + Live Canvas Preview */}
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              {/* LEFT / START CONTROLS */}
              <section
                aria-label="إعدادات التصميم"
                className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5"
              >
                {/* Editor Mode Switcher: Visual vs JSON */}
                <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => handleSwitchEditorMode("visual")}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                      editorMode === "visual"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Pencil size={14} />
                    <span>تعديل مرئي</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchEditorMode("json")}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                      editorMode === "json"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Code2 size={14} />
                    <span>توليد عبر AI / JSON</span>
                  </button>
                </div>

                {/* Context-Aware AI Prompt Generator */}
                {studioTrack === "lesson_summary" ? (
                  <div className="space-y-3 rounded-xl border border-blue-200 bg-white p-3.5 shadow-2xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-black text-blue-700">
                        <BookOpen size={14} className="text-blue-600" />
                        <span>
                          {lessonJsonPurpose === "travail_a_faire"
                            ? "استخراج تمارين Travail à faire (بدون حل · 16:9)"
                            : "برومبت ملخص الدرس الكاريكاتوري (16:9 · أبيض وأزرق وأسود)"}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowPromptPreview((prev) => !prev)}
                        className="text-[11px] font-bold text-blue-700 hover:underline"
                      >
                        {showPromptPreview ? "إخفاء النص" : "معاينة البرومبت"}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-blue-50 p-1 border border-blue-100">
                      <button
                        type="button"
                        onClick={() => switchLessonJsonPurpose("summary")}
                        className={`rounded-md px-2 py-1.5 text-[11px] font-extrabold transition-colors ${
                          lessonJsonPurpose === "summary"
                            ? "bg-blue-600 text-white shadow-2xs"
                            : "text-blue-900 hover:bg-blue-100/70"
                        }`}
                      >
                        ملخص الدرس (للبداية)
                      </button>
                      <button
                        type="button"
                        onClick={() => switchLessonJsonPurpose("travail_a_faire")}
                        className={`rounded-md px-2 py-1.5 text-[11px] font-extrabold transition-colors ${
                          lessonJsonPurpose === "travail_a_faire"
                            ? "bg-blue-600 text-white shadow-2xs"
                            : "text-blue-900 hover:bg-blue-100/70"
                        }`}
                      >
                        تمارين Travail à faire
                      </button>
                    </div>

                    <p className="text-[11px] leading-5 text-slate-600">
                      {lessonJsonPurpose === "travail_a_faire"
                        ? "كيستخرج أو كيصيغ ليك تمرين Travail à faire مباشرة من الدرس (بدون حل) بنفس التصميم الأفقي الكاريكاتوري (خلفية بيضاء، كتابة سوداء، لوغو وعنوان بالأزرق) مع دعوة للنقاش فالمجموعة."
                        : "هاد البرومبت كيقرا JSON ديال أي درس وكيعطيك مباشرة صورة أفقية (16:9) بخلفية بيضاء، أسلوب كاريكاتوري تعليمي، كتابة بالأسود، اللوغو والعنوان بالأزرق، ودعوة إشهارية فالأسفل."}
                    </p>

                    <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1">
                      <button
                        type="button"
                        onClick={() => setSummaryOutputMode("direct_image")}
                        className={`rounded-md px-2 py-1.5 text-[11px] font-bold transition-colors ${
                          summaryOutputMode === "direct_image"
                            ? "bg-blue-600 text-white shadow-2xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        توليد الصورة مباشرة (Gemini / ChatGPT)
                      </button>
                      <button
                        type="button"
                        onClick={() => setSummaryOutputMode("image_prompt_only")}
                        className={`rounded-md px-2 py-1.5 text-[11px] font-bold transition-colors ${
                          summaryOutputMode === "image_prompt_only"
                            ? "bg-blue-600 text-white shadow-2xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        استخراج برومبت لأداة صور خارجية
                      </button>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="lesson-summary-cta-input"
                        className="block text-[11px] font-bold text-slate-700"
                      >
                        الدعوة الإشهارية فالأسفل (CTA)
                      </label>
                      <input
                        id="lesson-summary-cta-input"
                        type="text"
                        value={summaryPromoCta}
                        onChange={(e) => setSummaryPromoCta(e.target.value)}
                        placeholder={
                          lessonJsonPurpose === "travail_a_faire"
                            ? DEFAULT_TRAVAIL_A_FAIRE_CTA
                            : DEFAULT_LESSON_SUMMARY_CTA
                        }
                        className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-semibold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="lesson-json-summary-input"
                          className="text-[11px] font-bold text-slate-700"
                        >
                          كود JSON ديال الدرس (لصّقو هنا أو مباشرة مع البرومبت)
                        </label>
                        {lessonJsonInput.trim() && (
                          <button
                            type="button"
                            onClick={() => setLessonJsonInput("")}
                            className="text-[11px] font-bold text-red-600 hover:underline"
                          >
                            مسح
                          </button>
                        )}
                      </div>
                      <textarea
                        id="lesson-json-summary-input"
                        dir="ltr"
                        rows={4}
                        value={lessonJsonInput}
                        onChange={(e) => setLessonJsonInput(e.target.value)}
                        placeholder='{"module": "M104", "title": "...", "nodes": [...]}'
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 font-mono-num text-[11px] leading-5 text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
                      />
                      {parsedLessonInfo && (
                        <p
                          className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${
                            parsedLessonInfo.valid
                              ? "bg-emerald-50 text-emerald-800"
                              : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          {parsedLessonInfo.valid
                            ? `✓ تم التعرف على الدرس: ${parsedLessonInfo.module || "درس"} — ${parsedLessonInfo.title || "بدون عنوان"} (${parsedLessonInfo.nodesCount} مراحل)`
                            : "ملاحظة: النص المدخل ما بانش كـ JSON درس كامل — تقدر تكمل عادي إذا كان غير جزء من الدرس."}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleCopyInstagramPrompt()}
                      className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-bold text-white hover:bg-blue-700"
                    >
                      {copiedPrompt ? <Check size={13} /> : <Copy size={13} />}
                      <span>
                        {copiedPrompt
                          ? "تم نسخ برومبت الصورة الكاريكاتورية بنجاح!"
                          : "نسخ البرومبت وإرساله للذكاء الاصطناعي"}
                      </span>
                    </button>

                    {showPromptPreview && (
                      <textarea
                        readOnly
                        value={generatedPrompt}
                        rows={10}
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-[11px] leading-relaxed text-slate-700 focus:outline-none"
                      />
                    )}
                  </div>
                ) : (
                  <div
                    className={`rounded-xl border p-3.5 space-y-2.5 ${
                      studioTrack === "accounting"
                        ? "border-emerald-200 bg-emerald-50/60"
                        : "border-blue-200/80 bg-blue-50/60"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-black text-slate-900">
                        {studioTrack === "accounting" ? (
                          <Table2 size={14} className="text-emerald-700" />
                        ) : (
                          <Sparkles size={14} className="text-blue-600" />
                        )}
                        {studioTrack === "accounting"
                          ? `برومبت المحاسبة في سياق ${promptModuleCode} (CGNC + جداول)`
                          : "برومبت إنشاء درس مصغر (أستاذ AI)"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowPromptPreview((prev) => !prev)}
                        className="text-[11px] font-bold text-blue-700 hover:underline"
                      >
                        {showPromptPreview ? "إخفاء النص" : "معاينة البرومبت"}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <select
                        value={promptMode}
                        onChange={(e) => setPromptMode(e.target.value as IgPromptMode)}
                        aria-label="نوع المنشور"
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-bold text-slate-800 focus:border-blue-600 focus:outline-none"
                      >
                        <option value="carousel_mini_lesson">
                          كاروسيل درس مصغر (5 سلايدات)
                        </option>
                        <option value="single_mini_lesson">
                          {studioTrack === "accounting"
                            ? "بوست جدول محاسبي واحد (سلايد 1)"
                            : "بوست تعليمي واحد (سلايد 1)"}
                        </option>
                      </select>

                      <select
                        value={promptModuleCode}
                        onChange={(e) => setPromptModuleCode(e.target.value)}
                        aria-label="اختيار الموديل"
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-bold text-slate-800 focus:border-blue-600 focus:outline-none"
                      >
                        {selectableModules.map((m) => (
                          <option key={m.code} value={m.code}>
                            {m.code} — {m.name_ar}
                          </option>
                        ))}
                      </select>
                    </div>

                    {studioTrack === "accounting" && (
                      <select
                        value={acctFocus}
                        onChange={(e) => setAcctFocus(e.target.value as AcctTableFocus)}
                        aria-label="نوع الجدول المحاسبي المطلوب"
                        className="h-9 w-full rounded-lg border border-emerald-200 bg-white px-2.5 text-[11px] font-bold text-emerald-950 focus:border-emerald-600 focus:outline-none"
                      >
                        {(Object.keys(ACCT_FOCUS_LABELS) as AcctTableFocus[]).map(
                          (fk) => (
                            <option key={fk} value={fk}>
                              الجدول المطلوب: {ACCT_FOCUS_LABELS[fk]}
                            </option>
                          )
                        )}
                      </select>
                    )}

                    <input
                      type="text"
                      value={promptTopic}
                      onChange={(e) => setPromptTopic(e.target.value)}
                      placeholder={
                        studioTrack === "accounting"
                          ? "الموضوع (مثال: Facture d'avoir، Cession d'immobilisation، Écart-type...)"
                          : "موضوع الدرس المصغر (مثال: Les sources du droit، 4P...)"
                      }
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                    />

                    <textarea
                      rows={2}
                      value={promptSourceNotes}
                      onChange={(e) => setPromptSourceNotes(e.target.value)}
                      placeholder={
                        studioTrack === "accounting"
                          ? "اختياري: لصّق معطيات التمرين بالأرقام (مثلاً: شراء شاحنة بـ 240 000 DH في 01/04/2024...) باش يحلّو فـ جداول"
                          : "اختياري: لصّق فقرة من البوليكوب أو تمرين باش يتلخّص فالكاروسيل..."
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white p-2 text-[11px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                    />

                    <button
                      type="button"
                      onClick={() => void handleCopyInstagramPrompt()}
                      className={`inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-bold text-white ${
                        studioTrack === "accounting"
                          ? "bg-emerald-600 hover:bg-emerald-700"
                          : "bg-blue-600 hover:bg-blue-700"
                      }`}
                    >
                      {copiedPrompt ? <Check size={13} /> : <Copy size={13} />}
                      <span>
                        {copiedPrompt
                          ? "تم نسخ البرومبت بنجاح!"
                          : studioTrack === "accounting"
                          ? "نسخ برومبت المحاسبة (ولصّق النتيجة فـ AI / JSON)"
                          : "نسخ البرومبت (ولصّق الجواب فـ AI / JSON)"}
                      </span>
                    </button>

                    {showPromptPreview && (
                      <textarea
                        readOnly
                        value={generatedPrompt}
                        rows={8}
                        className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-[11px] leading-relaxed text-slate-700 focus:outline-none"
                      />
                    )}
                  </div>
                )}

                {editorMode === "json" ? (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-black text-slate-900">
                        لصّق كود JSON (سلايد واحد أو كاروسيل slides)
                      </span>
                    </div>

                    <textarea
                      dir="ltr"
                      rows={18}
                      value={jsonDraft}
                      onChange={(e) => {
                        setJsonDraft(e.target.value);
                        setJsonError("");
                      }}
                      className="w-full rounded-xl border border-slate-300 bg-slate-950 p-3.5 font-mono-num text-xs leading-5 text-emerald-300 focus:border-blue-500 focus:outline-none"
                    />

                    {jsonError && (
                      <p className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs font-bold text-red-800">
                        {jsonError}
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={handleApplyJson}
                      className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-emerald-700"
                    >
                      {jsonApplied ? (
                        <>
                          <Check size={15} />
                          <span>تم تطبيق JSON على السلايدات!</span>
                        </>
                      ) : (
                        <>
                          <Sparkles size={15} />
                          <span>تطبيق JSON على التصميم</span>
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Carousel Presets filtered by active track */}
                    <div>
                      <label className="mb-2 flex items-center gap-1.5 text-xs font-black text-slate-900">
                        <Layers
                          size={14}
                          className={
                            studioTrack === "accounting"
                              ? "text-emerald-600"
                              : "text-blue-600"
                          }
                        />
                        <span>
                          {studioTrack === "accounting"
                            ? "نماذج كاروسيل المحاسبة الجاهزة (بجداولها)"
                            : "أمثلة كاروسيل جاهزة (دروس مصغرة)"}
                        </span>
                      </label>
                      <div className="grid grid-cols-1 gap-2">
                        {filteredCarousels.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => applyCarouselPreset(preset.id)}
                            className={`rounded-xl border px-3 py-2 text-right text-xs font-bold transition-colors ${
                              activePresetId === preset.id
                                ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                                : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            {preset.label} ({preset.slides.length} سلايدات)
                          </button>
                        ))}
                      </div>
                    </div>

                    {studioTrack === "general" && (
                      <div>
                        <label className="mb-2 flex items-center gap-1.5 text-xs font-black text-slate-900">
                          <Sparkles size={14} className="text-amber-600" />
                          <span>بوستات سريعة (سلايد واحد)</span>
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          {INSTAGRAM_PRESETS.map((preset) => (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => applySinglePreset(preset.id)}
                              className={`rounded-xl border px-3 py-2 text-right text-xs font-bold transition-colors ${
                                activePresetId === preset.id
                                  ? "border-blue-600 bg-blue-50 text-blue-800"
                                  : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                              }`}
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Dimensions / Format */}
                    <div className="border-t border-slate-100 pt-4">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-xs font-black text-slate-900">
                          الأبعاد (Format Instagram)
                        </span>
                        <span className="font-mono-num text-xs font-bold text-slate-500">
                          {formatSpec.ratioLabel} px
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
                        {(Object.keys(INSTAGRAM_FORMATS) as InstagramFormatId[]).map(
                          (fid) => {
                            const item = INSTAGRAM_FORMATS[fid];
                            const active = design.format === fid;
                            return (
                              <button
                                key={fid}
                                type="button"
                                onClick={() =>
                                  updateCurrentSlide((prev) => ({
                                    ...prev,
                                    format: fid,
                                  }))
                                }
                                className={`rounded-lg px-2 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                                  active
                                    ? "bg-white text-slate-900 shadow-xs"
                                    : "text-slate-600 hover:text-slate-900"
                                }`}
                              >
                                {item.shortLabel}
                              </button>
                            );
                          }
                        )}
                      </div>

                      {design.format === "reels_cover" && (
                        <button
                          type="button"
                          onClick={() =>
                            updateCurrentSlide((prev) => ({
                              ...prev,
                              showSafeZone: !prev.showSafeZone,
                            }))
                          }
                          className="mt-2.5 inline-flex items-center gap-2 text-xs font-bold text-amber-800 hover:text-amber-950"
                        >
                          {design.showSafeZone ? <Eye size={14} /> : <EyeOff size={14} />}
                          <span>
                            {design.showSafeZone
                              ? "إخفاء خطوط الأمان للريلز (ما كتبانش فالتحميل)"
                              : "إظهار خطوط الأمان للريلز (حدود البروفايل 4:5)"}
                          </span>
                        </button>
                      )}
                    </div>

                    {/* Brand Themes */}
                    <div className="border-t border-slate-100 pt-4">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-slate-900">
                          هوية الألوان
                        </span>
                        {slides.length > 1 && (
                          <button
                            type="button"
                            onClick={applyFormatAndThemeToAll}
                            className="text-[11px] font-bold text-blue-700 hover:underline"
                          >
                            تعميم اللون والأبعاد على كل السلايدات
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {(Object.keys(INSTAGRAM_THEMES) as InstagramThemeId[]).map(
                          (tid) => {
                            const t = INSTAGRAM_THEMES[tid];
                            const active = design.theme === tid;
                            return (
                              <button
                                key={tid}
                                type="button"
                                onClick={() =>
                                  updateCurrentSlide((prev) => ({ ...prev, theme: tid }))
                                }
                                className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                                  active
                                    ? "border-blue-600 bg-blue-50/70 text-slate-950"
                                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                                }`}
                              >
                                <span
                                  className="h-4 w-4 shrink-0 rounded-full border border-slate-300"
                                  style={{
                                    background: `linear-gradient(135deg, ${t.bgStart}, ${t.accent})`,
                                  }}
                                />
                                <span className="truncate">{t.label}</span>
                              </button>
                            );
                          }
                        )}
                      </div>
                    </div>

                    {/* Layout Selector (both Accounting Table layouts + Lesson layouts) */}
                    <div className="space-y-2 border-t border-slate-100 pt-4">
                      <span className="block text-xs font-black text-slate-900">
                        تخطيط السلايد الحالي
                      </span>

                      <div className="space-y-1.5">
                        <span className="block text-[11px] font-bold text-emerald-700">
                          جداول المحاسبة (CGNC):
                        </span>
                        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-emerald-50 p-1 sm:grid-cols-4">
                          {ACCOUNTING_LAYOUT_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => handleSelectLayout(opt.id)}
                              className={`rounded-lg px-2 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                                design.layout === opt.id
                                  ? "bg-emerald-600 text-white shadow-xs"
                                  : "text-emerald-900 hover:bg-emerald-100"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <span className="block text-[11px] font-bold text-slate-500">
                          بطاقات الشرح والخطاف:
                        </span>
                        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 sm:grid-cols-3">
                          {GENERAL_LAYOUT_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => handleSelectLayout(opt.id)}
                              className={`rounded-lg px-2 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                                design.layout === opt.id
                                  ? "bg-white text-slate-900 shadow-xs"
                                  : "text-slate-600 hover:text-slate-900"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Content Fields */}
                    <div className="space-y-3 border-t border-slate-100 pt-4">
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">
                          شارة الموديل ورقم السلايد (الفوق)
                        </label>
                        <input
                          type="text"
                          value={design.badgeText}
                          onChange={(e) =>
                            updateCurrentSlide((prev) => ({
                              ...prev,
                              badgeText: e.target.value,
                            }))
                          }
                          placeholder="مثال: M104 · Livre-Journal (3/5)"
                          className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">
                          العنوان الرئيسي
                        </label>
                        <textarea
                          rows={2}
                          value={design.headline}
                          onChange={(e) =>
                            updateCurrentSlide((prev) => ({
                              ...prev,
                              headline: e.target.value,
                            }))
                          }
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs font-semibold leading-5 text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                        />
                      </div>

                      {!isAcct && (
                        <div>
                          <label className="mb-1 block text-xs font-bold text-slate-700">
                            الإطار المميز (القاعدة، المعطيات، أو الفكرة المفتاحية)
                          </label>
                          <input
                            type="text"
                            value={design.highlightBox}
                            onChange={(e) =>
                              updateCurrentSlide((prev) => ({
                                ...prev,
                                highlightBox: e.target.value,
                              }))
                            }
                            placeholder="اختياري — خليها خاوية إلا ما احتاجيتيهاش"
                            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                          />
                        </div>
                      )}

                      {isAcct ? (
                        /* DEDICATED ACCOUNTING TABLE EDITOR */
                        <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-emerald-950">
                              تحرير بيانات الجدول المحاسبي
                            </span>
                            <button
                              type="button"
                              onClick={addAccountingRow}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                            >
                              <Plus size={12} />
                              إضافة سطر
                            </button>
                          </div>

                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-slate-700">
                              {design.layout === "acct_journal"
                                ? "التاريخ (مثال: 15/03/2026)"
                                : design.layout === "acct_t_account"
                                ? "رقم واسم الحساب (مثال: 5141 · Banques)"
                                : design.layout === "acct_bilan"
                                ? "تاريخ الميزانية (مثال: 01/01/2026)"
                                : "عنوان الجدول / المعطيات الأساسية"}
                            </label>
                            <input
                              type="text"
                              dir="ltr"
                              value={acct.dateOrCode}
                              onChange={(e) =>
                                updateCurrentAccounting((prev) => ({
                                  ...prev,
                                  dateOrCode: e.target.value,
                                }))
                              }
                              className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 font-mono-num text-xs text-slate-900"
                            />
                          </div>

                          {(design.layout === "acct_t_account" ||
                            design.layout === "acct_bilan") && (
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="mb-1 block text-[11px] font-bold text-slate-700">
                                  عنوان الجهة اليسرى
                                </label>
                                <input
                                  type="text"
                                  value={acct.leftTitle}
                                  onChange={(e) =>
                                    updateCurrentAccounting((prev) => ({
                                      ...prev,
                                      leftTitle: e.target.value,
                                    }))
                                  }
                                  className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block text-[11px] font-bold text-slate-700">
                                  عنوان الجهة اليمنى
                                </label>
                                <input
                                  type="text"
                                  value={acct.rightTitle}
                                  onChange={(e) =>
                                    updateCurrentAccounting((prev) => ({
                                      ...prev,
                                      rightTitle: e.target.value,
                                    }))
                                  }
                                  className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs"
                                />
                              </div>
                            </div>
                          )}

                          {design.layout === "acct_table" && (
                            <div>
                              <label className="mb-1 block text-[11px] font-bold text-slate-700">
                                عناوين الأعمدة (افصل بينها بفاصلة , من 2 إلى 4 أعمدة)
                              </label>
                              <input
                                type="text"
                                dir="ltr"
                                value={acct.headers.join(", ")}
                                onChange={(e) =>
                                  updateCurrentAccounting((prev) => ({
                                    ...prev,
                                    headers: e.target.value
                                      .split(",")
                                      .map((s) => s.trim())
                                      .filter(Boolean),
                                  }))
                                }
                                className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                              />
                            </div>
                          )}

                          <div className="space-y-2">
                            {acct.rows.map((r, rIdx) => (
                              <div
                                key={rIdx}
                                className="rounded-lg border border-slate-200 bg-white p-2 space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-bold text-slate-500">
                                    سطر {rIdx + 1}
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    {design.layout === "acct_journal" && (
                                      <select
                                        value={r.side ?? "D"}
                                        onChange={(e) =>
                                          updateAccountingRow(rIdx, {
                                            side: e.target.value as "D" | "C",
                                          })
                                        }
                                        className="h-7 rounded border border-slate-200 bg-slate-50 px-1.5 text-[11px] font-bold"
                                      >
                                        <option value="D">Débit (D)</option>
                                        <option value="C">Crédit (C)</option>
                                      </select>
                                    )}
                                    {(design.layout === "acct_t_account" ||
                                      design.layout === "acct_bilan") && (
                                      <select
                                        value={r.side ?? "L"}
                                        onChange={(e) =>
                                          updateAccountingRow(rIdx, {
                                            side: e.target.value as "L" | "R",
                                          })
                                        }
                                        className="h-7 rounded border border-slate-200 bg-slate-50 px-1.5 text-[11px] font-bold"
                                      >
                                        <option value="L">
                                          {design.layout === "acct_bilan"
                                            ? "ACTIF (يسار)"
                                            : "Débit (يسار)"}
                                        </option>
                                        <option value="R">
                                          {design.layout === "acct_bilan"
                                            ? "PASSIF (يمين)"
                                            : "Crédit (يمين)"}
                                        </option>
                                      </select>
                                    )}
                                    {design.layout === "acct_table" && (
                                      <label className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800">
                                        <input
                                          type="checkbox"
                                          checked={Boolean(r.highlight)}
                                          onChange={(e) =>
                                            updateAccountingRow(rIdx, {
                                              highlight: e.target.checked,
                                            })
                                          }
                                        />
                                        تمييز
                                      </label>
                                    )}
                                    <button
                                      type="button"
                                      disabled={acct.rows.length <= 1}
                                      onClick={() => removeAccountingRow(rIdx)}
                                      className="text-red-500 hover:text-red-700 disabled:opacity-30"
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                </div>

                                <div
                                  dir="ltr"
                                  className="grid grid-cols-2 gap-1.5 sm:grid-cols-4"
                                >
                                  <input
                                    type="text"
                                    value={r.col1}
                                    onChange={(e) =>
                                      updateAccountingRow(rIdx, { col1: e.target.value })
                                    }
                                    placeholder={
                                      design.layout === "acct_journal"
                                        ? "Code (6111)"
                                        : design.layout === "acct_bilan"
                                        ? "Cl.2"
                                        : "Col 1"
                                    }
                                    className="h-7 rounded border border-slate-200 px-2 font-mono-num text-[11px]"
                                  />
                                  <input
                                    type="text"
                                    value={r.col2}
                                    onChange={(e) =>
                                      updateAccountingRow(rIdx, { col2: e.target.value })
                                    }
                                    placeholder={
                                      design.layout === "acct_t_account"
                                        ? "Montant"
                                        : "Libellé"
                                    }
                                    className="h-7 rounded border border-slate-200 px-2 text-[11px]"
                                  />
                                  {design.layout !== "acct_t_account" && (
                                    <input
                                      type="text"
                                      value={r.col3}
                                      onChange={(e) =>
                                        updateAccountingRow(rIdx, { col3: e.target.value })
                                      }
                                      placeholder={
                                        design.layout === "acct_journal"
                                          ? "Débit"
                                          : "Col 3"
                                      }
                                      className="h-7 rounded border border-slate-200 px-2 font-mono-num text-[11px]"
                                    />
                                  )}
                                  {(design.layout === "acct_journal" ||
                                    design.layout === "acct_table") && (
                                    <input
                                      type="text"
                                      value={r.col4 ?? ""}
                                      onChange={(e) =>
                                        updateAccountingRow(rIdx, { col4: e.target.value })
                                      }
                                      placeholder={
                                        design.layout === "acct_journal"
                                          ? "Crédit"
                                          : "Col 4"
                                      }
                                      className="h-7 rounded border border-slate-200 px-2 font-mono-num text-[11px]"
                                    />
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>

                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-slate-700">
                              سطر الخلاصة / Libellé / Solde / التوازن
                            </label>
                            <input
                              type="text"
                              dir="ltr"
                              value={acct.summaryLine}
                              onChange={(e) =>
                                updateCurrentAccounting((prev) => ({
                                  ...prev,
                                  summaryLine: e.target.value,
                                }))
                              }
                              className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-slate-700">
                              ملاحظة الأستاذ بالدارجة أسفل الجدول
                            </label>
                            <textarea
                              rows={2}
                              value={acct.darijaNote}
                              onChange={(e) =>
                                updateCurrentAccounting((prev) => ({
                                  ...prev,
                                  darijaNote: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs leading-5"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 gap-2.5">
                          <div>
                            <label className="mb-1 block text-xs font-bold text-slate-700">
                              {isVersusLayout
                                ? "الخطأ الشائع (البطاقة الحمراء)"
                                : isMiniLessonLayout
                                ? "بطاقة الشرح — الفقرة 1 (المنطق بالدارجة)"
                                : "النقطة 1"}
                            </label>
                            <textarea
                              rows={2}
                              value={design.point1}
                              onChange={(e) =>
                                updateCurrentSlide((prev) => ({
                                  ...prev,
                                  point1: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs leading-5 text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-bold text-slate-700">
                              {isVersusLayout
                                ? "القاعدة الصحيحة — السطر 1 (الخضراء)"
                                : isMiniLessonLayout
                                ? "بطاقة الشرح — الفقرة 2 (توضيح إضافي)"
                                : "النقطة 2"}
                            </label>
                            <textarea
                              rows={2}
                              value={design.point2}
                              onChange={(e) =>
                                updateCurrentSlide((prev) => ({
                                  ...prev,
                                  point2: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs leading-5 text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-bold text-slate-700">
                              {isVersusLayout
                                ? "القاعدة الصحيحة — السطر 2"
                                : isMiniLessonLayout
                                ? "بطاقة التطبيق / القاعدة — السطر 1"
                                : "النقطة 3"}
                            </label>
                            <textarea
                              rows={2}
                              value={design.point3}
                              onChange={(e) =>
                                updateCurrentSlide((prev) => ({
                                  ...prev,
                                  point3: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs leading-5 text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                            />
                          </div>
                          {!isVersusLayout && design.layout !== "reels_hook" && (
                            <div>
                              <label className="mb-1 block text-xs font-bold text-slate-700">
                                {isMiniLessonLayout
                                  ? "بطاقة التطبيق / القاعدة — السطر 2 (اختياري)"
                                  : "النقطة 4 (اختياري)"}
                              </label>
                              <textarea
                                rows={2}
                                value={design.point4}
                                onChange={(e) =>
                                  updateCurrentSlide((prev) => ({
                                    ...prev,
                                    point4: e.target.value,
                                  }))
                                }
                                placeholder="اختياري"
                                className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs leading-5 text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                              />
                            </div>
                          )}
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-bold text-slate-700">
                            نص الشريط التحتاني (CTA)
                          </label>
                          <input
                            type="text"
                            value={design.ctaText}
                            onChange={(e) =>
                              updateCurrentSlide((prev) => ({
                                ...prev,
                                ctaText: e.target.value,
                              }))
                            }
                            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-bold text-slate-700">
                            حساب إنستغرام / الموقع
                          </label>
                          <input
                            type="text"
                            dir="ltr"
                            value={design.handleText}
                            onChange={(e) =>
                              updateCurrentSlide((prev) => ({
                                ...prev,
                                handleText: e.target.value,
                              }))
                            }
                            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono-num text-xs font-semibold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </section>

              {/* RIGHT / LIVE CANVAS PREVIEW & CAROUSEL CONTROLS */}
              <section
                aria-label="المعاينة والتحميل"
                className="lg:sticky lg:top-24 lg:col-span-7"
              >
                <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                  {/* Slide Navigator Bar */}
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {slides.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setActiveSlideIndex(idx)}
                          className={`h-8 min-w-[36px] rounded-lg px-2.5 text-xs font-black transition-colors ${
                            idx === safeSlideIndex
                              ? "bg-blue-600 text-white shadow-xs"
                              : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
                          }`}
                        >
                          {idx + 1}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={addSlide}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-dashed border-blue-400 bg-blue-50 px-2.5 text-xs font-bold text-blue-700 hover:bg-blue-100"
                      >
                        <Plus size={13} />
                        سلايد
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={safeSlideIndex === 0}
                        onClick={() => moveCurrentSlide(-1)}
                        title="تحريك قبل"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                      >
                        <ChevronRight size={14} />
                      </button>
                      <button
                        type="button"
                        disabled={safeSlideIndex >= slides.length - 1}
                        onClick={() => moveCurrentSlide(1)}
                        title="تحريك بعد"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                      >
                        <ChevronLeft size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={duplicateCurrentSlide}
                        title="نسخ السلايد"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                      >
                        <CopyPlus size={14} />
                      </button>
                      <button
                        type="button"
                        disabled={slides.length <= 1}
                        onClick={removeCurrentSlide}
                        title="حذف السلايد"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50 disabled:opacity-40"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Preview Header & Download Buttons */}
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                    <div>
                      <p className="text-sm font-black text-slate-900">
                        معاينة مباشرة — سلايد {safeSlideIndex + 1} من {slides.length} ({formatSpec.label})
                      </p>
                      <p className="mt-0.5 font-mono-num text-xs font-semibold text-slate-500">
                        الدقة الكاملة للتصدير: {formatSpec.ratioLabel} px
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={downloading}
                        onClick={() => void handleDownloadCurrentPng()}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700 transition-colors hover:bg-blue-100 disabled:opacity-60 whitespace-nowrap"
                      >
                        <Download size={15} />
                        <span>تحميل السلايد {safeSlideIndex + 1}</span>
                      </button>

                      {slides.length > 1 ? (
                        <button
                          type="button"
                          disabled={downloading}
                          onClick={() => void handleDownloadAllPngs()}
                          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap"
                        >
                          {downloadedOnce ? (
                            <>
                              <Check size={15} />
                              <span>تم تحميل الكاروسيل كامل!</span>
                            </>
                          ) : (
                            <>
                              <Layers size={15} />
                              <span>
                                {downloading
                                  ? "جاري تصدير السلايدات..."
                                  : `تحميل الكل (${slides.length} صور PNG)`}
                              </span>
                            </>
                          )}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={downloading}
                          onClick={() => void handleDownloadCurrentPng()}
                          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap"
                        >
                          {downloadedOnce ? (
                            <>
                              <Check size={15} />
                              <span>تم التحميل بنجاح</span>
                            </>
                          ) : (
                            <>
                              <Download size={15} />
                              <span>{downloading ? "جاري التصدير..." : "تحميل PNG"}</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-center rounded-xl bg-slate-100 p-4 sm:p-6">
                    <canvas
                      ref={previewCanvasRef}
                      className="max-h-[680px] w-auto max-w-full rounded-xl shadow-md"
                    />
                  </div>
                </div>
              </section>
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
