import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import { MODULES_CATALOG, type LessonData } from "../data/curriculum";

export type WorksheetThemeId =
  | "royal_emerald"
  | "cobalt_gold"
  | "emerald_sky"
  | "crimson_navy"
  | "cyber_blueprint"
  | "obsidian_gold";

export type WorksheetFontScale = "video_large" | "balanced";

export type WorksheetFrameStyle = "blueprint_2080" | "classic" | "minimal_focus";

export type WorksheetBlock =
  | {
      id: string;
      type: "concept";
      title?: string;
      fr?: string;
      darija: string;
    }
  | {
      id: string;
      type: "formula";
      title: string;
      equation: string;
      note?: string;
    }
  | {
      id: string;
      type: "steps";
      title: string;
      items: string[];
    }
  | {
      id: string;
      type: "table";
      title?: string;
      headers: string[];
      rows: string[][];
      dir?: "ltr" | "rtl";
    }
  | {
      id: string;
      type: "comparison";
      title?: string;
      leftTitle: string;
      leftItems: string[];
      rightTitle: string;
      rightItems: string[];
    }
  | {
      id: string;
      type: "practice";
      title: string;
      prompt: string;
      answerSpaceLines: number;
      spaceStyle: "lined" | "grid" | "blank";
      solutionHint?: string;
    }
  | {
      id: string;
      type: "callout";
      kind: "tip" | "trap";
      title: string;
      text: string;
    }
  | {
      id: string;
      type: "vocab";
      title?: string;
      items: { fr: string; ar: string }[];
    }
  | {
      id: string;
      type: "analogy";
      title?: string;
      realWorld: string;
      connection: string;
    }
  | {
      id: string;
      type: "flowchart";
      title: string;
      direction: "horizontal" | "vertical";
      nodes: { label: string; sublabel?: string }[];
    }
  | {
      id: string;
      type: "t_account";
      title?: string;
      accountCode: string;
      accountName: string;
      debitLabel?: string;
      creditLabel?: string;
      debitItems: { label: string; amount: string }[];
      creditItems: { label: string; amount: string }[];
      footerNote?: string;
    }
  | {
      id: string;
      type: "calc_cascade";
      title: string;
      rows: {
        label: string;
        operator?: "+" | "-" | "×" | "=" | "";
        value: string;
        isHighlight?: boolean;
      }[];
    }
  | {
      id: string;
      type: "quiz_hook";
      title?: string;
      question: string;
      options: string[];
      correctIndex?: number | null;
      revealNote?: string;
    }
  | {
      id: string;
      type: "xray_anatomy";
      title: string;
      expression: string;
      expressionDir?: "ltr" | "rtl";
      tokens: {
        token: string;
        role: string;
        meaning: string;
        color?: "primary" | "secondary" | "accent" | "neutral";
      }[];
      takeaway?: string;
    }
  | {
      id: string;
      type: "mind_tree";
      title?: string;
      rootTitle: string;
      rootSubtitle?: string;
      branches: {
        title: string;
        badge?: string;
        items: string[];
      }[];
    }
  | {
      id: string;
      type: "journal_entry";
      title?: string;
      dateLabel: string;
      lines: {
        side: "D" | "C";
        accountCode: string;
        accountName: string;
        debitAmount?: string;
        creditAmount?: string;
      }[];
      libelle: string;
    }
  | {
      id: string;
      type: "bilan_map";
      title: string;
      leftHeader: string;
      rightHeader: string;
      leftRows: { codeTag?: string; label: string; amount: string }[];
      rightRows: { codeTag?: string; label: string; amount: string }[];
      balanceCheckNote?: string;
    }
  | {
      id: string;
      type: "mistake_xray";
      title?: string;
      trapLabel?: string;
      wrongWay: string;
      whyWrong: string;
      rightWay: string;
      whyRight: string;
    }
  | {
      id: string;
      type: "cheat_matrix";
      title: string;
      conditionHeader?: string;
      actionHeader?: string;
      codeHeader?: string;
      rows: {
        condition: string;
        action: string;
        codeOrRule: string;
      }[];
    };

export interface WorksheetData {
  theme: WorksheetThemeId;
  frameStyle: WorksheetFrameStyle;
  fontScale: WorksheetFontScale;
  moduleCode: string;
  moduleName: string;
  moduleNameAr: string;
  title: string;
  subtitle: string;
  roadmapText?: string;
  tag: string;
  showQr: boolean;
  qrUrl: string;
  footerNote: string;
  blocks: WorksheetBlock[];
}

export interface WorksheetThemePalette {
  id: WorksheetThemeId;
  label: string;
  frameBorder: string;
  primary: string;
  primaryDark: string;
  primarySoft: string;
  primaryBorder: string;
  secondary: string;
  secondarySoft: string;
  secondaryBorder: string;
  accent: string;
  accentSoft: string;
  accentBorder: string;
  accentText: string;
  logoGradientStart: string;
  logoGradientEnd: string;
}

export const WORKSHEET_THEMES: Record<WorksheetThemeId, WorksheetThemePalette> = {
  royal_emerald: {
    id: "royal_emerald",
    label: "أزرق ملكي وأخضر (هوية المنصة)",
    frameBorder: "#1D4ED8",
    primary: "#1D4ED8",
    primaryDark: "#1E3A8A",
    primarySoft: "#EFF6FF",
    primaryBorder: "#93C5FD",
    secondary: "#047857",
    secondarySoft: "#ECFDF5",
    secondaryBorder: "#6EE7B7",
    accent: "#D97706",
    accentSoft: "#FFFBEB",
    accentBorder: "#FCD34D",
    accentText: "#92400E",
    logoGradientStart: "#2563EB",
    logoGradientEnd: "#059669",
  },
  cobalt_gold: {
    id: "cobalt_gold",
    label: "كحلي وذهبي ناصع (تباين قوي للكاميرا)",
    frameBorder: "#0F172A",
    primary: "#1E3A8A",
    primaryDark: "#0F172A",
    primarySoft: "#F1F5F9",
    primaryBorder: "#94A3B8",
    secondary: "#B45309",
    secondarySoft: "#FEF3C7",
    secondaryBorder: "#F59E0B",
    accent: "#047857",
    accentSoft: "#ECFDF5",
    accentBorder: "#6EE7B7",
    accentText: "#065F46",
    logoGradientStart: "#0F172A",
    logoGradientEnd: "#D97706",
  },
  emerald_sky: {
    id: "emerald_sky",
    label: "أخضر زمردي وأزرق سماوي",
    frameBorder: "#047857",
    primary: "#047857",
    primaryDark: "#064E3B",
    primarySoft: "#ECFDF5",
    primaryBorder: "#6EE7B7",
    secondary: "#1D4ED8",
    secondarySoft: "#EFF6FF",
    secondaryBorder: "#93C5FD",
    accent: "#0284C7",
    accentSoft: "#F0F9FF",
    accentBorder: "#7DD3FC",
    accentText: "#075985",
    logoGradientStart: "#059669",
    logoGradientEnd: "#2563EB",
  },
  crimson_navy: {
    id: "crimson_navy",
    label: "أحمر مرجاني وكحلي (لتصحيح الفخاخ)",
    frameBorder: "#B91C1C",
    primary: "#DC2626",
    primaryDark: "#7F1D1D",
    primarySoft: "#FEF2F2",
    primaryBorder: "#FCA5A5",
    secondary: "#1E3A8A",
    secondarySoft: "#EFF6FF",
    secondaryBorder: "#93C5FD",
    accent: "#D97706",
    accentSoft: "#FFFBEB",
    accentBorder: "#FCD34D",
    accentText: "#92400E",
    logoGradientStart: "#DC2626",
    logoGradientEnd: "#1E3A8A",
  },
  cyber_blueprint: {
    id: "cyber_blueprint",
    label: "سايبر أزرق مستقبلي (2080 Blueprint)",
    frameBorder: "#0284C7",
    primary: "#0284C7",
    primaryDark: "#0C4A6E",
    primarySoft: "#F0F9FF",
    primaryBorder: "#7DD3FC",
    secondary: "#0D9488",
    secondarySoft: "#F0FDFA",
    secondaryBorder: "#5EEAD4",
    accent: "#4F46E5",
    accentSoft: "#EEF2FF",
    accentBorder: "#A5B4FC",
    accentText: "#3730A3",
    logoGradientStart: "#0284C7",
    logoGradientEnd: "#0D9488",
  },
  obsidian_gold: {
    id: "obsidian_gold",
    label: "أوبسيديان كربوني وذهبي (2080 Studio)",
    frameBorder: "#111827",
    primary: "#1F2937",
    primaryDark: "#09090B",
    primarySoft: "#F8FAFC",
    primaryBorder: "#94A3B8",
    secondary: "#D97706",
    secondarySoft: "#FFFBEB",
    secondaryBorder: "#FBBF24",
    accent: "#059669",
    accentSoft: "#ECFDF5",
    accentBorder: "#6EE7B7",
    accentText: "#065F46",
    logoGradientStart: "#111827",
    logoGradientEnd: "#D97706",
  },
};

export interface WorksheetPreset {
  id: string;
  label: string;
  data: WorksheetData;
}

export const WORKSHEET_PRESETS: WorksheetPreset[] = [
  {
    id: "bilan_video",
    label: "شرح درس البيلان (تشبيه + خطاطة + تطبيق)",
    data: {
      theme: "royal_emerald",
      frameStyle: "classic",
      fontScale: "video_large",
      moduleCode: "M104",
      moduleName: "Comptabilité générale 1",
      moduleNameAr: "المحاسبة العامة 1",
      title: "Le Bilan Comptable — الحصيلة المحاسبية",
      subtitle: "الفهم المبسط للأصول والخصوم والتوازن المحاسبي من الصفر",
      roadmapText: "1. التشبيه الواقعي ← 2. خطاطة البيلان ← 3. الفرق بين الجهتين ← 4. تطبيق بالقلم",
      tag: "ورقة شرح الفيديو #01",
      showQr: true,
      qrUrl: "https://gestion-bdarija.app/module/M104",
      footerNote: "@gestionbdarija · الشرح التفاعلي الكامل على المنصة",
      blocks: [
        {
          id: "blk-1",
          type: "analogy",
          title: "قبل ما نبداو: تخيلها فحياتك اليومية",
          realWorld: "بغيتي تشري دار بـ 300.000 DH: حطيتي 200.000 من جيبك و تسلفتي 100.000 من البانكة.",
          connection:
            "الدار (Actif = فين مشاو الفلوس) كتساوي بالضبط جيبك + البانكة (Passif = منين جاو الفلوس).",
        },
        {
          id: "blk-2",
          type: "flowchart",
          title: "مسار قراءة الحصيلة فـ 3 ثواني",
          direction: "horizontal",
          nodes: [
            { label: "1. المصادر (Passif)", sublabel: "راس المال + الديون" },
            { label: "2. الاستعمالات (Actif)", sublabel: "الممتلكات + السطوك" },
            { label: "3. التوازن", sublabel: "Actif = Passif" },
          ],
        },
        {
          id: "blk-3",
          type: "comparison",
          title: "الفرق بين الجهتين",
          leftTitle: "L'ACTIF (الأصول / فين مشاو)",
          leftItems: [
            "المحل، الماكينات، الطوموبيلات",
            "السلعة فـ السطوك (Marchandises)",
            "الفلوس فـ البانكة ولا الصندوق",
          ],
          rightTitle: "LE PASSIF (الخصوم / منين جاو)",
          rightItems: [
            "راس المال ديال الشركاء (Capital)",
            "الكريديات ديال البانكة (Emprunts)",
            "ديون الفورنيسور (Fournisseurs)",
          ],
        },
        {
          id: "blk-4",
          type: "practice",
          title: "تطبيق مباشر بالقلم (نحسبوه مجموعين)",
          prompt:
            "شركة عندها Capital = 200 000 DH و Emprunt = 80 000 DH، وشرات محل بـ 180 000 DH وسلعة بـ 60 000 DH. شحال خاص يبقى فـ البانكة؟",
          answerSpaceLines: 4,
          spaceStyle: "lined",
          solutionHint: "مجموع Passif = 280 000 DH",
        },
        {
          id: "blk-5",
          type: "callout",
          kind: "trap",
          title: "فخ الامتحان — رد البال!",
          text: "عمرك تحط دين الفورنيسور فـ Actif! الكريدي اللي عليك راه مصدر تمويل (Passif) ماشي من ممتلكاتك.",
        },
      ],
    },
  },
  {
    id: "t_account_invoice",
    label: "محاسبة: حساب T + سلسلة الفاتورة",
    data: {
      theme: "cobalt_gold",
      frameStyle: "classic",
      fontScale: "video_large",
      moduleCode: "M104",
      moduleName: "Comptabilité générale 1",
      moduleNameAr: "المحاسبة العامة 1",
      title: "La Facture & Le Compte en T — الفاتورة وحساب البنك",
      subtitle: "كيفاش نحسبو الصافي التجاري ونسجلوه فـ حساب T بلا غلط",
      roadmapText: "1. سلسلة الفاتورة ← 2. تسجيل حساب T ← 3. قاعدة الترتيب",
      tag: "تطبيق عملي #02",
      showQr: false,
      qrUrl: "https://gestion-bdarija.app/module/M104",
      footerNote: "@gestionbdarija · ورقة الشرح المباشر بالقلم",
      blocks: [
        {
          id: "blk-inv-1",
          type: "calc_cascade",
          title: "سلسلة حساب الفاتورة (كمل الفراغات فالشرح)",
          rows: [
            { label: "Montant Brut HT (المبلغ الخام)", operator: "", value: "100 000 DH" },
            { label: "Remise 10% (التخفيض التجاري)", operator: "-", value: "" },
            { label: "Net Commercial (الصافي التجاري)", operator: "=", value: "", isHighlight: true },
            { label: "TVA 20% (الضريبة)", operator: "+", value: "" },
            { label: "Net à Payer TTC (المجموع بالضريبة)", operator: "=", value: "", isHighlight: true },
          ],
        },
        {
          id: "blk-inv-2",
          type: "t_account",
          title: "تطبيق على حركة البنك (Compte en T)",
          accountCode: "5141",
          accountName: "Banque",
          debitLabel: "Débit (+ دخلات)",
          creditLabel: "Crédit (- خرجات)",
          debitItems: [
            { label: "Solde initial", amount: "150 000 DH" },
            { label: "Vente client", amount: "40 000 DH" },
          ],
          creditItems: [
            { label: "Achat fournisseur", amount: "" },
            { label: "Loyer du mois", amount: "8 000 DH" },
          ],
          footerNote: "Solde final = ...................... DH",
        },
        {
          id: "blk-inv-3",
          type: "callout",
          kind: "tip",
          title: "قاعدة الترتيب فالفاتورة",
          text: "ديما كنحسبو التخفيض التجاري (RRR) قبل التخفيض المالي (Escompte)، عاد كنزيدو TVA فالآخر.",
        },
      ],
    },
  },
  {
    id: "reels_quiz_hook",
    label: "فيديو سريع / Reels (سؤال خطاف + خطاطة)",
    data: {
      theme: "crimson_navy",
      frameStyle: "classic",
      fontScale: "video_large",
      moduleCode: "M106",
      moduleName: "Marketing",
      moduleNameAr: "التسويق",
      title: "المزيج التسويقي 4P فـ 60 ثانية",
      subtitle: "اختبر راسك قبل ما نشرحو القاعدة بالدارجة",
      roadmapText: "1. سؤال 3 ثواني ← 2. خطاطة 4P ← 3. مصطلحات الامتحان",
      tag: "كبسولة فيديو سريع",
      showQr: true,
      qrUrl: "https://gestion-bdarija.app/module/M106",
      footerNote: "@gestionbdarija · التسويق بالدارجة",
      blocks: [
        {
          id: "blk-qh-1",
          type: "quiz_hook",
          title: "تحدي 3 ثواني — جاوب قبل ما نكملو!",
          question:
            "إيلا شركة نقصات الثمن باش تنافس فالسوق، واش هاد القرار كيدخل فـ Promotion ولا Prix؟",
          options: [
            "كيتسمى Promotion حيت فيه تخفيض",
            "كيتسمى Prix (استراتيجية التسعير)",
            "كيتسمى Place (التوزيع)",
          ],
          correctIndex: null,
          revealNote: "جاوب فذهنك وشوف التصحيح فالشرح التحت 👇",
        },
        {
          id: "blk-qh-2",
          type: "flowchart",
          title: "المزيج التسويقي الكامل (4P)",
          direction: "horizontal",
          nodes: [
            { label: "Produit", sublabel: "المنتج والجودة" },
            { label: "Prix", sublabel: "الثمن والتخفيض" },
            { label: "Place", sublabel: "نقط البيع" },
            { label: "Promotion", sublabel: "الإشهار والتواصل" },
          ],
        },
        {
          id: "blk-qh-3",
          type: "vocab",
          title: "مصطلحات خاصك تعقل عليها",
          items: [
            { fr: "Cible (Target)", ar: "الفئة المستهدفة" },
            { fr: "Positionnement", ar: "التموقع فذهن المستهلك" },
            { fr: "Part de marché", ar: "الحصة من السوق" },
            { fr: "Fidélisation", ar: "الحفاظ على وفاء الزبناء" },
          ],
        },
      ],
    },
  },
  {
    id: "bilan_2080_xray",
    label: "2080: تشريح القيد + خريطة الميزانية + كاشف الفخ",
    data: {
      theme: "cyber_blueprint",
      frameStyle: "blueprint_2080",
      fontScale: "balanced",
      moduleCode: "M104",
      moduleName: "Comptabilité générale 1",
      moduleNameAr: "المحاسبة العامة 1",
      title: "تشريح القيد اليومي وخريطة الميزانية (2080)",
      subtitle: "كيفاش تفكك أي عملية شراء وتدوزها من اليومية للبيلان بلا شك",
      roadmapText: "1. تشريح العملية بالأشعة ← 2. القيد اليومي ← 3. خريطة البيلان ← 4. كاشف الفخ",
      tag: "نظام 2080 البصري",
      showQr: true,
      qrUrl: "https://gestion-bdarija.app/module/M104",
      footerNote: "@gestionbdarija · سلسلة الفهم الكامل بلا حفظ",
      blocks: [
        {
          id: "blk-2080-1",
          type: "xray_anatomy",
          title: "تشريح العملية بالأشعة (X-Ray)",
          expression: "Achat d'un PC 12 000 DH HT (TVA 20%) par Chèque",
          expressionDir: "ltr",
          tokens: [
            {
              token: "PC = Matériel Info (2355)",
              role: "الأصل الثابت (Cl.2)",
              meaning: "ممتلكات غاتبقى أكثر من عام → كتسجل بالثمن HT",
              color: "primary",
            },
            {
              token: "TVA 20% = 2 400 DH",
              role: "ضريبة مسترجعة (34551)",
              meaning: "حيت شريتي Immobilisation، الدولة كترجعها ليك",
              color: "accent",
            },
            {
              token: "Chèque = Banque (5141)",
              role: "وسيلة الأداء (Crédit)",
              meaning: "الفلوس خرجات TTC من البنك (14 400 DH)",
              color: "secondary",
            },
          ],
          takeaway: "القاعدة الذهبية: الكريدي ديال البنك ديما كياخد المجموع TTC (الأصل + الضريبة).",
        },
        {
          id: "blk-2080-2",
          type: "journal_entry",
          title: "التسجيل فـ اليومية (Livre-Journal Marocain)",
          dateLabel: "15/03/2026",
          lines: [
            {
              side: "D",
              accountCode: "2355",
              accountName: "Matériel informatique",
              debitAmount: "12 000,00",
            },
            {
              side: "D",
              accountCode: "34551",
              accountName: "État TVA récupérable sur immob.",
              debitAmount: "2 400,00",
            },
            {
              side: "C",
              accountCode: "5141",
              accountName: "Banques",
              creditAmount: "",
            },
          ],
          libelle: "Facture n°402 — Acquisition PC réglée par chèque bancaire",
        },
        {
          id: "blk-2080-3",
          type: "bilan_map",
          title: "خريطة التوازن فـ البيلان (ACTIF vs PASSIF)",
          leftHeader: "ACTIF (الاستعمالات / الممتلكات)",
          rightHeader: "PASSIF (المصادر / التمويل)",
          leftRows: [
            { codeTag: "Cl.2", label: "Actif Immobilisé (Matériel, Local)", amount: "180 000 DH" },
            { codeTag: "Cl.3", label: "Actif Circulant (Stocks, Clients)", amount: "65 000 DH" },
            { codeTag: "Cl.5", label: "Trésorerie - Actif (Banque, Caisse)", amount: "" },
          ],
          rightRows: [
            { codeTag: "Cl.1", label: "Financement Permanent (Capital + Emprunt)", amount: "220 000 DH" },
            { codeTag: "Cl.4", label: "Passif Circulant (Fournisseurs, État)", amount: "55 000 DH" },
            { codeTag: "55", label: "Trésorerie - Passif (Crédits trésorerie)", amount: "0 DH" },
          ],
          balanceCheckNote: "شرط التوازن: Σ ACTIF (............ DH) = Σ PASSIF (275 000 DH)",
        },
        {
          id: "blk-2080-4",
          type: "mistake_xray",
          title: "كاشف الخطأ القاتل فـ الامتحان",
          trapLabel: "TVA على Immobilisation",
          wrongWay: "تحسب TVA فـ حساب 34552 (Charges) ولا تنسى ما تجمعهاش مع HT فـ البنك.",
          whyWrong: "الحاسوب ماشي سلعة كتتباع، راه أصل ثابت (Cl.2) خاصو حساب 34551 ديال Immobilisations.",
          rightWay: "استعمل 34551 للـ Immobilisations وخلّص البنك بالمجموع TTC.",
          whyRight: "الأصل كيدخل فـ البيلان بالثمن HT والبنك كيخرج منو المبلغ كامل TTC باش يتوازن القيد.",
        },
      ],
    },
  },
  {
    id: "tva_2080_matrix",
    label: "2080: خريطة ذهنية + مصفوفة القرار السريع (TVA)",
    data: {
      theme: "obsidian_gold",
      frameStyle: "blueprint_2080",
      fontScale: "balanced",
      moduleCode: "M204",
      moduleName: "Fiscalité de l'entreprise",
      moduleNameAr: "جباية المقاولة",
      title: "خريطة TVA ومصفوفة القرار السريع",
      subtitle: "كيفاش تحدد نوع الضريبة والحساب المناسب فـ أقل من 5 ثواني",
      roadmapText: "1. الخريطة الذهنية ← 2. مصفوفة القرار ← 3. سلسلة الحساب ← 4. كاشف الفخ",
      tag: "خريطة ذهنية 2080",
      showQr: true,
      qrUrl: "https://gestion-bdarija.app/module/M204",
      footerNote: "@gestionbdarija · الجباية بأسلوب بصري مبسط",
      blocks: [
        {
          id: "blk-tva-1",
          type: "mind_tree",
          title: "الخريطة الذهنية للـ TVA المغربية",
          rootTitle: "TVA (الضريبة على القيمة المضافة)",
          rootSubtitle: "الشركة غير وسيط: كتجمعها من الزبون وكتنقص منها اللي خلصات",
          branches: [
            {
              title: "TVA Facturée (4455)",
              badge: "فـ المبيعات (+)",
              items: ["كتجمعها الشركة من الكليان", "كتسجل فـ Crédit (دين للدولة)"],
            },
            {
              title: "TVA Récupérable (3455)",
              badge: "فـ المشتريات (-)",
              items: ["34551 على Immobilisations", "34552 على Charges والسلعة"],
            },
            {
              title: "TVA Due (4456)",
              badge: "الصافي للدولة",
              items: ["Facturée - Récupérable", "إيلا سالبة = Crédit de TVA (3456)"],
            },
          ],
        },
        {
          id: "blk-tva-2",
          type: "cheat_matrix",
          title: "مصفوفة القرار السريع (IF → THEN)",
          conditionHeader: "إلى لقيتي فـ التمرين",
          actionHeader: "دير هاد الخطوة مباشرة",
          codeHeader: "رقم الحساب / القاعدة",
          rows: [
            {
              condition: "شراء سيارة سياحية (Voiture de tourisme)",
              action: "الضريبة غير مسترجعة (TVA Non Récupérable)",
              codeOrRule: "تسجل بـ TTC فـ 2340",
            },
            {
              condition: "أداء نقدي (Espèces) أكثر من 5.000 DH TTC في اليوم",
              action: "استرجاع TVA محدود فـ سقف 5.000 DH فقط",
              codeOrRule: "سقف القانون الجبائي",
            },
            {
              condition: "TVA Récupérable أكبر من TVA Facturée",
              action: "الشركة ما كتخلص والو، كيبقى ليها رصيد للشهر الجاي",
              codeOrRule: "Crédit TVA (3456)",
            },
          ],
        },
        {
          id: "blk-tva-3",
          type: "calc_cascade",
          title: "سلسلة حساب تصريح TVA (الشهر الحالي)",
          rows: [
            { label: "TVA Facturée sur Ventes (20%)", operator: "+", value: "48 000 DH" },
            { label: "TVA Récupérable sur Immobilisations", operator: "-", value: "" },
            { label: "TVA Récupérable sur Charges", operator: "-", value: "14 000 DH" },
            { label: "Crédit de TVA du mois précédent", operator: "-", value: "2 000 DH" },
            { label: "TVA Due à payer à l'État", operator: "=", value: "", isHighlight: true },
          ],
        },
      ],
    },
  },
];

// A4 exact pixel dimensions at 96 DPI (210mm x 297mm)
export const A4_PAGE_WIDTH_PX = 794;
export const A4_PAGE_HEIGHT_PX = 1123;
const PAGE_OUTER_PADDING_PX = 22;
const FRAME_INNER_PADDING_PX = 16;
const FRAME_BORDER_PX = 3;
const INNER_BODY_WIDTH_PX =
  A4_PAGE_WIDTH_PX - (PAGE_OUTER_PADDING_PX + FRAME_INNER_PADDING_PX + FRAME_BORDER_PX) * 2;
const INNER_FRAME_HEIGHT_PX = A4_PAGE_HEIGHT_PX - PAGE_OUTER_PADDING_PX * 2;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatText(value: string): string {
  return escapeHtml(value).replace(/\r?\n/g, "<br />");
}

function isLatinText(value: string): boolean {
  const arabicChars = (value.match(/[\u0600-\u06FF]/g) || []).length;
  const latinChars = (value.match(/[A-Za-z]/g) || []).length;
  return latinChars > arabicChars;
}

export function createWorksheetBlockId(): string {
  return `blk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

interface ScaleMetrics {
  titleSize: number;
  subtitleSize: number;
  blockTitleSize: number;
  bodySize: number;
  equationSize: number;
  smallSize: number;
  cellPadY: number;
  blockGap: number;
  lineRowHeight: number;
}

function getScaleMetrics(fontScale: WorksheetFontScale): ScaleMetrics {
  if (fontScale === "video_large") {
    return {
      titleSize: 22,
      subtitleSize: 13.5,
      blockTitleSize: 14,
      bodySize: 13.5,
      equationSize: 16,
      smallSize: 11.5,
      cellPadY: 9,
      blockGap: 12,
      lineRowHeight: 30,
    };
  }
  return {
    titleSize: 19,
    subtitleSize: 12.5,
    blockTitleSize: 13,
    bodySize: 12,
    equationSize: 14,
    smallSize: 10.5,
    cellPadY: 7,
    blockGap: 9,
    lineRowHeight: 24,
  };
}

function renderLogoSvg(palette: WorksheetThemePalette, sizePx: number): string {
  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="${sizePx}" height="${sizePx}" viewBox="0 0 120 120" style="display:block;flex-shrink:0;">
      <defs>
        <linearGradient id="gbSheetGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${palette.logoGradientStart}" />
          <stop offset="100%" stop-color="${palette.logoGradientEnd}" />
        </linearGradient>
      </defs>
      <rect width="120" height="120" rx="24" fill="url(#gbSheetGrad)" />
      <rect x="6" y="6" width="108" height="108" rx="19" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="2.5" />
      <text x="60" y="75" font-family="Cairo, Arial, Helvetica, sans-serif" font-size="54" font-weight="900" fill="#ffffff" text-anchor="middle" letter-spacing="-2">GB</text>
    </svg>
  `;
}

function renderFirstPageHeaderHtml(
  data: WorksheetData,
  palette: WorksheetThemePalette,
  m: ScaleMetrics
): string {
  const titleDir = isLatinText(data.title) ? "ltr" : "rtl";
  const is2080 = data.frameStyle === "blueprint_2080";
  const roadmap = (data.roadmapText || "").trim();

  return `
    <div style="border: 2px solid ${
      is2080 ? palette.primaryDark : palette.primaryBorder
    }; border-radius: 12px; background-color: ${
    is2080 ? "#FFFFFF" : palette.primarySoft
  }; padding: 0; margin-bottom: ${m.blockGap}px; overflow: hidden;">
      ${
        is2080
          ? `<div style="background-color: ${palette.primaryDark}; color: #FFFFFF; padding: 5px 14px;">
              <table dir="rtl" style="width: 100%; border-collapse: collapse; table-layout: fixed;">
                <tr>
                  <td dir="ltr" style="text-align: left; font-family: 'IBM Plex Mono', monospace; font-size: 9.5px; font-weight: 700; color: #E2E8F0; letter-spacing: 0.6px; line-height: 1.3;">
                    GESTION BDARIJA · WORKSHEET 2080 · ${escapeHtml(data.moduleCode || "M104")}
                  </td>
                  <td style="text-align: right; font-size: 10px; font-weight: 800; color: #FDE68A; line-height: 1.3;">
                    ورقة الفهم البصري المباشر
                  </td>
                </tr>
              </table>
            </div>`
          : ""
      }
      <div style="padding: 12px 15px;">
        <table dir="rtl" style="width: 100%; border-collapse: collapse; table-layout: fixed;">
          <tr>
            <td style="width: 78px; vertical-align: middle; padding-left: 14px;">
              ${renderLogoSvg(palette, 64)}
            </td>
            <td style="vertical-align: middle; text-align: right;">
              <div style="margin-bottom: 5px; line-height: 1.35;">
                <span dir="ltr" style="display: inline-block; font-size: 16px; font-weight: 900; color: ${palette.primaryDark}; letter-spacing: -0.2px; vertical-align: middle; line-height: 1.25;">
                  Gestion <span style="color: ${palette.secondary};">Bdarija</span>
                </span>
                <span style="margin: 0 7px; color: #94A3B8; font-weight: 700;">|</span>
                <span dir="ltr" style="display: inline-block; background-color: ${palette.primary}; color: #FFFFFF; font-family: 'IBM Plex Mono', monospace; font-size: 12px; font-weight: 700; padding: 3px 9px; line-height: 1.25; border-radius: 6px; vertical-align: middle;">
                  ${escapeHtml(data.moduleCode || "M104")}
                </span>
                ${
                  data.moduleName || data.moduleNameAr
                    ? `<span style="font-size: 12.5px; font-weight: 800; color: #0F172A; margin-right: 6px; vertical-align: middle;">
                        ${escapeHtml(data.moduleNameAr || data.moduleName)}
                      </span>`
                    : ""
                }
              </div>
              <div dir="${titleDir}" style="font-size: ${m.titleSize}px; font-weight: 900; line-height: 1.32; color: #0F172A; text-align: right; word-break: break-word; overflow-wrap: anywhere;">
                ${escapeHtml(data.title || "عنوان ورقة الشرح")}
              </div>
              ${
                data.subtitle
                  ? `<div dir="rtl" style="font-size: ${m.subtitleSize}px; font-weight: 600; line-height: 1.55; color: #334155; margin-top: 4px; word-break: break-word; overflow-wrap: anywhere;">
                      ${formatText(data.subtitle)}
                    </div>`
                  : ""
              }
            </td>
            ${
              data.tag.trim()
                ? `<td style="width: 128px; vertical-align: top; text-align: left;">
                    <div style="display: inline-block; background-color: ${
                      is2080 ? palette.secondarySoft : "#FFFFFF"
                    }; border: 2px solid ${palette.secondaryBorder}; color: ${palette.secondary}; border-radius: 8px; padding: 6px 10px; font-size: 11px; font-weight: 900; text-align: center; line-height: 1.35; word-break: break-word;">
                      ${escapeHtml(data.tag)}
                    </div>
                    ${
                      data.moduleName && data.moduleNameAr
                        ? `<div dir="ltr" style="margin-top: 6px; font-size: 10px; font-weight: 700; color: #475569; text-align: left; word-break: break-word; line-height: 1.35;">
                            ${escapeHtml(data.moduleName)}
                          </div>`
                        : ""
                    }
                  </td>`
                : ""
            }
          </tr>
        </table>
        ${
          roadmap
            ? `<div dir="rtl" style="margin-top: 10px; border-radius: 8px; background-color: ${palette.primarySoft}; border: 1.5px solid ${palette.primaryBorder}; padding: 6px 11px; font-size: ${m.smallSize}px; font-weight: 800; line-height: 1.45; color: ${palette.primaryDark}; text-align: right; word-break: break-word; overflow-wrap: anywhere;">
                <span style="color: ${palette.secondary}; font-weight: 900; margin-left: 6px;">مسار الشرح:</span>${escapeHtml(roadmap)}
              </div>`
            : ""
        }
      </div>
    </div>
  `;
}

function renderContinuationHeaderHtml(
  data: WorksheetData,
  palette: WorksheetThemePalette,
  pageNumber: number
): string {
  const is2080 = data.frameStyle === "blueprint_2080";
  return `
    <div style="border: 1.5px solid ${
      is2080 ? palette.primaryDark : palette.primaryBorder
    }; border-radius: 10px; background-color: ${
    is2080 ? "#FFFFFF" : palette.primarySoft
  }; padding: 9px 14px; margin-bottom: 11px; overflow: hidden;">
      <table dir="rtl" style="width: 100%; border-collapse: collapse; table-layout: fixed;">
        <tr>
          <td style="width: 42px; vertical-align: middle; padding-left: 10px;">
            ${renderLogoSvg(palette, 32)}
          </td>
          <td style="vertical-align: middle; text-align: right;">
            <span dir="ltr" style="font-size: 12.5px; font-weight: 900; color: ${palette.primaryDark};">Gestion Bdarija</span>
            <span style="margin: 0 6px; color: #94A3B8;">·</span>
            <span dir="ltr" style="font-family: 'IBM Plex Mono', monospace; font-size: 11.5px; font-weight: 700; color: ${palette.primary};">${escapeHtml(
              data.moduleCode
            )}</span>
            <span style="margin: 0 6px; color: #94A3B8;">·</span>
            <span style="font-size: 12.5px; font-weight: 800; color: #0F172A;">${escapeHtml(
              data.title
            )}</span>
          </td>
          <td style="width: 105px; vertical-align: middle; text-align: left; font-size: 11px; font-weight: 800; color: ${palette.secondary};">
            تابع · صفحة ${pageNumber}
          </td>
        </tr>
      </table>
    </div>
  `;
}

function renderFooterHtml(
  data: WorksheetData,
  palette: WorksheetThemePalette,
  qrDataUrl: string,
  pageNumber: number,
  totalPages: number
): string {
  const showQrOnPage = data.showQr && qrDataUrl && pageNumber === totalPages;
  return `
    <div style="border-top: 2px solid ${palette.primaryBorder}; padding-top: 9px;">
      <table dir="rtl" style="width: 100%; border-collapse: collapse; table-layout: fixed;">
        <tr>
          <td style="vertical-align: middle; text-align: right;">
            <div style="font-size: 11.5px; font-weight: 800; line-height: 1.35; color: ${palette.primaryDark}; word-break: break-word;">
              ${escapeHtml(data.footerNote || "@gestionbdarija · Gestion Bdarija")}
            </div>
            <div style="font-size: 10.5px; font-weight: 700; line-height: 1.35; color: #64748B; margin-top: 2px;">
              <span dir="ltr" style="font-family: 'IBM Plex Mono', monospace; color: ${palette.primary};">${escapeHtml(
                data.moduleCode
              )}</span>
              ${
                data.moduleNameAr
                  ? `<span> · ${escapeHtml(data.moduleNameAr)}</span>`
                  : ""
              }
            </div>
          </td>
          <td style="width: ${showQrOnPage ? "175px" : "115px"}; vertical-align: middle; text-align: left;">
            <table dir="ltr" style="border-collapse: collapse; margin-right: auto;">
              <tr>
                <td style="vertical-align: middle; padding-right: ${showQrOnPage ? "10px" : "0"};">
                  <div style="display: inline-block; background-color: ${palette.primarySoft}; border: 1.5px solid ${palette.primaryBorder}; border-radius: 6px; padding: 5px 10px; line-height: 1.25; font-family: 'IBM Plex Mono', monospace; font-size: 11px; font-weight: 700; color: ${palette.primaryDark};">
                    ${pageNumber} / ${totalPages}
                  </div>
                </td>
                ${
                  showQrOnPage
                    ? `<td style="vertical-align: middle;">
                        <div style="border: 1.5px solid ${palette.primaryBorder}; border-radius: 6px; padding: 3px; background-color: #FFFFFF;">
                          <img src="${qrDataUrl}" alt="QR" style="width: 44px; height: 44px; display: block;" />
                        </div>
                      </td>`
                    : ""
                }
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </div>
  `;
}

function renderBlockHtml(
  block: WorksheetBlock,
  palette: WorksheetThemePalette,
  m: ScaleMetrics
): string {
  const wrapStyle = "word-break: break-word; overflow-wrap: anywhere; max-width: 100%;";

  if (block.type === "concept") {
    return `
      <div style="border: 2px solid ${palette.primaryBorder}; border-radius: 10px; background-color: #FFFFFF; overflow: hidden;">
        ${
          block.title
            ? `<div style="background-color: ${palette.primary}; color: #FFFFFF; padding: 7px 14px; font-size: ${m.blockTitleSize}px; font-weight: 900; text-align: right; ${wrapStyle}">
                ${escapeHtml(block.title)}
              </div>`
            : ""
        }
        <div style="padding: 11px 14px;">
          ${
            block.fr
              ? `<div dir="ltr" style="font-size: ${m.bodySize - 0.5}px; font-weight: 800; line-height: 1.55; color: ${palette.primaryDark}; text-align: left; background-color: ${palette.primarySoft}; border-radius: 7px; padding: 7px 11px; margin-bottom: 8px; ${wrapStyle}">
                  ${formatText(block.fr)}
                </div>`
              : ""
          }
          <div dir="rtl" style="font-size: ${m.bodySize}px; font-weight: 600; line-height: 1.75; color: #0F172A; text-align: right; ${wrapStyle}">
            ${formatText(block.darija || "")}
          </div>
        </div>
      </div>
    `;
  }

  if (block.type === "formula") {
    return `
      <div style="border: 2px solid ${palette.secondaryBorder}; border-radius: 10px; background-color: #FFFFFF; overflow: hidden;">
        <table dir="rtl" style="width: 100%; border-collapse: collapse; background-color: ${palette.secondarySoft}; border-bottom: 1.5px solid ${palette.secondaryBorder};">
          <tr>
            <td style="padding: 7px 14px; text-align: right; font-size: ${m.blockTitleSize}px; font-weight: 900; color: ${palette.secondary}; ${wrapStyle}">
              ${escapeHtml(block.title || "القاعدة الأساسية")}
            </td>
            <td dir="ltr" style="width: 90px; padding: 7px 14px; text-align: left; font-family: 'IBM Plex Mono', monospace; font-size: 10.5px; font-weight: 700; color: ${palette.secondary};">
              FORMULE
            </td>
          </tr>
        </table>
        <div style="padding: 11px 14px;">
          <div dir="ltr" style="font-family: 'IBM Plex Mono', monospace; font-size: ${m.equationSize}px; font-weight: 700; color: #FFFFFF; background-color: ${palette.secondary}; border-radius: 8px; padding: 10px 14px; text-align: center; line-height: 1.45; ${wrapStyle}">
            ${escapeHtml(block.equation || "")}
          </div>
          ${
            block.note
              ? `<div dir="rtl" style="font-size: ${m.bodySize - 1}px; font-weight: 700; line-height: 1.65; color: #334155; margin-top: 7px; text-align: right; ${wrapStyle}">
                  ${formatText(block.note)}
                </div>`
              : ""
          }
        </div>
      </div>
    `;
  }

  if (block.type === "steps") {
    const items = block.items.length > 0 ? block.items : ["الخطوة الأولى"];
    const rows = items
      .map(
        (item, idx) => `
        <tr style="background-color: ${idx % 2 === 0 ? "#FFFFFF" : "#F8FAFC"};">
          <td style="width: 40px; padding: ${m.cellPadY}px 10px ${m.cellPadY}px 4px; vertical-align: top; text-align: center; border-bottom: ${
            idx === items.length - 1 ? "none" : "1px solid #E2E8F0"
          };">
            <div dir="ltr" style="display: table; width: 24px; height: 24px; margin: 1px auto 0; border-radius: 6px; background-color: ${palette.primary}; color: #FFFFFF; font-family: 'IBM Plex Mono', monospace; font-size: 12px; font-weight: 700; text-align: center;">
              <span style="display: table-cell; vertical-align: middle; text-align: center; line-height: 1.1;">${idx + 1}</span>
            </div>
          </td>
          <td style="padding: ${m.cellPadY}px 6px ${m.cellPadY}px 14px; vertical-align: middle; font-size: ${m.bodySize}px; font-weight: 600; line-height: 1.68; color: #0F172A; text-align: right; border-bottom: ${
            idx === items.length - 1 ? "none" : "1px solid #E2E8F0"
          }; ${wrapStyle}">
            ${formatText(item)}
          </td>
        </tr>
      `
      )
      .join("");

    return `
      <div style="border: 2px solid ${palette.primaryBorder}; border-radius: 10px; background-color: #FFFFFF; overflow: hidden;">
        <div style="background-color: ${palette.primarySoft}; border-bottom: 1.5px solid ${palette.primaryBorder}; padding: 8px 14px; font-size: ${m.blockTitleSize}px; font-weight: 900; color: ${palette.primaryDark}; text-align: right; ${wrapStyle}">
          ${escapeHtml(block.title || "خطوات الشرح")}
        </div>
        <table dir="rtl" style="width: 100%; border-collapse: collapse; table-layout: fixed;">
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  }

  if (block.type === "table") {
    const dir = block.dir === "rtl" ? "rtl" : "ltr";
    const textAlign = dir === "rtl" ? "right" : "left";
    const colCount = Math.max(1, block.headers.length);
    const colWidth = `${(100 / colCount).toFixed(2)}%`;

    return `
      <div style="border: 2px solid ${palette.primaryBorder}; border-radius: 10px; background-color: #FFFFFF; overflow: hidden;">
        ${
          block.title
            ? `<div dir="rtl" style="background-color: ${palette.primarySoft}; border-bottom: 1.5px solid ${palette.primaryBorder}; padding: 8px 14px; font-size: ${m.blockTitleSize}px; font-weight: 900; color: ${palette.primaryDark}; text-align: right; ${wrapStyle}">
                ${escapeHtml(block.title)}
              </div>`
            : ""
        }
        <table dir="${dir}" style="width: 100%; border-collapse: collapse; table-layout: fixed; font-size: ${m.bodySize - 0.5}px; font-variant-numeric: tabular-nums;">
          <thead>
            <tr style="background-color: ${palette.primaryDark}; color: #FFFFFF;">
              ${block.headers
                .map(
                  (h, i) => `
                  <th style="width: ${colWidth}; padding: ${m.cellPadY + 1}px 10px; font-weight: 800; text-align: ${textAlign}; border-left: ${
                    dir === "ltr" && i > 0 ? "1px solid rgba(255,255,255,0.22)" : "none"
                  }; border-right: ${
                    dir === "rtl" && i > 0 ? "1px solid rgba(255,255,255,0.22)" : "none"
                  }; ${wrapStyle}">
                    ${escapeHtml(h)}
                  </th>`
                )
                .join("")}
            </tr>
          </thead>
          <tbody>
            ${block.rows
              .map((row, rIdx) => {
                const isLastRow = rIdx === block.rows.length - 1;
                return `
                  <tr style="background-color: ${rIdx % 2 === 0 ? "#FFFFFF" : "#F8FAFC"};">
                    ${block.headers
                      .map((_, cIdx) => {
                        const cellVal = row[cIdx] ?? "";
                        const isEmptyFill = cellVal.trim() === "";
                        return `
                          <td style="width: ${colWidth}; min-height: 28px; padding: ${
                          isEmptyFill ? m.cellPadY + 4 : m.cellPadY
                        }px 10px; color: #0F172A; font-weight: 700; text-align: ${textAlign}; border-top: 1px solid #CBD5E1; border-left: ${
                          dir === "ltr" && cIdx > 0 ? "1px solid #CBD5E1" : "none"
                        }; border-right: ${
                          dir === "rtl" && cIdx > 0 ? "1px solid #CBD5E1" : "none"
                        }; ${isLastRow ? "" : ""} ${wrapStyle}">
                            ${isEmptyFill ? "&nbsp;" : formatText(cellVal)}
                          </td>`;
                      })
                      .join("")}
                  </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  if (block.type === "comparison") {
    return `
      <div style="border: 2px solid ${palette.primaryBorder}; border-radius: 10px; background-color: #FFFFFF; overflow: hidden;">
        ${
          block.title
            ? `<div style="background-color: #F8FAFC; border-bottom: 1.5px solid #CBD5E1; padding: 7px 14px; font-size: ${m.blockTitleSize}px; font-weight: 900; color: #0F172A; text-align: right; ${wrapStyle}">
                ${escapeHtml(block.title)}
              </div>`
            : ""
        }
        <table dir="rtl" style="width: 100%; border-collapse: collapse; table-layout: fixed;">
          <thead>
            <tr>
              <th style="width: 50%; background-color: ${palette.secondary}; color: #FFFFFF; padding: 8px 12px; font-size: ${m.bodySize}px; font-weight: 900; text-align: right; border-left: 2px solid #FFFFFF; ${wrapStyle}">
                ${escapeHtml(block.leftTitle)}
              </th>
              <th style="width: 50%; background-color: ${palette.primary}; color: #FFFFFF; padding: 8px 12px; font-size: ${m.bodySize}px; font-weight: 900; text-align: right; ${wrapStyle}">
                ${escapeHtml(block.rightTitle)}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="width: 50%; vertical-align: top; padding: 10px 12px; background-color: ${palette.secondarySoft}; border-left: 1.5px solid #CBD5E1; text-align: right;">
                ${block.leftItems
                  .map(
                    (item) =>
                      `<div style="font-size: ${m.bodySize - 0.5}px; font-weight: 700; line-height: 1.68; color: #0F172A; margin-bottom: 5px; ${wrapStyle}">• ${formatText(
                        item
                      )}</div>`
                  )
                  .join("")}
              </td>
              <td style="width: 50%; vertical-align: top; padding: 10px 12px; background-color: ${palette.primarySoft}; text-align: right;">
                ${block.rightItems
                  .map(
                    (item) =>
                      `<div style="font-size: ${m.bodySize - 0.5}px; font-weight: 700; line-height: 1.68; color: #0F172A; margin-bottom: 5px; ${wrapStyle}">• ${formatText(
                        item
                      )}</div>`
                  )
                  .join("")}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    `;
  }

  if (block.type === "practice") {
    const lineCount = Math.max(2, Math.min(14, Number(block.answerSpaceLines) || 5));
    const spaceHeight = lineCount * m.lineRowHeight;
    let writingAreaHtml = "";

    if (block.spaceStyle === "lined") {
      const linesHtml = Array.from({ length: lineCount })
        .map(
          () =>
            `<div style="height: ${m.lineRowHeight}px; border-bottom: 1.5px dashed #94A3B8; width: 100%;"></div>`
        )
        .join("");
      writingAreaHtml = `<div style="padding: 4px 14px 12px;">${linesHtml}</div>`;
    } else if (block.spaceStyle === "grid") {
      writingAreaHtml = `
        <div style="margin: 8px 14px 12px; height: ${spaceHeight}px; border: 1.5px solid #CBD5E1; border-radius: 6px; background-color: #FFFFFF; background-image: linear-gradient(to right, #E2E8F0 1px, transparent 1px), linear-gradient(to bottom, #E2E8F0 1px, transparent 1px); background-size: 22px 22px;"></div>
      `;
    } else {
      writingAreaHtml = `
        <div style="margin: 8px 14px 12px; height: ${spaceHeight}px; border: 1.5px dashed #94A3B8; border-radius: 6px; background-color: #FFFFFF;"></div>
      `;
    }

    return `
      <div style="border: 2px solid ${palette.primaryDark}; border-radius: 10px; background-color: #FFFFFF; overflow: hidden;">
        <table dir="rtl" style="width: 100%; border-collapse: collapse; background-color: ${palette.primaryDark}; color: #FFFFFF;">
          <tr>
            <td style="padding: 8px 14px; text-align: right; font-size: ${m.blockTitleSize}px; font-weight: 900; ${wrapStyle}">
              ${escapeHtml(block.title || "تطبيق مباشر بالقلم")}
            </td>
            <td style="width: 120px; padding: 8px 14px; text-align: left; font-size: 10.5px; font-weight: 800; color: #FDE68A;">
              مساحة الشرح
            </td>
          </tr>
        </table>
        <div style="padding: 10px 14px 4px; background-color: #F8FAFC; border-bottom: 1px solid #E2E8F0;">
          <div dir="rtl" style="font-size: ${m.bodySize}px; font-weight: 700; line-height: 1.68; color: #0F172A; text-align: right; ${wrapStyle}">
            ${formatText(block.prompt || "")}
          </div>
          ${
            block.solutionHint
              ? `<div dir="rtl" style="margin-top: 5px; font-size: ${m.smallSize}px; font-weight: 700; color: ${palette.secondary}; text-align: right; ${wrapStyle}">
                  تلميح: ${formatText(block.solutionHint)}
                </div>`
              : ""
          }
        </div>
        ${writingAreaHtml}
      </div>
    `;
  }

  if (block.type === "callout") {
    const isTrap = block.kind === "trap";
    const bg = isTrap ? "#FEF2F2" : palette.accentSoft;
    const border = isTrap ? "#EF4444" : palette.accent;
    const badgeBg = isTrap ? "#DC2626" : palette.accent;
    const textColor = isTrap ? "#7F1D1D" : palette.accentText;

    return `
      <div style="border: 2px solid ${border}; border-radius: 10px; background-color: ${bg}; padding: 10px 14px; overflow: hidden;">
        <table dir="rtl" style="width: 100%; border-collapse: collapse; table-layout: fixed;">
          <tr>
            <td style="width: 34px; vertical-align: top; padding-left: 10px;">
              <div dir="ltr" style="display: table; width: 26px; height: 26px; border-radius: 7px; background-color: ${badgeBg}; color: #FFFFFF; font-family: 'IBM Plex Mono', monospace; font-size: 14px; font-weight: 900; text-align: center;">
                <span style="display: table-cell; vertical-align: middle; text-align: center; line-height: 1.1;">${isTrap ? "!" : "★"}</span>
              </div>
            </td>
            <td style="vertical-align: middle; text-align: right;">
              <div style="font-size: ${m.blockTitleSize}px; font-weight: 900; color: ${badgeBg}; margin-bottom: 3px; ${wrapStyle}">
                ${escapeHtml(block.title || (isTrap ? "فخ شائع في الامتحان" : "نصيحة مهمة"))}
              </div>
              <div style="font-size: ${m.bodySize}px; font-weight: 700; line-height: 1.68; color: ${textColor}; ${wrapStyle}">
                ${formatText(block.text || "")}
              </div>
            </td>
          </tr>
        </table>
      </div>
    `;
  }

  if (block.type === "analogy") {
    return `
      <div style="border: 2px solid ${palette.accentBorder}; border-radius: 10px; background-color: ${palette.accentSoft}; overflow: hidden;">
        <table dir="rtl" style="width: 100%; border-collapse: collapse; background-color: ${palette.accent}; color: #FFFFFF;">
          <tr>
            <td style="padding: 7px 14px; text-align: right; font-size: ${m.blockTitleSize}px; font-weight: 900; ${wrapStyle}">
              ${escapeHtml(block.title || "تشبيه من الواقع باش تفهم دغيا")}
            </td>
            <td style="width: 95px; padding: 7px 14px; text-align: left; font-size: 10.5px; font-weight: 800;">
              مثال واقعي
            </td>
          </tr>
        </table>
        <table dir="rtl" style="width: 100%; border-collapse: collapse; table-layout: fixed;">
          <tr>
            <td style="width: 47%; vertical-align: top; padding: 10px 12px; background-color: #FFFFFF; border-left: 1.5px solid ${palette.accentBorder}; text-align: right;">
              <div style="font-size: 10.5px; font-weight: 900; color: ${palette.accentText}; margin-bottom: 3px;">فـ الحياة اليومية:</div>
              <div style="font-size: ${m.bodySize - 0.5}px; font-weight: 700; line-height: 1.65; color: #0F172A; ${wrapStyle}">
                ${formatText(block.realWorld || "")}
              </div>
            </td>
            <td style="width: 6%; vertical-align: middle; text-align: center; background-color: ${palette.accentSoft}; font-size: 18px; font-weight: 900; color: ${palette.accent};">
              &#8592;
            </td>
            <td style="width: 47%; vertical-align: top; padding: 10px 12px; background-color: ${palette.accentSoft}; text-align: right;">
              <div style="font-size: 10.5px; font-weight: 900; color: ${palette.primaryDark}; margin-bottom: 3px;">فـ الدرس والامتحان:</div>
              <div style="font-size: ${m.bodySize - 0.5}px; font-weight: 800; line-height: 1.65; color: #0F172A; ${wrapStyle}">
                ${formatText(block.connection || "")}
              </div>
            </td>
          </tr>
        </table>
      </div>
    `;
  }

  if (block.type === "flowchart") {
    const nodes = block.nodes.length > 0 ? block.nodes : [{ label: "الخطوة 1", sublabel: "" }];
    if (block.direction === "vertical") {
      return `
        <div style="border: 2px solid ${palette.primaryBorder}; border-radius: 10px; background-color: #FFFFFF; overflow: hidden;">
          <div style="background-color: ${palette.primarySoft}; border-bottom: 1.5px solid ${palette.primaryBorder}; padding: 7px 14px; font-size: ${m.blockTitleSize}px; font-weight: 900; color: ${palette.primaryDark}; text-align: right; ${wrapStyle}">
            ${escapeHtml(block.title || "خطاطة الشرح")}
          </div>
          <div style="padding: 10px 14px;">
            ${nodes
              .map(
                (node, idx) => `
              <div>
                <div style="border: 1.5px solid ${
                  idx === nodes.length - 1 ? palette.secondaryBorder : palette.primaryBorder
                }; background-color: ${
                  idx === nodes.length - 1 ? palette.secondarySoft : palette.primarySoft
                }; border-radius: 8px; padding: 8px 12px; text-align: center;">
                  <div style="font-size: ${m.bodySize}px; font-weight: 900; color: ${
                    idx === nodes.length - 1 ? palette.secondary : palette.primaryDark
                  }; ${wrapStyle}">
                    ${escapeHtml(node.label)}
                  </div>
                  ${
                    node.sublabel
                      ? `<div style="font-size: ${m.smallSize}px; font-weight: 700; color: #334155; margin-top: 2px; ${wrapStyle}">${escapeHtml(
                          node.sublabel
                        )}</div>`
                      : ""
                  }
                </div>
                ${
                  idx < nodes.length - 1
                    ? `<div style="text-align: center; font-size: 16px; font-weight: 900; color: ${palette.primary}; line-height: 1.1; padding: 2px 0;">&#8595;</div>`
                    : ""
                }
              </div>
            `
              )
              .join("")}
          </div>
        </div>
      `;
    }

    // Horizontal flowchart (RTL flow: arrow points left &#8592;)
    const safeNodes = nodes.slice(0, 5);
    return `
      <div style="border: 2px solid ${palette.primaryBorder}; border-radius: 10px; background-color: #FFFFFF; overflow: hidden;">
        <div style="background-color: ${palette.primarySoft}; border-bottom: 1.5px solid ${palette.primaryBorder}; padding: 7px 14px; font-size: ${m.blockTitleSize}px; font-weight: 900; color: ${palette.primaryDark}; text-align: right; ${wrapStyle}">
          ${escapeHtml(block.title || "خطاطة الشرح")}
        </div>
        <div style="padding: 8px 8px;">
          <table dir="rtl" style="width: 100%; border-collapse: separate; border-spacing: 5px 0; table-layout: fixed;">
            <tr>
              ${safeNodes
                .map((node, idx) => {
                  const isLast = idx === safeNodes.length - 1;
                  return `
                    <td style="vertical-align: middle; border: 1.5px solid ${
                      isLast ? palette.secondaryBorder : palette.primaryBorder
                    }; background-color: ${
                      isLast ? palette.secondarySoft : palette.primarySoft
                    }; border-radius: 8px; padding: 9px 7px; text-align: center;">
                      <div style="font-size: ${m.bodySize - 0.5}px; font-weight: 900; color: ${
                        isLast ? palette.secondary : palette.primaryDark
                      }; line-height: 1.35; ${wrapStyle}">
                        ${escapeHtml(node.label)}
                      </div>
                      ${
                        node.sublabel
                          ? `<div style="font-size: ${m.smallSize - 0.5}px; font-weight: 700; color: #334155; margin-top: 4px; line-height: 1.4; ${wrapStyle}">
                              ${escapeHtml(node.sublabel)}
                            </div>`
                          : ""
                      }
                    </td>
                    ${
                      !isLast
                        ? `<td style="width: 18px; vertical-align: middle; text-align: center; font-size: 16px; font-weight: 900; color: ${palette.primary}; padding: 0;">&#8592;</td>`
                        : ""
                    }
                  `;
                })
                .join("")}
            </tr>
          </table>
        </div>
      </div>
    `;
  }

  if (block.type === "t_account") {
    const maxRows = Math.max(block.debitItems.length, block.creditItems.length, 2);
    const rowsHtml = Array.from({ length: maxRows })
      .map((_, rIdx) => {
        const d = block.debitItems[rIdx];
        const c = block.creditItems[rIdx];
        const isLast = rIdx === maxRows - 1;
        const borderB = isLast ? "none" : "1px solid #E2E8F0";

        const renderSide = (
          item: { label: string; amount: string } | undefined,
          isDebit: boolean
        ) => {
          const sideBorder = isDebit ? `border-right: 3px solid ${palette.primaryDark};` : "";
          if (!item) {
            return `<td style="width: 50%; padding: ${m.cellPadY}px 10px; ${borderB}; ${sideBorder}">&nbsp;</td>`;
          }
          const hasAmount = item.amount.trim().length > 0;
          return `
            <td style="width: 50%; padding: ${m.cellPadY}px 10px; vertical-align: middle; border-bottom: ${borderB}; ${sideBorder}">
              <table dir="ltr" style="width: 100%; border-collapse: collapse; table-layout: fixed;">
                <tr>
                  <td style="text-align: left; font-size: ${m.bodySize - 1}px; font-weight: 700; color: #334155; ${wrapStyle}">
                    ${escapeHtml(item.label)}
                  </td>
                  <td style="width: 108px; text-align: right; font-family: 'IBM Plex Mono', monospace; font-size: ${m.bodySize - 0.5}px; font-weight: 800; color: ${palette.primaryDark}; font-variant-numeric: tabular-nums;">
                    ${
                      hasAmount
                        ? escapeHtml(item.amount)
                        : `<span style="display:inline-block; min-width: 78px; border-bottom: 1.5px dashed #64748B;">&nbsp;</span>`
                    }
                  </td>
                </tr>
              </table>
            </td>
          `;
        };

        return `
          <tr style="background-color: ${rIdx % 2 === 0 ? "#FFFFFF" : "#F8FAFC"};">
            ${renderSide(d, true)}
            ${renderSide(c, false)}
          </tr>
        `;
      })
      .join("");

    return `
      <div style="border: 2px solid ${palette.primaryDark}; border-radius: 10px; background-color: #FFFFFF; overflow: hidden;">
        ${
          block.title
            ? `<div dir="rtl" style="background-color: ${palette.primarySoft}; border-bottom: 1.5px solid ${palette.primaryBorder}; padding: 7px 14px; font-size: ${m.blockTitleSize}px; font-weight: 900; color: ${palette.primaryDark}; text-align: right; ${wrapStyle}">
                ${escapeHtml(block.title)}
              </div>`
            : ""
        }
        <div dir="ltr" style="background-color: ${palette.primaryDark}; color: #FFFFFF; padding: 8px 14px; text-align: center; font-size: ${m.blockTitleSize}px; font-weight: 900;">
          <span style="display: inline-block; background-color: ${palette.secondary}; color: #FFFFFF; font-family: 'IBM Plex Mono', monospace; padding: 3px 8px; line-height: 1.25; border-radius: 5px; margin-right: 8px; font-size: 12px; vertical-align: middle;">
            ${escapeHtml(block.accountCode || "5141")}
          </span>
          <span>${escapeHtml(block.accountName || "Compte")}</span>
        </div>
        <table dir="ltr" style="width: 100%; border-collapse: collapse; table-layout: fixed;">
          <thead>
            <tr>
              <th style="width: 50%; background-color: ${palette.secondarySoft}; color: ${palette.secondary}; padding: 7px 10px; font-size: ${m.bodySize - 0.5}px; font-weight: 900; text-align: center; border-bottom: 2.5px solid ${palette.primaryDark}; border-right: 3px solid ${palette.primaryDark};">
                ${escapeHtml(block.debitLabel || "Débit (+)")}
              </th>
              <th style="width: 50%; background-color: ${palette.primarySoft}; color: ${palette.primaryDark}; padding: 7px 10px; font-size: ${m.bodySize - 0.5}px; font-weight: 900; text-align: center; border-bottom: 2.5px solid ${palette.primaryDark};">
                ${escapeHtml(block.creditLabel || "Crédit (-)")}
              </th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
        ${
          block.footerNote
            ? `<div dir="ltr" style="background-color: #F8FAFC; border-top: 1.5px solid #CBD5E1; padding: 7px 14px; text-align: center; font-family: 'IBM Plex Mono', monospace; font-size: ${m.bodySize - 0.5}px; font-weight: 800; color: ${palette.primaryDark}; ${wrapStyle}">
                ${escapeHtml(block.footerNote)}
              </div>`
            : ""
        }
      </div>
    `;
  }

  if (block.type === "calc_cascade") {
    return `
      <div style="border: 2px solid ${palette.primaryBorder}; border-radius: 10px; background-color: #FFFFFF; overflow: hidden;">
        <div dir="rtl" style="background-color: ${palette.primaryDark}; color: #FFFFFF; padding: 7px 14px; font-size: ${m.blockTitleSize}px; font-weight: 900; text-align: right; ${wrapStyle}">
          ${escapeHtml(block.title || "سلسلة الحساب خطوة بخطوة")}
        </div>
        <table dir="ltr" style="width: 100%; border-collapse: collapse; table-layout: fixed;">
          <tbody>
            ${block.rows
              .map((row, rIdx) => {
                const isLast = rIdx === block.rows.length - 1;
                const hasVal = row.value.trim().length > 0;
                const rowBg = row.isHighlight
                  ? palette.secondarySoft
                  : rIdx % 2 === 0
                  ? "#FFFFFF"
                  : "#F8FAFC";
                const borderB = isLast ? "none" : "1px solid #E2E8F0";

                return `
                  <tr style="background-color: ${rowBg};">
                    <td style="width: 42px; padding: ${m.cellPadY}px 6px; text-align: center; border-bottom: ${borderB};">
                      ${
                        row.operator
                          ? `<span style="display: inline-table; width: 24px; height: 24px; border-radius: 6px; background-color: ${
                              row.isHighlight ? palette.secondary : palette.primary
                            }; color: #FFFFFF; font-family: 'IBM Plex Mono', monospace; font-size: 13px; font-weight: 900; text-align: center;">
                              <span style="display: table-cell; vertical-align: middle; text-align: center; line-height: 1.1;">${escapeHtml(row.operator)}</span>
                            </span>`
                          : ""
                      }
                    </td>
                    <td style="padding: ${m.cellPadY}px 8px; text-align: left; font-size: ${m.bodySize - 0.5}px; font-weight: ${
                  row.isHighlight ? "900" : "700"
                }; color: ${row.isHighlight ? palette.secondary : "#0F172A"}; border-bottom: ${borderB}; ${wrapStyle}">
                      ${escapeHtml(row.label)}
                    </td>
                    <td style="width: 170px; padding: ${m.cellPadY}px 14px; text-align: right; font-family: 'IBM Plex Mono', monospace; font-size: ${m.bodySize}px; font-weight: 900; color: ${
                  row.isHighlight ? palette.secondary : palette.primaryDark
                }; font-variant-numeric: tabular-nums; border-bottom: ${borderB};">
                      ${
                        hasVal
                          ? escapeHtml(row.value)
                          : `<span style="display: inline-block; min-width: 115px; border-bottom: 2px dashed #64748B;">&nbsp;</span>`
                      }
                    </td>
                  </tr>
                `;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  if (block.type === "quiz_hook") {
    const letters = ["A", "B", "C", "D"];
    return `
      <div style="border: 2px solid ${palette.primary}; border-radius: 10px; background-color: #FFFFFF; overflow: hidden;">
        <table dir="rtl" style="width: 100%; border-collapse: collapse; background-color: ${palette.primary}; color: #FFFFFF;">
          <tr>
            <td style="padding: 7px 14px; text-align: right; font-size: ${m.blockTitleSize}px; font-weight: 900; ${wrapStyle}">
              ${escapeHtml(block.title || "تحدي سريع — جاوب قبل ما نكملو!")}
            </td>
            <td style="width: 85px; padding: 7px 14px; text-align: left; font-size: 11px; font-weight: 900; color: #FDE68A;">
              سؤال
            </td>
          </tr>
        </table>
        <div style="padding: 11px 14px;">
          <div dir="rtl" style="font-size: ${m.bodySize}px; font-weight: 800; line-height: 1.65; color: #0F172A; margin-bottom: 9px; text-align: right; ${wrapStyle}">
            ${formatText(block.question || "")}
          </div>
          <table dir="rtl" style="width: 100%; border-collapse: separate; border-spacing: 0 6px;">
            <tbody>
              ${block.options
                .map((opt, oIdx) => {
                  const isCorrect =
                    typeof block.correctIndex === "number" && block.correctIndex === oIdx;
                  return `
                    <tr>
                      <td style="border: 1.5px solid ${
                        isCorrect ? palette.secondary : "#CBD5E1"
                      }; background-color: ${
                    isCorrect ? palette.secondarySoft : "#F8FAFC"
                  }; border-radius: 8px; padding: 7px 10px;">
                        <table dir="rtl" style="width: 100%; border-collapse: collapse;">
                          <tr>
                            <td style="width: 30px; vertical-align: middle;">
                              <div dir="ltr" style="display: table; width: 22px; height: 22px; border-radius: 5px; background-color: ${
                                isCorrect ? palette.secondary : palette.primaryDark
                              }; color: #FFFFFF; font-family: 'IBM Plex Mono', monospace; font-size: 11.5px; font-weight: 900; text-align: center;">
                                <span style="display: table-cell; vertical-align: middle; text-align: center; line-height: 1.1;">${letters[oIdx] ?? oIdx + 1}</span>
                              </div>
                            </td>
                            <td style="vertical-align: middle; text-align: right; font-size: ${m.bodySize - 0.5}px; font-weight: 700; color: #0F172A; ${wrapStyle}">
                              ${escapeHtml(opt)}
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>
          ${
            block.revealNote
              ? `<div dir="rtl" style="margin-top: 4px; font-size: ${m.smallSize}px; font-weight: 800; color: ${palette.primary}; text-align: right; ${wrapStyle}">
                  ${escapeHtml(block.revealNote)}
                </div>`
              : ""
          }
        </div>
      </div>
    `;
  }

  if (block.type === "xray_anatomy") {
    const tokens = block.tokens.length > 0 ? block.tokens : [];
    const expDir = block.expressionDir === "rtl" ? "rtl" : "ltr";
    const tokenRows: typeof tokens[] = [];
    const colsPerRow = tokens.length === 2 ? 2 : tokens.length <= 4 && tokens.length % 2 === 0 ? 2 : 3;
    for (let i = 0; i < tokens.length; i += colsPerRow) {
      tokenRows.push(tokens.slice(i, i + colsPerRow));
    }

    const resolveTokenColors = (c?: "primary" | "secondary" | "accent" | "neutral") => {
      if (c === "secondary") {
        return {
          border: palette.secondaryBorder,
          topBar: palette.secondary,
          bg: palette.secondarySoft,
          text: palette.secondary,
        };
      }
      if (c === "accent") {
        return {
          border: palette.accentBorder,
          topBar: palette.accent,
          bg: palette.accentSoft,
          text: palette.accentText,
        };
      }
      if (c === "neutral") {
        return {
          border: "#CBD5E1",
          topBar: "#334155",
          bg: "#F8FAFC",
          text: "#1E293B",
        };
      }
      return {
        border: palette.primaryBorder,
        topBar: palette.primary,
        bg: palette.primarySoft,
        text: palette.primaryDark,
      };
    };

    return `
      <div style="border: 2px solid ${palette.primaryDark}; border-radius: 10px; background-color: #FFFFFF; overflow: hidden;">
        <table dir="rtl" style="width: 100%; border-collapse: collapse; background-color: ${palette.primaryDark}; color: #FFFFFF;">
          <tr>
            <td style="padding: 7px 14px; text-align: right; font-size: ${m.blockTitleSize}px; font-weight: 900; ${wrapStyle}">
              ${escapeHtml(block.title || "تشريح بالأشعة (X-Ray)")}
            </td>
            <td dir="ltr" style="width: 118px; padding: 7px 14px; text-align: left; font-family: 'IBM Plex Mono', monospace; font-size: 10.5px; font-weight: 700; color: #7DD3FC;">
              X-RAY ANATOMY
            </td>
          </tr>
        </table>
        <div style="padding: 10px 12px;">
          <div dir="${expDir}" style="background-color: #0F172A; color: #FFFFFF; border-radius: 8px; padding: 9px 14px; text-align: center; font-family: ${
            expDir === "ltr" ? "'IBM Plex Mono', 'Cairo', monospace" : "'Cairo', sans-serif"
          }; font-size: ${m.equationSize - 0.5}px; font-weight: 800; line-height: 1.5; margin-bottom: 9px; ${wrapStyle}">
            ${escapeHtml(block.expression || "")}
          </div>
          ${tokenRows
            .map(
              (row) => `
            <table dir="rtl" style="width: 100%; border-collapse: separate; border-spacing: 6px 5px; table-layout: fixed;">
              <tr>
                ${row
                  .map((tk) => {
                    const tc = resolveTokenColors(tk.color);
                    return `
                      <td style="vertical-align: top; border: 1.5px solid ${tc.border}; border-top: 4px solid ${tc.topBar}; background-color: ${tc.bg}; border-radius: 8px; padding: 7px 9px; text-align: right;">
                        <div dir="ltr" style="display: inline-block; background-color: #FFFFFF; border: 1px solid ${tc.border}; color: ${tc.text}; border-radius: 5px; padding: 3px 8px; line-height: 1.3; font-family: 'IBM Plex Mono', 'Cairo', sans-serif; font-size: ${m.smallSize}px; font-weight: 800; margin-bottom: 4px; ${wrapStyle}">
                          ${escapeHtml(tk.token)}
                        </div>
                        <div style="font-size: ${m.smallSize}px; font-weight: 900; color: ${tc.topBar}; margin-bottom: 2px; ${wrapStyle}">
                          ${escapeHtml(tk.role)}
                        </div>
                        <div style="font-size: ${m.bodySize - 1}px; font-weight: 700; line-height: 1.5; color: #0F172A; ${wrapStyle}">
                          ${formatText(tk.meaning)}
                        </div>
                      </td>
                    `;
                  })
                  .join("")}
              </tr>
            </table>`
            )
            .join("")}
          ${
            block.takeaway
              ? `<div dir="rtl" style="margin-top: 5px; background-color: ${palette.secondarySoft}; border: 1.5px solid ${palette.secondaryBorder}; border-radius: 7px; padding: 6px 10px; font-size: ${m.smallSize}px; font-weight: 800; color: ${palette.secondary}; text-align: right; ${wrapStyle}">
                  الخلاصة: ${formatText(block.takeaway)}
                </div>`
              : ""
          }
        </div>
      </div>
    `;
  }

  if (block.type === "mind_tree") {
    const branches = (block.branches.length > 0
      ? block.branches
      : [{ title: "فرع 1", badge: "", items: ["نقطة أساسية"] }]
    ).slice(0, 4);
    const colW = `${(100 / branches.length).toFixed(2)}%`;

    return `
      <div style="border: 2px solid ${palette.primaryBorder}; border-radius: 10px; background-color: #FFFFFF; overflow: hidden;">
        ${
          block.title
            ? `<div dir="rtl" style="background-color: ${palette.primarySoft}; border-bottom: 1.5px solid ${palette.primaryBorder}; padding: 7px 14px; font-size: ${m.blockTitleSize}px; font-weight: 900; color: ${palette.primaryDark}; text-align: right; ${wrapStyle}">
                ${escapeHtml(block.title)}
              </div>`
            : ""
        }
        <div style="padding: 11px 12px;">
          <div style="margin: 0 auto; max-width: 82%; background-color: ${palette.primaryDark}; color: #FFFFFF; border-radius: 9px; padding: 8px 14px; text-align: center;">
            <div style="font-size: ${m.bodySize + 0.5}px; font-weight: 900; ${wrapStyle}">
              ${escapeHtml(block.rootTitle || "المفهوم المركزي")}
            </div>
            ${
              block.rootSubtitle
                ? `<div style="font-size: ${m.smallSize}px; font-weight: 600; color: #E2E8F0; margin-top: 2px; ${wrapStyle}">
                    ${escapeHtml(block.rootSubtitle)}
                  </div>`
                : ""
            }
          </div>
          <div style="width: 2px; height: 11px; background-color: ${palette.primary}; margin: 0 auto;"></div>
          ${
            branches.length > 1
              ? `<div style="margin: 0 ${Math.round(100 / (branches.length * 2))}%; border-top: 2px solid ${palette.primary}; height: 9px;"></div>`
              : ""
          }
          <table dir="rtl" style="width: 100%; border-collapse: separate; border-spacing: 6px 0; table-layout: fixed;">
            <tr>
              ${branches
                .map((br, bIdx) => {
                  const accentColor = bIdx % 2 === 0 ? palette.primary : palette.secondary;
                  const softBg = bIdx % 2 === 0 ? palette.primarySoft : palette.secondarySoft;
                  const borderColor = bIdx % 2 === 0 ? palette.primaryBorder : palette.secondaryBorder;
                  return `
                    <td style="width: ${colW}; vertical-align: top; border: 1.5px solid ${borderColor}; border-radius: 9px; background-color: #FFFFFF; overflow: hidden;">
                      <div style="background-color: ${accentColor}; color: #FFFFFF; padding: 6px 8px; text-align: center;">
                        <div style="font-size: ${m.bodySize - 1}px; font-weight: 900; line-height: 1.35; ${wrapStyle}">
                          ${escapeHtml(br.title)}
                        </div>
                        ${
                          br.badge
                            ? `<div style="font-size: 10px; font-weight: 700; color: #FDE68A; margin-top: 2px; ${wrapStyle}">
                                ${escapeHtml(br.badge)}
                              </div>`
                            : ""
                        }
                      </div>
                      <div style="padding: 8px 9px; background-color: ${softBg};">
                        ${br.items
                          .map(
                            (it) =>
                              `<div style="font-size: ${m.smallSize}px; font-weight: 700; line-height: 1.55; color: #0F172A; margin-bottom: 3px; text-align: right; ${wrapStyle}">• ${formatText(
                                it
                              )}</div>`
                          )
                          .join("")}
                      </div>
                    </td>
                  `;
                })
                .join("")}
            </tr>
          </table>
        </div>
      </div>
    `;
  }

  if (block.type === "journal_entry") {
    const lines = block.lines.length > 0 ? block.lines : [];
    return `
      <div style="border: 2px solid ${palette.primaryDark}; border-radius: 10px; background-color: #FFFFFF; overflow: hidden;">
        ${
          block.title
            ? `<div dir="rtl" style="background-color: ${palette.primaryDark}; color: #FFFFFF; padding: 7px 14px; font-size: ${m.blockTitleSize}px; font-weight: 900; text-align: right; ${wrapStyle}">
                ${escapeHtml(block.title)}
              </div>`
            : ""
        }
        <table dir="ltr" style="width: 100%; border-collapse: collapse; table-layout: fixed; font-variant-numeric: tabular-nums;">
          <thead>
            <tr style="background-color: ${palette.primarySoft}; border-bottom: 2px solid ${palette.primaryDark};">
              <th style="width: 64px; padding: 6px 4px; font-family: 'IBM Plex Mono', monospace; font-size: 10.5px; font-weight: 800; color: ${palette.primaryDark}; text-align: center; border-right: 1.5px solid #94A3B8;">Cpte D</th>
              <th style="width: 64px; padding: 6px 4px; font-family: 'IBM Plex Mono', monospace; font-size: 10.5px; font-weight: 800; color: ${palette.secondary}; text-align: center; border-right: 1.5px solid #94A3B8;">Cpte C</th>
              <th style="padding: 6px 10px; font-size: 11px; font-weight: 900; color: #0F172A; text-align: center; border-right: 1.5px solid #94A3B8;">
                ${escapeHtml(block.dateLabel || "Date de l'opération")}
              </th>
              <th style="width: 105px; padding: 6px 8px; font-size: 11px; font-weight: 900; color: ${palette.primaryDark}; text-align: right; border-right: 1.5px solid #94A3B8;">Débit</th>
              <th style="width: 105px; padding: 6px 8px; font-size: 11px; font-weight: 900; color: ${palette.secondary}; text-align: right;">Crédit</th>
            </tr>
          </thead>
          <tbody>
            ${lines
              .map((line, idx) => {
                const isDebit = line.side === "D";
                const dVal = (line.debitAmount || "").trim();
                const cVal = (line.creditAmount || "").trim();
                return `
                  <tr style="background-color: ${idx % 2 === 0 ? "#FFFFFF" : "#F8FAFC"}; border-bottom: 1px solid #E2E8F0;">
                    <td style="padding: ${m.cellPadY}px 4px; font-family: 'IBM Plex Mono', monospace; font-size: ${m.bodySize - 1}px; font-weight: 800; color: ${palette.primary}; text-align: center; border-right: 1.5px solid #94A3B8;">
                      ${isDebit ? escapeHtml(line.accountCode || "") : ""}
                    </td>
                    <td style="padding: ${m.cellPadY}px 4px; font-family: 'IBM Plex Mono', monospace; font-size: ${m.bodySize - 1}px; font-weight: 800; color: ${palette.secondary}; text-align: center; border-right: 1.5px solid #94A3B8;">
                      ${!isDebit ? escapeHtml(line.accountCode || "") : ""}
                    </td>
                    <td style="padding: ${m.cellPadY}px 10px ${m.cellPadY}px ${
                  isDebit ? "10px" : "34px"
                }; font-size: ${m.bodySize - 0.5}px; font-weight: ${
                  isDebit ? "800" : "700"
                }; color: #0F172A; text-align: left; border-right: 1.5px solid #94A3B8; ${wrapStyle}">
                      ${escapeHtml(line.accountName || "")}
                    </td>
                    <td style="padding: ${m.cellPadY}px 8px; font-family: 'IBM Plex Mono', monospace; font-size: ${m.bodySize - 1}px; font-weight: 800; color: ${palette.primaryDark}; text-align: right; border-right: 1.5px solid #94A3B8;">
                      ${
                        isDebit
                          ? dVal
                            ? escapeHtml(dVal)
                            : `<span style="display:inline-block; min-width: 72px; border-bottom: 1.5px dashed #64748B;">&nbsp;</span>`
                          : ""
                      }
                    </td>
                    <td style="padding: ${m.cellPadY}px 8px; font-family: 'IBM Plex Mono', monospace; font-size: ${m.bodySize - 1}px; font-weight: 800; color: ${palette.secondary}; text-align: right;">
                      ${
                        !isDebit
                          ? cVal
                            ? escapeHtml(cVal)
                            : `<span style="display:inline-block; min-width: 72px; border-bottom: 1.5px dashed #64748B;">&nbsp;</span>`
                          : ""
                      }
                    </td>
                  </tr>
                `;
              })
              .join("")}
            <tr style="background-color: ${palette.accentSoft};">
              <td style="border-right: 1.5px solid #94A3B8;"></td>
              <td style="border-right: 1.5px solid #94A3B8;"></td>
              <td colspan="3" style="padding: 6px 12px; text-align: left; font-size: ${m.smallSize}px; font-weight: 800; font-style: italic; color: ${palette.accentText}; ${wrapStyle}">
                Libellé: ${escapeHtml(block.libelle || "")}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    `;
  }

  if (block.type === "bilan_map") {
    const maxRows = Math.max(block.leftRows.length, block.rightRows.length, 1);
    const renderBilanCell = (
      row: { codeTag?: string; label: string; amount: string } | undefined,
      isLeft: boolean,
      isLast: boolean
    ) => {
      const borderB = isLast ? "none" : "1px solid #E2E8F0";
      const sideDivider = isLeft ? `border-right: 2.5px solid ${palette.primaryDark};` : "";
      if (!row) {
        return `<td style="width: 50%; padding: ${m.cellPadY}px 10px; border-bottom: ${borderB}; ${sideDivider}">&nbsp;</td>`;
      }
      const hasAmt = row.amount.trim().length > 0;
      const tagColor = isLeft ? palette.primary : palette.secondary;
      return `
        <td style="width: 50%; padding: ${m.cellPadY}px 9px; vertical-align: middle; border-bottom: ${borderB}; ${sideDivider}">
          <table dir="ltr" style="width: 100%; border-collapse: collapse; table-layout: fixed;">
            <tr>
              ${
                row.codeTag
                  ? `<td style="width: 52px; vertical-align: middle;">
                      <span style="display: inline-block; background-color: ${tagColor}; color: #FFFFFF; font-family: 'IBM Plex Mono', monospace; font-size: 10px; font-weight: 800; padding: 3px 6px; line-height: 1.25; border-radius: 4px;">
                        ${escapeHtml(row.codeTag)}
                      </span>
                    </td>`
                  : ""
              }
              <td style="vertical-align: middle; text-align: left; font-size: ${m.bodySize - 1}px; font-weight: 700; color: #0F172A; ${wrapStyle}">
                ${escapeHtml(row.label)}
              </td>
              <td style="width: 96px; vertical-align: middle; text-align: right; font-family: 'IBM Plex Mono', monospace; font-size: ${m.bodySize - 1}px; font-weight: 800; color: ${palette.primaryDark}; font-variant-numeric: tabular-nums;">
                ${
                  hasAmt
                    ? escapeHtml(row.amount)
                    : `<span style="display:inline-block; min-width: 72px; border-bottom: 1.5px dashed #64748B;">&nbsp;</span>`
                }
              </td>
            </tr>
          </table>
        </td>
      `;
    };

    return `
      <div style="border: 2px solid ${palette.primaryDark}; border-radius: 10px; background-color: #FFFFFF; overflow: hidden;">
        <div dir="rtl" style="background-color: ${palette.primaryDark}; color: #FFFFFF; padding: 7px 14px; font-size: ${m.blockTitleSize}px; font-weight: 900; text-align: right; ${wrapStyle}">
          ${escapeHtml(block.title || "خريطة الميزانية (Bilan)")}
        </div>
        <table dir="ltr" style="width: 100%; border-collapse: collapse; table-layout: fixed;">
          <thead>
            <tr>
              <th style="width: 50%; background-color: ${palette.primarySoft}; color: ${palette.primaryDark}; padding: 7px 10px; font-size: ${m.bodySize - 0.5}px; font-weight: 900; text-align: center; border-bottom: 2px solid ${palette.primaryDark}; border-right: 2.5px solid ${palette.primaryDark}; ${wrapStyle}">
                ${escapeHtml(block.leftHeader || "ACTIF (الاستعمالات)")}
              </th>
              <th style="width: 50%; background-color: ${palette.secondarySoft}; color: ${palette.secondary}; padding: 7px 10px; font-size: ${m.bodySize - 0.5}px; font-weight: 900; text-align: center; border-bottom: 2px solid ${palette.primaryDark}; ${wrapStyle}">
                ${escapeHtml(block.rightHeader || "PASSIF (المصادر)")}
              </th>
            </tr>
          </thead>
          <tbody>
            ${Array.from({ length: maxRows })
              .map(
                (_, idx) => `
              <tr style="background-color: ${idx % 2 === 0 ? "#FFFFFF" : "#F8FAFC"};">
                ${renderBilanCell(block.leftRows[idx], true, idx === maxRows - 1)}
                ${renderBilanCell(block.rightRows[idx], false, idx === maxRows - 1)}
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
        ${
          block.balanceCheckNote
            ? `<div dir="rtl" style="background-color: ${palette.primaryDark}; color: #FDE68A; padding: 6px 12px; text-align: center; font-size: ${m.smallSize}px; font-weight: 900; ${wrapStyle}">
                ${escapeHtml(block.balanceCheckNote)}
              </div>`
            : ""
        }
      </div>
    `;
  }

  if (block.type === "mistake_xray") {
    return `
      <div style="border: 2px solid #DC2626; border-radius: 10px; background-color: #FFFFFF; overflow: hidden;">
        <table dir="rtl" style="width: 100%; border-collapse: collapse; background-color: #991B1B; color: #FFFFFF;">
          <tr>
            <td style="padding: 7px 14px; text-align: right; font-size: ${m.blockTitleSize}px; font-weight: 900; ${wrapStyle}">
              ${escapeHtml(block.title || "كاشف الخطأ القاتل في الامتحان")}
            </td>
            ${
              block.trapLabel
                ? `<td dir="ltr" style="width: 165px; padding: 7px 14px; text-align: left; font-family: 'IBM Plex Mono', monospace; font-size: 10.5px; font-weight: 800; color: #FECACA; ${wrapStyle}">
                    ${escapeHtml(block.trapLabel)}
                  </td>`
                : ""
            }
          </tr>
        </table>
        <table dir="rtl" style="width: 100%; border-collapse: collapse; table-layout: fixed;">
          <tr>
            <td style="width: 50%; vertical-align: top; padding: 10px 12px; background-color: #FEF2F2; border-left: 2px solid #FECACA; text-align: right;">
              <div style="display: inline-block; background-color: #DC2626; color: #FFFFFF; border-radius: 5px; padding: 3px 9px; line-height: 1.3; font-size: 10.5px; font-weight: 900; margin-bottom: 6px;">
                ❌ الخطأ الشائع
              </div>
              <div style="font-size: ${m.bodySize - 0.5}px; font-weight: 800; line-height: 1.55; color: #7F1D1D; margin-bottom: 6px; ${wrapStyle}">
                ${formatText(block.wrongWay || "")}
              </div>
              ${
                block.whyWrong
                  ? `<div style="background-color: #FFFFFF; border: 1px solid #FCA5A5; border-radius: 6px; padding: 6px 8px; font-size: ${m.smallSize}px; font-weight: 700; line-height: 1.5; color: #991B1B; ${wrapStyle}">
                      علاش غالط؟ ${formatText(block.whyWrong)}
                    </div>`
                  : ""
              }
            </td>
            <td style="width: 50%; vertical-align: top; padding: 10px 12px; background-color: #ECFDF5; text-align: right;">
              <div style="display: inline-block; background-color: #059669; color: #FFFFFF; border-radius: 5px; padding: 3px 9px; line-height: 1.3; font-size: 10.5px; font-weight: 900; margin-bottom: 6px;">
                ✅ الطريقة الصحيحة (20/20)
              </div>
              <div style="font-size: ${m.bodySize - 0.5}px; font-weight: 800; line-height: 1.55; color: #064E3B; margin-bottom: 6px; ${wrapStyle}">
                ${formatText(block.rightWay || "")}
              </div>
              ${
                block.whyRight
                  ? `<div style="background-color: #FFFFFF; border: 1px solid #6EE7B7; border-radius: 6px; padding: 6px 8px; font-size: ${m.smallSize}px; font-weight: 700; line-height: 1.5; color: #065F46; ${wrapStyle}">
                      علاش صحيحة؟ ${formatText(block.whyRight)}
                    </div>`
                  : ""
              }
            </td>
          </tr>
        </table>
      </div>
    `;
  }

  if (block.type === "cheat_matrix") {
    const rows = block.rows.length > 0 ? block.rows : [];
    return `
      <div style="border: 2px solid ${palette.primaryBorder}; border-radius: 10px; background-color: #FFFFFF; overflow: hidden;">
        <div dir="rtl" style="background-color: ${palette.primaryDark}; color: #FFFFFF; padding: 7px 14px; font-size: ${m.blockTitleSize}px; font-weight: 900; text-align: right; ${wrapStyle}">
          ${escapeHtml(block.title || "مصفوفة القرار السريع")}
        </div>
        <table dir="rtl" style="width: 100%; border-collapse: collapse; table-layout: fixed;">
          <thead>
            <tr style="background-color: ${palette.primarySoft}; border-bottom: 2px solid ${palette.primaryBorder};">
              <th style="width: 36%; padding: 7px 10px; font-size: ${m.smallSize}px; font-weight: 900; color: ${palette.primaryDark}; text-align: right; border-left: 1px solid ${palette.primaryBorder};">
                ${escapeHtml(block.conditionHeader || "إلى لقيتي فـ التمرين")}
              </th>
              <th style="width: 40%; padding: 7px 10px; font-size: ${m.smallSize}px; font-weight: 900; color: ${palette.secondary}; text-align: right; border-left: 1px solid ${palette.primaryBorder};">
                ${escapeHtml(block.actionHeader || "دير هاد الخطوة مباشرة")}
              </th>
              <th style="width: 24%; padding: 7px 10px; font-size: ${m.smallSize}px; font-weight: 900; color: #0F172A; text-align: center;">
                ${escapeHtml(block.codeHeader || "الحساب / القاعدة")}
              </th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map((r, rIdx) => {
                const isLast = rIdx === rows.length - 1;
                const borderB = isLast ? "none" : "1px solid #E2E8F0";
                return `
                  <tr style="background-color: ${rIdx % 2 === 0 ? "#FFFFFF" : "#F8FAFC"};">
                    <td style="padding: ${m.cellPadY}px 10px; font-size: ${m.bodySize - 1}px; font-weight: 800; color: #0F172A; text-align: right; border-bottom: ${borderB}; border-left: 1px solid #E2E8F0; ${wrapStyle}">
                      ${formatText(r.condition)}
                    </td>
                    <td style="padding: ${m.cellPadY}px 10px; font-size: ${m.bodySize - 1}px; font-weight: 700; color: #334155; text-align: right; border-bottom: ${borderB}; border-left: 1px solid #E2E8F0; ${wrapStyle}">
                      ${formatText(r.action)}
                    </td>
                    <td style="padding: ${m.cellPadY}px 8px; text-align: center; vertical-align: middle; border-bottom: ${borderB};">
                      <span dir="ltr" style="display: inline-block; background-color: ${palette.secondarySoft}; border: 1.5px solid ${palette.secondaryBorder}; color: ${palette.secondary}; border-radius: 6px; padding: 4px 8px; line-height: 1.3; font-family: 'IBM Plex Mono', 'Cairo', sans-serif; font-size: ${m.smallSize - 0.5}px; font-weight: 800; ${wrapStyle}">
                        ${escapeHtml(r.codeOrRule)}
                      </span>
                    </td>
                  </tr>
                `;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  // vocab
  const pairs: { fr: string; ar: string }[][] = [];
  for (let i = 0; i < block.items.length; i += 2) {
    pairs.push(block.items.slice(i, i + 2));
  }

  return `
    <div style="border: 2px solid ${palette.primaryBorder}; border-radius: 10px; background-color: #FFFFFF; overflow: hidden;">
      <div style="background-color: ${palette.primarySoft}; border-bottom: 1.5px solid ${palette.primaryBorder}; padding: 7px 14px; font-size: ${m.blockTitleSize}px; font-weight: 900; color: ${palette.primaryDark}; text-align: right; ${wrapStyle}">
        ${escapeHtml(block.title || "قاموس المصطلحات")}
      </div>
      <table dir="rtl" style="width: 100%; border-collapse: collapse; table-layout: fixed;">
        <tbody>
          ${pairs
            .map((pair, pIdx) => {
              const isLast = pIdx === pairs.length - 1;
              const renderCell = (
                item: { fr: string; ar: string } | undefined,
                isFirstCol: boolean
              ) => {
                const borderStyle = `border-bottom: ${
                  isLast ? "none" : "1px solid #E2E8F0"
                }; ${isFirstCol ? "border-left: 1px solid #E2E8F0;" : ""}`;
                if (!item) {
                  return `<td style="width: 50%; padding: 8px 12px; ${borderStyle}"></td>`;
                }
                return `
                  <td style="width: 50%; padding: 8px 12px; vertical-align: top; ${borderStyle}">
                    <div dir="ltr" style="font-size: ${m.bodySize - 0.5}px; font-weight: 800; color: ${palette.primaryDark}; text-align: left; ${wrapStyle}">
                      ${escapeHtml(item.fr)}
                    </div>
                    <div dir="rtl" style="font-size: ${m.bodySize - 0.5}px; font-weight: 700; color: ${palette.secondary}; margin-top: 2px; text-align: right; ${wrapStyle}">
                      ${escapeHtml(item.ar)}
                    </div>
                  </td>
                `;
              };
              return `
                <tr style="background-color: ${pIdx % 2 === 0 ? "#FFFFFF" : "#F8FAFC"};">
                  ${renderCell(pair[0], true)}
                  ${renderCell(pair[1], false)}
                </tr>
              `;
            })
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

function buildPageWrapperHtml(
  pageNumber: number,
  totalPages: number,
  headerHtml: string,
  blocksHtml: string[],
  footerHtml: string,
  palette: WorksheetThemePalette,
  blockGap: number,
  frameStyle: WorksheetFrameStyle
): string {
  const is2080 = frameStyle === "blueprint_2080";
  const isMinimal = frameStyle === "minimal_focus";
  const frameBorderWidth = isMinimal ? 1.5 : FRAME_BORDER_PX;
  const frameBorderColor = isMinimal ? "#CBD5E1" : palette.frameBorder;
  const frameBg = is2080
    ? "background-color: #FFFFFF; background-image: linear-gradient(to right, #F1F5F9 1px, transparent 1px), linear-gradient(to bottom, #F1F5F9 1px, transparent 1px); background-size: 26px 26px;"
    : "background-color: #FFFFFF;";

  const stackedBlocksHtml = blocksHtml
    .map(
      (html, idx) =>
        `<div style="margin-top: ${idx === 0 ? 0 : blockGap}px;">${html}</div>`
    )
    .join("\n");

  return `
    <div class="a4-sheet" data-page="${pageNumber}" style="width: ${A4_PAGE_WIDTH_PX}px; height: ${A4_PAGE_HEIGHT_PX}px; padding: ${PAGE_OUTER_PADDING_PX}px; background-color: #FFFFFF; box-sizing: border-box; overflow: hidden; page-break-after: ${
      pageNumber < totalPages ? "always" : "auto"
    }; break-after: ${pageNumber < totalPages ? "page" : "auto"};">
      <div style="position: relative; width: 100%; height: ${INNER_FRAME_HEIGHT_PX}px; border: ${frameBorderWidth}px solid ${frameBorderColor}; border-radius: ${
    is2080 ? "10px" : "14px"
  }; padding: ${FRAME_INNER_PADDING_PX}px; ${frameBg} box-sizing: border-box; overflow: hidden;">
        <div style="width: 100%; overflow: hidden;">
          ${headerHtml}
          ${stackedBlocksHtml}
        </div>
        <div style="position: absolute; left: ${FRAME_INNER_PADDING_PX}px; right: ${FRAME_INNER_PADDING_PX}px; bottom: ${FRAME_INNER_PADDING_PX}px; background-color: #FFFFFF;">
          ${footerHtml}
        </div>
      </div>
    </div>
  `;
}

export interface BuiltWorksheetResult {
  pageCount: number;
  fullDocumentHtml: string;
  previewPagesHtml: string[];
  overflowedBlockIds: string[];
}

export async function generateWorksheetQrDataUrl(url: string): Promise<string> {
  const cleanUrl = url.trim();
  if (!cleanUrl) return "";
  try {
    return await QRCode.toDataURL(cleanUrl, {
      width: 180,
      margin: 1,
      color: {
        dark: "#0F172A",
        light: "#FFFFFF",
      },
    });
  } catch {
    return "";
  }
}

export async function buildPaginatedWorksheet(
  data: WorksheetData,
  qrDataUrl?: string
): Promise<BuiltWorksheetResult> {
  const palette = WORKSHEET_THEMES[data.theme] ?? WORKSHEET_THEMES.royal_emerald;
  const metrics = getScaleMetrics(data.fontScale);
  const resolvedQr =
    qrDataUrl !== undefined
      ? qrDataUrl
      : data.showQr
      ? await generateWorksheetQrDataUrl(data.qrUrl || "https://gestion-bdarija.app")
      : "";

  const firstHeaderHtml = renderFirstPageHeaderHtml(data, palette, metrics);
  const contHeaderHtml = renderContinuationHeaderHtml(data, palette, 2);
  const sampleFooterFirst = renderFooterHtml(data, palette, "", 1, 2);
  const sampleFooterLast = renderFooterHtml(data, palette, resolvedQr, 2, 2);

  const blockEntries = data.blocks.map((block) => ({
    id: block.id,
    html: renderBlockHtml(block, palette, metrics),
  }));

  // Measure exact rendered block heights in an isolated offscreen iframe
  let firstHeaderH = 128;
  let contHeaderH = 62;
  let footerH = 44;
  let lastFooterH = resolvedQr ? 68 : 44;
  let blockHeights: number[] = blockEntries.map(() => 140);

  if (typeof document !== "undefined" && document.body) {
    const measureFrame = document.createElement("iframe");
    measureFrame.setAttribute("aria-hidden", "true");
    measureFrame.tabIndex = -1;
    measureFrame.style.position = "fixed";
    measureFrame.style.left = "-12000px";
    measureFrame.style.top = "0";
    measureFrame.style.width = `${A4_PAGE_WIDTH_PX}px`;
    measureFrame.style.height = "1600px";
    measureFrame.style.border = "0";
    measureFrame.style.pointerEvents = "none";
    document.body.appendChild(measureFrame);

    try {
      const mDoc = measureFrame.contentDocument || measureFrame.contentWindow?.document;
      if (mDoc) {
        const measureDocHtml = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link id="ws-fonts" href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800;900&family=IBM+Plex+Mono:wght@500;600;700&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 0; background: #fff; font-family: 'Cairo', 'Segoe UI', Tahoma, Arial, sans-serif; width: ${INNER_BODY_WIDTH_PX}px; }
  </style>
</head>
<body>
  <div id="m-h1" style="width:${INNER_BODY_WIDTH_PX}px; overflow:hidden;">${firstHeaderHtml}</div>
  <div id="m-h2" style="width:${INNER_BODY_WIDTH_PX}px; overflow:hidden;">${contHeaderHtml}</div>
  <div id="m-f1" style="width:${INNER_BODY_WIDTH_PX}px; overflow:hidden;">${sampleFooterFirst}</div>
  <div id="m-f2" style="width:${INNER_BODY_WIDTH_PX}px; overflow:hidden;">${sampleFooterLast}</div>
  <div id="m-blocks" style="width:${INNER_BODY_WIDTH_PX}px;">
    ${blockEntries
      .map((entry, idx) => `<div class="m-blk" data-idx="${idx}" style="width:${INNER_BODY_WIDTH_PX}px;">${entry.html}</div>`)
      .join("\n")}
  </div>
</body>
</html>`;
        mDoc.open();
        mDoc.write(measureDocHtml);
        mDoc.close();

        const fontLink = mDoc.getElementById("ws-fonts") as HTMLLinkElement | null;
        if (fontLink && !fontLink.sheet) {
          await new Promise<void>((resolve) => {
            const timer = window.setTimeout(resolve, 900);
            fontLink.addEventListener(
              "load",
              () => {
                window.clearTimeout(timer);
                resolve();
              },
              { once: true }
            );
            fontLink.addEventListener(
              "error",
              () => {
                window.clearTimeout(timer);
                resolve();
              },
              { once: true }
            );
          });
        }
        await Promise.race([
          mDoc.fonts?.ready ?? Promise.resolve(),
          new Promise((resolve) => setTimeout(resolve, 900)),
        ]);

        const h1El = mDoc.getElementById("m-h1");
        const h2El = mDoc.getElementById("m-h2");
        const f1El = mDoc.getElementById("m-f1");
        const f2El = mDoc.getElementById("m-f2");
        if (h1El) firstHeaderH = Math.ceil(h1El.getBoundingClientRect().height);
        if (h2El) contHeaderH = Math.ceil(h2El.getBoundingClientRect().height);
        if (f1El) footerH = Math.ceil(f1El.getBoundingClientRect().height);
        if (f2El) lastFooterH = Math.ceil(f2El.getBoundingClientRect().height);

        const measuredBlocks = Array.from(mDoc.querySelectorAll<HTMLElement>(".m-blk"));
        blockHeights = measuredBlocks.map((el) => Math.ceil(el.getBoundingClientRect().height));
      }
    } finally {
      if (measureFrame.parentNode) {
        measureFrame.parentNode.removeChild(measureFrame);
      }
    }
  }

  const usableInnerFrameHeight =
    INNER_FRAME_HEIGHT_PX - FRAME_BORDER_PX * 2 - FRAME_INNER_PADDING_PX * 2;
  const safetyBuffer = 22;
  const firstPageBodyCapacity = Math.max(
    240,
    usableInnerFrameHeight - firstHeaderH - Math.max(footerH, lastFooterH) - safetyBuffer
  );
  const nextPageBodyCapacity = Math.max(
    240,
    usableInnerFrameHeight - contHeaderH - Math.max(footerH, lastFooterH) - safetyBuffer
  );

  // Greedy clean pagination across A4 pages
  const pagesIndices: number[][] = [];
  const overflowedBlockIds: string[] = [];

  if (blockEntries.length === 0) {
    pagesIndices.push([]);
  } else {
    let currentPage: number[] = [];
    let currentHeight = 0;

    blockEntries.forEach((entry, idx) => {
      const h = blockHeights[idx] ?? 120;
      const capacity = pagesIndices.length === 0 ? firstPageBodyCapacity : nextPageBodyCapacity;

      if (h > capacity) {
        overflowedBlockIds.push(entry.id);
      }

      const addedHeight = currentPage.length === 0 ? h : h + metrics.blockGap;
      if (currentPage.length > 0 && currentHeight + addedHeight > capacity) {
        pagesIndices.push(currentPage);
        currentPage = [idx];
        currentHeight = h;
      } else {
        currentPage.push(idx);
        currentHeight += addedHeight;
      }
    });

    if (currentPage.length > 0) {
      pagesIndices.push(currentPage);
    }
  }

  const totalPages = pagesIndices.length;
  const previewPagesHtml = pagesIndices.map((indices, pageIdx) => {
    const pageNumber = pageIdx + 1;
    const headerHtml =
      pageNumber === 1
        ? firstHeaderHtml
        : renderContinuationHeaderHtml(data, palette, pageNumber);
    const footerHtml = renderFooterHtml(data, palette, resolvedQr, pageNumber, totalPages);
    const blocksOnPage = indices.map((i) => blockEntries[i].html);
    return buildPageWrapperHtml(
      pageNumber,
      totalPages,
      headerHtml,
      blocksOnPage,
      footerHtml,
      palette,
      metrics.blockGap,
      data.frameStyle ?? "classic"
    );
  });

  const fullDocumentHtml = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(data.title || "ورقة عمل Gestion Bdarija")}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link id="ws-print-fonts" href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800;900&family=IBM+Plex+Mono:wght@500;600;700&display=swap" rel="stylesheet" />
  <style>
    @page {
      size: A4 portrait;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      background-color: #FFFFFF;
      color: #0F172A;
      font-family: 'Cairo', 'Segoe UI', Tahoma, Arial, sans-serif;
    }
    .a4-sheet {
      margin: 0 auto;
    }
    @media print {
      html, body {
        width: 210mm;
        background: #FFFFFF;
      }
      .a4-sheet {
        width: 210mm !important;
        height: 297mm !important;
        margin: 0 !important;
      }
    }
  </style>
</head>
<body>
  ${previewPagesHtml.join("\n")}
</body>
</html>`;

  return {
    pageCount: totalPages,
    fullDocumentHtml,
    previewPagesHtml,
    overflowedBlockIds,
  };
}

export async function downloadWorksheetPdf(data: WorksheetData): Promise<void> {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, 1400)),
    ]);
  }

  const built = await buildPaginatedWorksheet(data);

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.tabIndex = -1;
  iframe.style.position = "fixed";
  iframe.style.left = "-12000px";
  iframe.style.top = "0";
  iframe.style.width = `${A4_PAGE_WIDTH_PX}px`;
  iframe.style.height = `${A4_PAGE_HEIGHT_PX}px`;
  iframe.style.border = "0";
  iframe.style.pointerEvents = "none";
  document.body.appendChild(iframe);

  try {
    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!iframeDoc) {
      throw new Error("تعذر تهيئة إطار تصدير PDF");
    }

    const baseDocHtml = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link id="ws-print-fonts" href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800;900&family=IBM+Plex+Mono:wght@500;600;700&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: ${A4_PAGE_WIDTH_PX}px;
      height: ${A4_PAGE_HEIGHT_PX}px;
      overflow: hidden;
      background-color: #FFFFFF;
      color: #0F172A;
      font-family: 'Cairo', 'Segoe UI', Tahoma, Arial, sans-serif;
    }
    img[width="1"][height="1"][src^="data:image/gif;base64,R0lGODlhAQAB"] {
      display: inline !important;
    }
  </style>
</head>
<body>
  <div id="pdf-capture-root" style="width:${A4_PAGE_WIDTH_PX}px; height:${A4_PAGE_HEIGHT_PX}px;"></div>
</body>
</html>`;

    iframeDoc.open();
    iframeDoc.write(baseDocHtml);
    iframeDoc.close();

    const fontLink = iframeDoc.getElementById("ws-print-fonts") as HTMLLinkElement | null;
    if (fontLink && !fontLink.sheet) {
      await new Promise<void>((resolve) => {
        const timer = window.setTimeout(resolve, 1400);
        fontLink.addEventListener(
          "load",
          () => {
            window.clearTimeout(timer);
            resolve();
          },
          { once: true }
        );
        fontLink.addEventListener(
          "error",
          () => {
            window.clearTimeout(timer);
            resolve();
          },
          { once: true }
        );
      });
    }

    await Promise.race([
      iframeDoc.fonts?.ready ?? Promise.resolve(),
      new Promise((resolve) => setTimeout(resolve, 1400)),
    ]);

    const captureRoot = iframeDoc.getElementById("pdf-capture-root");
    if (!captureRoot) {
      throw new Error("تعذر تهيئة حاوية تصدير PDF");
    }

    const pdf = new jsPDF("p", "mm", "a4");
    const pageWidthMm = pdf.internal.pageSize.getWidth(); // 210
    const pageHeightMm = pdf.internal.pageSize.getHeight(); // 297

    for (let i = 0; i < built.previewPagesHtml.length; i += 1) {
      if (i > 0) pdf.addPage();
      captureRoot.innerHTML = built.previewPagesHtml[i];

      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      });
      await new Promise((resolve) => setTimeout(resolve, 60));

      const sheetEl = captureRoot.firstElementChild as HTMLElement | null;
      if (!sheetEl) continue;

      const canvas = await html2canvas(sheetEl, {
        scale: 2.5,
        backgroundColor: "#FFFFFF",
        useCORS: true,
        logging: false,
        scrollX: 0,
        scrollY: 0,
        x: 0,
        y: 0,
        width: A4_PAGE_WIDTH_PX,
        height: A4_PAGE_HEIGHT_PX,
        windowWidth: A4_PAGE_WIDTH_PX,
        windowHeight: A4_PAGE_HEIGHT_PX,
      });
      const imgData = canvas.toDataURL("image/png");
      pdf.addImage(imgData, "PNG", 0, 0, pageWidthMm, pageHeightMm);
    }

    const safeCode = (data.moduleCode || "SHEET").replace(/[^\w-]/g, "");
    const safeTitle =
      data.title
        .replace(/[^\w\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-") || "video-worksheet";
    pdf.save(`Gestion-Bdarija-${safeCode}-${safeTitle}.pdf`);
  } finally {
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  }
}

export async function printWorksheetDirectly(data: WorksheetData): Promise<void> {
  const built = await buildPaginatedWorksheet(data);

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.tabIndex = -1;
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const cleanup = () => {
    window.setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 1000);
  };

  try {
    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
    const iframeWin = iframe.contentWindow;
    if (!iframeDoc || !iframeWin) {
      cleanup();
      return;
    }

    iframeDoc.open();
    iframeDoc.write(built.fullDocumentHtml);
    iframeDoc.close();

    const fontLink = iframeDoc.getElementById("ws-print-fonts") as HTMLLinkElement | null;
    if (fontLink && !fontLink.sheet) {
      await new Promise<void>((resolve) => {
        const timer = window.setTimeout(resolve, 1300);
        fontLink.addEventListener(
          "load",
          () => {
            window.clearTimeout(timer);
            resolve();
          },
          { once: true }
        );
        fontLink.addEventListener(
          "error",
          () => {
            window.clearTimeout(timer);
            resolve();
          },
          { once: true }
        );
      });
    }

    await Promise.race([
      iframeDoc.fonts?.ready ?? Promise.resolve(),
      new Promise((resolve) => setTimeout(resolve, 1300)),
    ]);
    await new Promise((resolve) => setTimeout(resolve, 160));

    iframeWin.focus();
    iframeWin.onafterprint = cleanup;
    iframeWin.print();
    window.setTimeout(cleanup, 15000);
  } catch {
    cleanup();
  }
}

export function serializeWorksheetForJson(data: WorksheetData): string {
  return JSON.stringify(
    {
      theme: data.theme,
      frameStyle: data.frameStyle ?? "classic",
      fontScale: data.fontScale,
      moduleCode: data.moduleCode,
      moduleName: data.moduleName,
      moduleNameAr: data.moduleNameAr,
      title: data.title,
      subtitle: data.subtitle,
      roadmapText: data.roadmapText ?? "",
      tag: data.tag,
      showQr: data.showQr,
      qrUrl: data.qrUrl,
      footerNote: data.footerNote,
      blocks: data.blocks.map(({ id: _id, ...rest }) => rest),
    },
    null,
    2
  );
}

const VALID_THEMES: WorksheetThemeId[] = [
  "royal_emerald",
  "cobalt_gold",
  "emerald_sky",
  "crimson_navy",
  "cyber_blueprint",
  "obsidian_gold",
];

const VALID_FRAME_STYLES: WorksheetFrameStyle[] = [
  "blueprint_2080",
  "classic",
  "minimal_focus",
];

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === "string").map((v) => v.trim());
}

export function parseWorksheetJson(raw: string, fallback: WorksheetData): WorksheetData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new Error(
      `خطأ في صيغة JSON: ${err instanceof Error ? err.message : "تأكد من الفواصل وعلامات التنصيص"}`
    );
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("يجب أن يكون كود JSON عبارة عن كائن { ... }.");
  }

  const obj = parsed as Record<string, unknown>;
  const rawTheme = asString(obj.theme, fallback.theme) as WorksheetThemeId;
  const theme = VALID_THEMES.includes(rawTheme) ? rawTheme : fallback.theme;
  const rawFrame = asString(obj.frameStyle, fallback.frameStyle ?? "classic") as WorksheetFrameStyle;
  const frameStyle = VALID_FRAME_STYLES.includes(rawFrame)
    ? rawFrame
    : fallback.frameStyle ?? "classic";
  const fontScale: WorksheetFontScale =
    obj.fontScale === "balanced" ? "balanced" : "video_large";

  const moduleCode = asString(obj.moduleCode, fallback.moduleCode).trim().toUpperCase() || "M104";
  const matchedMod = MODULES_CATALOG.find(
    (m) => m.code.toUpperCase() === moduleCode
  );

  const moduleName = asString(obj.moduleName, matchedMod?.name ?? fallback.moduleName).trim();
  const moduleNameAr = asString(
    obj.moduleNameAr,
    matchedMod?.name_ar ?? fallback.moduleNameAr
  ).trim();

  const title = asString(obj.title, fallback.title).trim();
  if (!title) {
    throw new Error('حقل "title" مطلوب باش يبان العنوان الفوق.');
  }

  if (!Array.isArray(obj.blocks) || obj.blocks.length === 0) {
    throw new Error('حقل "blocks" خاصو يكون لائحة فيها بلوك واحد على الأقل.');
  }

  const blocks: WorksheetBlock[] = obj.blocks.map((rawBlk, idx) => {
    if (!rawBlk || typeof rawBlk !== "object") {
      throw new Error(`البلوك رقم ${idx + 1} خاصو يكون كائن JSON صحيح.`);
    }
    const b = rawBlk as Record<string, unknown>;
    const id = asString(b.id) || createWorksheetBlockId();
    const type = asString(b.type);

    switch (type) {
      case "concept":
        return {
          id,
          type: "concept",
          title: asString(b.title),
          fr: asString(b.fr),
          darija: asString(b.darija),
        };
      case "formula":
        return {
          id,
          type: "formula",
          title: asString(b.title, "القاعدة"),
          equation: asString(b.equation, "A = B"),
          note: asString(b.note),
        };
      case "steps":
        return {
          id,
          type: "steps",
          title: asString(b.title, "خطوات الشرح"),
          items: asStringArray(b.items),
        };
      case "table": {
        const headers = asStringArray(b.headers);
        const safeHeaders = headers.length > 0 ? headers : ["العنصر", "القيمة"];
        const rows = Array.isArray(b.rows)
          ? b.rows.map((r) =>
              Array.isArray(r) ? r.map((c) => (c == null ? "" : String(c))) : []
            )
          : [["", ""]];
        return {
          id,
          type: "table",
          title: asString(b.title),
          headers: safeHeaders,
          rows: rows.length > 0 ? rows : [safeHeaders.map(() => "")],
          dir: b.dir === "rtl" ? "rtl" : "ltr",
        };
      }
      case "comparison":
        return {
          id,
          type: "comparison",
          title: asString(b.title),
          leftTitle: asString(b.leftTitle, "الجهة 1"),
          leftItems: asStringArray(b.leftItems),
          rightTitle: asString(b.rightTitle, "الجهة 2"),
          rightItems: asStringArray(b.rightItems),
        };
      case "practice":
        return {
          id,
          type: "practice",
          title: asString(b.title, "تطبيق مباشر"),
          prompt: asString(b.prompt),
          answerSpaceLines:
            typeof b.answerSpaceLines === "number" && Number.isFinite(b.answerSpaceLines)
              ? Math.max(2, Math.min(14, Math.round(b.answerSpaceLines)))
              : 5,
          spaceStyle:
            b.spaceStyle === "grid" || b.spaceStyle === "blank" ? b.spaceStyle : "lined",
          solutionHint: asString(b.solutionHint),
        };
      case "callout":
        return {
          id,
          type: "callout",
          kind: b.kind === "trap" ? "trap" : "tip",
          title: asString(b.title, b.kind === "trap" ? "فخ الامتحان" : "نصيحة مهمة"),
          text: asString(b.text),
        };
      case "vocab": {
        const items = Array.isArray(b.items)
          ? b.items
              .filter((v): v is Record<string, unknown> => Boolean(v && typeof v === "object"))
              .map((v) => ({
                fr: asString(v.fr),
                ar: asString(v.ar),
              }))
              .filter((v) => v.fr || v.ar)
          : [];
        return {
          id,
          type: "vocab",
          title: asString(b.title, "مصطلحات أساسية"),
          items,
        };
      }
      case "analogy":
        return {
          id,
          type: "analogy",
          title: asString(b.title, "تشبيه من الواقع باش تفهم دغيا"),
          realWorld: asString(b.realWorld),
          connection: asString(b.connection),
        };
      case "flowchart": {
        const nodes = Array.isArray(b.nodes)
          ? b.nodes
              .filter((n): n is Record<string, unknown> => Boolean(n && typeof n === "object"))
              .map((n) => ({
                label: asString(n.label),
                sublabel: asString(n.sublabel),
              }))
              .filter((n) => n.label)
          : [];
        return {
          id,
          type: "flowchart",
          title: asString(b.title, "خطاطة الشرح"),
          direction: b.direction === "vertical" ? "vertical" : "horizontal",
          nodes: nodes.length > 0 ? nodes : [{ label: "الخطوة 1", sublabel: "" }],
        };
      }
      case "t_account": {
        const parseSide = (rawItems: unknown) =>
          Array.isArray(rawItems)
            ? rawItems
                .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"))
                .map((x) => ({
                  label: asString(x.label),
                  amount: x.amount == null ? "" : String(x.amount),
                }))
            : [];
        return {
          id,
          type: "t_account",
          title: asString(b.title),
          accountCode: asString(b.accountCode, "5141"),
          accountName: asString(b.accountName, "Banque"),
          debitLabel: asString(b.debitLabel, "Débit (+)"),
          creditLabel: asString(b.creditLabel, "Crédit (-)"),
          debitItems: parseSide(b.debitItems),
          creditItems: parseSide(b.creditItems),
          footerNote: asString(b.footerNote),
        };
      }
      case "calc_cascade": {
        const validOps = ["+", "-", "×", "=", ""] as const;
        const rows = Array.isArray(b.rows)
          ? b.rows
              .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === "object"))
              .map((r) => {
                const opRaw = asString(r.operator);
                const operator = (validOps as readonly string[]).includes(opRaw)
                  ? (opRaw as "+" | "-" | "×" | "=" | "")
                  : "";
                return {
                  label: asString(r.label),
                  operator,
                  value: r.value == null ? "" : String(r.value),
                  isHighlight: Boolean(r.isHighlight),
                };
              })
          : [];
        return {
          id,
          type: "calc_cascade",
          title: asString(b.title, "سلسلة الحساب خطوة بخطوة"),
          rows: rows.length > 0 ? rows : [{ label: "Montant", operator: "", value: "" }],
        };
      }
      case "quiz_hook": {
        const options = asStringArray(b.options);
        return {
          id,
          type: "quiz_hook",
          title: asString(b.title, "تحدي 3 ثواني — جاوب قبل ما نكملو!"),
          question: asString(b.question),
          options: options.length > 0 ? options : ["الإجابة A", "الإجابة B"],
          correctIndex:
            typeof b.correctIndex === "number" && Number.isFinite(b.correctIndex)
              ? Math.round(b.correctIndex)
              : null,
          revealNote: asString(b.revealNote),
        };
      }
      case "xray_anatomy": {
        const validTokenColors = ["primary", "secondary", "accent", "neutral"] as const;
        const tokens = Array.isArray(b.tokens)
          ? b.tokens
              .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === "object"))
              .map((t) => {
                const cRaw = asString(t.color);
                const color = (validTokenColors as readonly string[]).includes(cRaw)
                  ? (cRaw as "primary" | "secondary" | "accent" | "neutral")
                  : "primary";
                return {
                  token: asString(t.token),
                  role: asString(t.role),
                  meaning: asString(t.meaning),
                  color,
                };
              })
              .filter((t) => t.token || t.meaning)
          : [];
        return {
          id,
          type: "xray_anatomy",
          title: asString(b.title, "تشريح القاعدة بالأشعة (X-Ray)"),
          expression: asString(b.expression, "Formule / Terme"),
          expressionDir: b.expressionDir === "rtl" ? "rtl" : "ltr",
          tokens:
            tokens.length > 0
              ? tokens
              : [{ token: "Élément", role: "الدور", meaning: "المعنى بالدارجة", color: "primary" }],
          takeaway: asString(b.takeaway),
        };
      }
      case "mind_tree": {
        const branches = Array.isArray(b.branches)
          ? b.branches
              .filter((br): br is Record<string, unknown> => Boolean(br && typeof br === "object"))
              .map((br) => ({
                title: asString(br.title, "فرع"),
                badge: asString(br.badge),
                items: asStringArray(br.items),
              }))
          : [];
        return {
          id,
          type: "mind_tree",
          title: asString(b.title, "الخريطة الذهنية للدرس"),
          rootTitle: asString(b.rootTitle, "المفهوم الرئيسي"),
          rootSubtitle: asString(b.rootSubtitle),
          branches:
            branches.length > 0
              ? branches
              : [{ title: "الفرع 1", badge: "", items: ["نقطة أساسية"] }],
        };
      }
      case "journal_entry": {
        const lines = Array.isArray(b.lines)
          ? b.lines
              .filter((l): l is Record<string, unknown> => Boolean(l && typeof l === "object"))
              .map((l) => ({
                side: (l.side === "C" ? "C" : "D") as "D" | "C",
                accountCode: asString(l.accountCode),
                accountName: asString(l.accountName),
                debitAmount: l.debitAmount == null ? "" : String(l.debitAmount),
                creditAmount: l.creditAmount == null ? "" : String(l.creditAmount),
              }))
          : [];
        return {
          id,
          type: "journal_entry",
          title: asString(b.title, "القيد اليومي (Livre-Journal)"),
          dateLabel: asString(b.dateLabel, "15/03/2026"),
          lines:
            lines.length > 0
              ? lines
              : [
                  { side: "D", accountCode: "6111", accountName: "Achats de marchandises", debitAmount: "" },
                  { side: "C", accountCode: "5141", accountName: "Banques", creditAmount: "" },
                ],
          libelle: asString(b.libelle, "Facture n°..."),
        };
      }
      case "bilan_map": {
        const parseBilanRows = (rawRows: unknown) =>
          Array.isArray(rawRows)
            ? rawRows
                .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === "object"))
                .map((r) => ({
                  codeTag: asString(r.codeTag),
                  label: asString(r.label),
                  amount: r.amount == null ? "" : String(r.amount),
                }))
            : [];
        return {
          id,
          type: "bilan_map",
          title: asString(b.title, "خريطة الميزانية (ACTIF vs PASSIF)"),
          leftHeader: asString(b.leftHeader, "ACTIF (الاستعمالات)"),
          rightHeader: asString(b.rightHeader, "PASSIF (المصادر)"),
          leftRows: parseBilanRows(b.leftRows),
          rightRows: parseBilanRows(b.rightRows),
          balanceCheckNote: asString(b.balanceCheckNote),
        };
      }
      case "mistake_xray":
        return {
          id,
          type: "mistake_xray",
          title: asString(b.title, "كاشف الخطأ القاتل (❌ vs ✅)"),
          trapLabel: asString(b.trapLabel),
          wrongWay: asString(b.wrongWay),
          whyWrong: asString(b.whyWrong),
          rightWay: asString(b.rightWay),
          whyRight: asString(b.whyRight),
        };
      case "cheat_matrix": {
        const rows = Array.isArray(b.rows)
          ? b.rows
              .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === "object"))
              .map((r) => ({
                condition: asString(r.condition),
                action: asString(r.action),
                codeOrRule: asString(r.codeOrRule),
              }))
          : [];
        return {
          id,
          type: "cheat_matrix",
          title: asString(b.title, "مصفوفة القرار السريع (IF → THEN)"),
          conditionHeader: asString(b.conditionHeader, "إلى لقيتي فـ التمرين"),
          actionHeader: asString(b.actionHeader, "دير هاد الخطوة مباشرة"),
          codeHeader: asString(b.codeHeader, "الحساب / القاعدة"),
          rows:
            rows.length > 0
              ? rows
              : [{ condition: "الحالة", action: "الإجراء", codeOrRule: "القاعدة" }],
        };
      }
      default:
        throw new Error(
          `نوع البلوك "${type || "فارغ"}" فـ البلوك رقم ${
            idx + 1
          } غير معروف. الأنواع المسموحة: xray_anatomy, mind_tree, journal_entry, bilan_map, mistake_xray, cheat_matrix, concept, analogy, flowchart, formula, steps, t_account, calc_cascade, quiz_hook, table, comparison, practice, callout, vocab.`
        );
    }
  });

  return {
    theme,
    frameStyle,
    fontScale,
    moduleCode,
    moduleName,
    moduleNameAr,
    title,
    subtitle: asString(obj.subtitle),
    roadmapText: asString(obj.roadmapText),
    tag: asString(obj.tag),
    showQr: typeof obj.showQr === "boolean" ? obj.showQr : fallback.showQr,
    qrUrl: asString(obj.qrUrl, `https://gestion-bdarija.app/module/${moduleCode}`),
    footerNote: asString(obj.footerNote, fallback.footerNote),
    blocks,
  };
}

export function lessonToWorksheet(lesson: LessonData): WorksheetData {
  const modCode = (lesson.module || "M104").trim().toUpperCase();
  const mod = MODULES_CATALOG.find((m) => m.code.toUpperCase() === modCode);
  const blocks: WorksheetBlock[] = [];

  lesson.nodes.forEach((node) => {
    if (node.type !== "concept") return;
    node.messages.forEach((m) => {
      if (m.fr || m.darija) {
        blocks.push({
          id: createWorksheetBlockId(),
          type: "concept",
          title: "",
          fr: m.fr || "",
          darija: m.darija || "",
        });
      }
      if (m.analogy) {
        blocks.push({
          id: createWorksheetBlockId(),
          type: "analogy",
          title: "تشبيه من الواقع",
          realWorld: m.analogy.realWorld,
          connection: m.analogy.connection,
        });
      }
      if (m.formula) {
        blocks.push({
          id: createWorksheetBlockId(),
          type: "formula",
          title: m.formula.title,
          equation: m.formula.equation,
          note: m.formula.note_darija || "",
        });
      }
      if (m.calculationMatrix) {
        blocks.push({
          id: createWorksheetBlockId(),
          type: "calc_cascade",
          title: m.calculationMatrix.title,
          rows: [
            ...m.calculationMatrix.steps.map((s) => ({
              label: s.label,
              operator: "" as const,
              value: s.value,
            })),
            {
              label: "النتيجة النهائية",
              operator: "=" as const,
              value: m.calculationMatrix.finalResult,
              isHighlight: true,
            },
          ],
        });
      }
      if (m.comparison) {
        blocks.push({
          id: createWorksheetBlockId(),
          type: "comparison",
          title: "مقارنة سريعة",
          leftTitle: m.comparison.leftTitle,
          leftItems: m.comparison.leftItems,
          rightTitle: m.comparison.rightTitle,
          rightItems: m.comparison.rightItems,
        });
      }
      if (m.steps) {
        blocks.push({
          id: createWorksheetBlockId(),
          type: "steps",
          title: m.steps.title,
          items: m.steps.items,
        });
      }
      if (m.table) {
        blocks.push({
          id: createWorksheetBlockId(),
          type: "table",
          title: m.table.title || "جدول تطبيقي",
          headers: m.table.headers,
          rows: m.table.rows,
          dir: "ltr",
        });
      }
      if (m.example) {
        blocks.push({
          id: createWorksheetBlockId(),
          type: "practice",
          title: m.example.title,
          prompt: m.example.scenario,
          answerSpaceLines: 4,
          spaceStyle: "lined",
          solutionHint: m.example.solution || "",
        });
      }
      if (m.exerciseCard) {
        if (m.exerciseCard.table) {
          blocks.push({
            id: createWorksheetBlockId(),
            type: "table",
            title: m.exerciseCard.table.title || "معطيات التمرين",
            headers: m.exerciseCard.table.headers,
            rows: m.exerciseCard.table.rows,
            dir: "ltr",
          });
        }
        const promptSections: string[] = [];
        if (m.exerciseCard.context) {
          promptSections.push(m.exerciseCard.context);
        }
        if (m.exerciseCard.givens && m.exerciseCard.givens.length > 0) {
          promptSections.push(
            `المعطيات:\n${m.exerciseCard.givens.map((g) => `• ${g}`).join("\n")}`
          );
        }
        if (m.exerciseCard.tasks && m.exerciseCard.tasks.length > 0) {
          promptSections.push(
            `المطلوب:\n${m.exerciseCard.tasks.map((t, i) => `${i + 1}. ${t}`).join("\n")}`
          );
        }
        blocks.push({
          id: createWorksheetBlockId(),
          type: "practice",
          title: m.exerciseCard.title,
          prompt: promptSections.join("\n\n"),
          answerSpaceLines: 4,
          spaceStyle: "lined",
          solutionHint: m.exerciseCard.hint || "",
        });
      }
      if (m.vocab && m.vocab.length > 0) {
        blocks.push({
          id: createWorksheetBlockId(),
          type: "vocab",
          title: "مصطلحات الدرس",
          items: m.vocab.map((v) => ({ fr: v.fr, ar: v.ar })),
        });
      }
      if (m.important) {
        blocks.push({
          id: createWorksheetBlockId(),
          type: "callout",
          kind: "tip",
          title: "نقطة مهمة للامتحان",
          text: m.important,
        });
      }
      if (m.trap) {
        blocks.push({
          id: createWorksheetBlockId(),
          type: "callout",
          kind: "trap",
          title: "فخ الامتحان",
          text: m.trap,
        });
      }
    });
  });

  if (blocks.length === 0) {
    blocks.push({
      id: createWorksheetBlockId(),
      type: "concept",
      title: "مقدمة الدرس",
      darija: lesson.subtitle_darija || "ملخص الشرح بالدارجة",
    });
  }

  return {
    theme: "royal_emerald",
    frameStyle: "classic",
    fontScale: "video_large",
    moduleCode: modCode,
    moduleName: mod?.name || modCode,
    moduleNameAr: mod?.name_ar || "",
    title: lesson.title,
    subtitle: lesson.subtitle_darija || "",
    roadmapText: "",
    tag: "ورقة شرح الفيديو",
    showQr: true,
    qrUrl: `https://gestion-bdarija.app/module/${modCode}`,
    footerNote: "@gestionbdarija · الشرح الكامل على المنصة",
    blocks,
  };
}
