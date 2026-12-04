export type InstagramFormatId = "post_portrait" | "post_square" | "reels_cover";
export type InstagramThemeId = "vip_navy" | "brand_blue" | "gold_languages" | "emerald_pro";
export type InstagramLayoutId =
  | "tip_card"
  | "roadmap"
  | "versus_trap"
  | "mini_lesson"
  | "reels_hook"
  | "acct_journal"
  | "acct_t_account"
  | "acct_bilan"
  | "acct_table";

export interface InstagramAccountingRow {
  col1: string;
  col2: string;
  col3: string;
  col4?: string;
  side?: "D" | "C" | "L" | "R";
  highlight?: boolean;
}

export interface InstagramAccountingData {
  dateOrCode: string;
  leftTitle: string;
  rightTitle: string;
  headers: string[];
  rows: InstagramAccountingRow[];
  summaryLine: string;
  darijaNote: string;
}

export interface InstagramFormatSpec {
  id: InstagramFormatId;
  label: string;
  shortLabel: string;
  width: number;
  height: number;
  ratioLabel: string;
}

export const INSTAGRAM_FORMATS: Record<InstagramFormatId, InstagramFormatSpec> = {
  post_portrait: {
    id: "post_portrait",
    label: "بوست عمودي (الأفضل للتفاعل)",
    shortLabel: "بوست 4:5",
    width: 1080,
    height: 1350,
    ratioLabel: "1080 × 1350",
  },
  post_square: {
    id: "post_square",
    label: "بوست مربع كلاسيكي",
    shortLabel: "مربع 1:1",
    width: 1080,
    height: 1080,
    ratioLabel: "1080 × 1080",
  },
  reels_cover: {
    id: "reels_cover",
    label: "غلاف ريلز / ستوري",
    shortLabel: "ريلز 9:16",
    width: 1080,
    height: 1920,
    ratioLabel: "1080 × 1920",
  },
};

export interface InstagramThemePalette {
  id: InstagramThemeId;
  label: string;
  bgStart: string;
  bgEnd: string;
  gridColor: string;
  cardBg: string;
  cardBorder: string;
  textPrimary: string;
  textMuted: string;
  accent: string;
  accentText: string;
  badgeBg: string;
  badgeText: string;
  ctaBg: string;
  ctaText: string;
  isDark: boolean;
}

export const INSTAGRAM_THEMES: Record<InstagramThemeId, InstagramThemePalette> = {
  vip_navy: {
    id: "vip_navy",
    label: "ليلي VIP (كحل وذهبي)",
    bgStart: "#0f172a",
    bgEnd: "#1e293b",
    gridColor: "rgba(255,255,255,0.045)",
    cardBg: "rgba(255,255,255,0.06)",
    cardBorder: "rgba(251,191,36,0.35)",
    textPrimary: "#ffffff",
    textMuted: "#cbd5e1",
    accent: "#fbbf24",
    accentText: "#0f172a",
    badgeBg: "rgba(251,191,36,0.16)",
    badgeText: "#fde68a",
    ctaBg: "#10b981",
    ctaText: "#ffffff",
    isDark: true,
  },
  brand_blue: {
    id: "brand_blue",
    label: "الأبيض الأزرق الرسمي",
    bgStart: "#f8fafc",
    bgEnd: "#eff6ff",
    gridColor: "rgba(37,99,235,0.055)",
    cardBg: "#ffffff",
    cardBorder: "#cbd5e1",
    textPrimary: "#0f172a",
    textMuted: "#475569",
    accent: "#2563eb",
    accentText: "#ffffff",
    badgeBg: "#dbeafe",
    badgeText: "#1d4ed8",
    ctaBg: "#0f172a",
    ctaText: "#ffffff",
    isDark: false,
  },
  gold_languages: {
    id: "gold_languages",
    label: "ذهبي اللغات المهنية",
    bgStart: "#fef3c7",
    bgEnd: "#fde68a",
    gridColor: "rgba(180,83,9,0.06)",
    cardBg: "#ffffff",
    cardBorder: "#f59e0b",
    textPrimary: "#0f172a",
    textMuted: "#475569",
    accent: "#b45309",
    accentText: "#ffffff",
    badgeBg: "#0f172a",
    badgeText: "#fde68a",
    ctaBg: "#059669",
    ctaText: "#ffffff",
    isDark: false,
  },
  emerald_pro: {
    id: "emerald_pro",
    label: "أخضر النجاح",
    bgStart: "#064e3b",
    bgEnd: "#065f46",
    gridColor: "rgba(255,255,255,0.05)",
    cardBg: "rgba(255,255,255,0.08)",
    cardBorder: "rgba(110,231,183,0.35)",
    textPrimary: "#ffffff",
    textMuted: "#d1fae5",
    accent: "#34d399",
    accentText: "#064e3b",
    badgeBg: "rgba(255,255,255,0.14)",
    badgeText: "#ecfdf5",
    ctaBg: "#fbbf24",
    ctaText: "#0f172a",
    isDark: true,
  },
};

export interface InstagramDesignState {
  format: InstagramFormatId;
  theme: InstagramThemeId;
  layout: InstagramLayoutId;
  badgeText: string;
  headline: string;
  highlightBox: string;
  point1: string;
  point2: string;
  point3: string;
  point4: string;
  ctaText: string;
  handleText: string;
  showSafeZone: boolean;
  accountingData?: InstagramAccountingData;
}

export const DEFAULT_ACCOUNTING_DATA: InstagramAccountingData = {
  dateOrCode: "15/03/2026",
  leftTitle: "Débit (+)",
  rightTitle: "Crédit (-)",
  headers: ["Élément", "Calcul", "Montant"],
  rows: [
    { side: "D", col1: "6111", col2: "Achats de marchandises", col3: "10 000,00", col4: "" },
    { side: "D", col1: "34552", col2: "État TVA récup. / charges", col3: "2 000,00", col4: "" },
    { side: "C", col1: "5141", col2: "Banques", col3: "", col4: "12 000,00" },
  ],
  summaryLine: "Facture n°104 réglée par chèque bancaire",
  darijaNote: "ديما فـ الشراء بشيك: حساب المصروف (Cl.6) و TVA فـ Débit، والبنكة (5141) فـ Crédit حيت خرجو منها الفلوس.",
};

export interface InstagramPreset {
  id: string;
  label: string;
  state: Omit<InstagramDesignState, "format" | "showSafeZone">;
}

export const INSTAGRAM_PRESETS: InstagramPreset[] = [
  {
    id: "cohorts_vip",
    label: "عرض أفواج 5 متدربين",
    state: {
      theme: "vip_navy",
      layout: "roadmap",
      badgeText: "OFPPT · مقاعد محدودة (5 متدربين)",
      headline: "كيفاش تفهم التسيير واللغات وتنجح فـ الامتحان بلا تعقيد؟",
      highlightBox: "ابتداءً من 50 درهم / للموديل · التسجيل مفتوح الآن",
      point1: "دروس بالدارجة + المصطلحات الفرنسية جاهزة للامتحان",
      point2: "فوج مصغّر من 5 متدربين فقط للمتابعة القريبة",
      point3: "الفرنسية والإنجليزية المهنية فابور للمشتركين",
      point4: "حصة أسبوعية مباشرة للتطبيق وتصحيح التمارين",
      ctaText: "صيفط لينا «بغيت ننضم» فـ الخاص ولا واتساب",
      handleText: "@gestionbdarija",
    },
  },
  {
    id: "bilan_tip",
    label: "قاعدة Le Bilan (M104)",
    state: {
      theme: "brand_blue",
      layout: "tip_card",
      badgeText: "M104 · المحاسبة العامة 1",
      headline: "القاعدة الذهبية ديال Le Bilan لي ديما كتنسى فـ الفرض",
      highlightBox: "TOTAL ACTIF = TOTAL PASSIF",
      point1: "Actif (اليسار) = فين مشاو الفلوس: المحل، السلعة، البنكة",
      point2: "Passif (اليمين) = منين جاو الفلوس: راس المال والكريدي",
      point3: "الفرق بيناتهم قبل النتيجة هو الربح أو الخسارة (Résultat)",
      point4: "",
      ctaText: "سجّل المنشور وخليه للمراجعة · الرابط فـ البايو",
      handleText: "@gestionbdarija",
    },
  },
  {
    id: "exam_trap_m103",
    label: "فخ Efficacité vs Efficience",
    state: {
      theme: "emerald_pro",
      layout: "versus_trap",
      badgeText: "M103 · فخ الامتحان",
      headline: "عمرك تخلط بين Efficacité و Efficience نهار الفرض!",
      highlightBox: "سؤال كيتعاود فـ 90% ديال امتحانات الـ Management",
      point1: "خلط المصطلحين كينقص النقط فـ تحليل الحالة",
      point2: "Efficacité = حققنا الهدف فقط (بغض النظر عن التكلفة)",
      point3: "Efficience = حققنا الهدف بأقل تكلفة ووقت وموارد",
      point4: "",
      ctaText: "جرّب الدرس التفاعلي كامل فـ منصة Gestion Bdarija",
      handleText: "@gestionbdarija",
    },
  },
  {
    id: "reels_english",
    label: "غلاف ريلز: إنجليزية الشغل",
    state: {
      theme: "gold_languages",
      layout: "reels_hook",
      badgeText: "EN-PRO · Business English",
      headline: "3 جمل بالإنجليزية كيخليوك تبان محترف فـ أي شركة",
      highlightBox: "Could you please confirm...?",
      point1: "بدل ما تبقى ساكت فـ الإيميلات والمقابلات",
      point2: "جمل واجدة + نطق واضح بالدارجة",
      point3: "حصة تطبيقية كل أسبوع فـ المجموعة",
      point4: "",
      ctaText: "تبع الفيديو للآخر وسجّل الجمل عندك",
      handleText: "@gestionbdarija",
    },
  },
];

export interface InstagramCarouselPreset {
  id: string;
  label: string;
  category?: "general" | "accounting";
  slides: Omit<InstagramDesignState, "format" | "showSafeZone">[];
}

export const INSTAGRAM_CAROUSEL_PRESETS: InstagramCarouselPreset[] = [
  {
    id: "carousel_acct_journal_tva",
    label: "محاسبة M104: القيد اليومي + حساب T (شراء بشيك)",
    category: "accounting",
    slides: [
      {
        theme: "vip_navy",
        layout: "reels_hook",
        badgeText: "M104 · المحاسبة العامة (1/5)",
        headline: "كيفاش تسجّل فاتورة شراء بشيك مع TVA 20% فـ Livre-Journal؟",
        highlightBox: "تطبيق عملي: شراء سلعة بـ 10 000 DH HT + TVA 20% بشيك",
        point1: "بزاف كيتلفو واش 5141 Banques كتتحط فـ Débit ولا Crédit!",
        point2: "تبع هاد الجداول باش تفهم المنطق وتضبط القيد وحساب T",
        point3: "",
        point4: "",
        ctaText: "اسحب لليسار باش تشوف المنطق والجدول ◀",
        handleText: "@gestionbdarija",
      },
      {
        theme: "vip_navy",
        layout: "mini_lesson",
        badgeText: "M104 · المنطق المحاسبي (2/5)",
        headline: "3 أسئلة كيعطيوك القيد الصحيح فـ 10 ثواني",
        highlightBox: "القاعدة: Emploi (فين مشاو؟) = Débit | Ressource (منين جاو؟) = Crédit",
        point1: "1) شنو شرينا؟ سلعة (Achats de marchandises = 6111) ← هادا Emploi، إذن كيمشي لـ Débit.",
        point2: "2) واش خلصنا الضريبة؟ آه 20% TVA récupérable (34552) ← حيت الدولة غترجعها لينا، كتمشي حتى هي لـ Débit.",
        point3: "3) باش خلصنا؟ بالشيك (Banques = 5141) ← الفلوس خرجات من البنكة (Ressource)، إذن 5141 كيمشي لـ Crédit.",
        point4: "المبلغ ديال البنكة هو Total TTC = 10 000 + 2 000 = 12 000 DH.",
        ctaText: "شوف القيد الرسمي فـ الجدول ◀",
        handleText: "@gestionbdarija",
      },
      {
        theme: "vip_navy",
        layout: "acct_journal",
        badgeText: "M104 · Livre-Journal (3/5)",
        headline: "الكتابة الرسمية فـ دفتر اليومية المغربي",
        highlightBox: "",
        point1: "",
        point2: "",
        point3: "",
        point4: "",
        ctaText: "اسحب لحساب T ديال البنكة ◀",
        handleText: "@gestionbdarija",
        accountingData: {
          dateOrCode: "15/03/2026",
          leftTitle: "Débit",
          rightTitle: "Crédit",
          headers: ["N° Cpte", "Comptes", "Débit", "Crédit"],
          rows: [
            { side: "D", col1: "6111", col2: "Achats de marchandises", col3: "10 000,00", col4: "" },
            { side: "D", col1: "34552", col2: "État TVA récupérable / charges", col3: "2 000,00", col4: "" },
            { side: "C", col1: "5141", col2: "Banques", col3: "", col4: "12 000,00" },
          ],
          summaryLine: "Facture n°104 réglée par chèque bancaire",
          darijaNote: "ديما تأكد أن مجموع Débit كيساوي مجموع Crédit (10 000 + 2 000 = 12 000 DH) قبل ما تدوز للعملية الجاية.",
        },
      },
      {
        theme: "vip_navy",
        layout: "acct_t_account",
        badgeText: "M104 · Compte en T (4/5)",
        headline: "كيفاش كيبان هاد الأداء فـ حساب البنكة (5141)؟",
        highlightBox: "",
        point1: "",
        point2: "",
        point3: "",
        point4: "",
        ctaText: "شوف الخلاصة والفخ الأخير ◀",
        handleText: "@gestionbdarija",
        accountingData: {
          dateOrCode: "5141 · Banques",
          leftTitle: "Débit (+ دخلات)",
          rightTitle: "Crédit (- خرجات)",
          headers: ["Libellé", "Montant"],
          rows: [
            { side: "L", col1: "Solde initial", col2: "50 000 DH", col3: "" },
            { side: "L", col1: "Vente au comptant", col2: "15 000 DH", col3: "" },
            { side: "R", col1: "Facture n°104 (TTC)", col2: "12 000 DH", col3: "" },
          ],
          summaryLine: "Solde Débiteur = 65 000 - 12 000 = 53 000 DH",
          darijaNote: "حساب البنكة (Class 5) كيزيد فـ Débit وكينقص فـ Crédit. الرصيد 53 000 DH كيتحط فاليسار حيت Débit أكبر من Crédit.",
        },
      },
      {
        theme: "vip_navy",
        layout: "tip_card",
        badgeText: "M104 · الخلاصة (5/5)",
        headline: "3 أشياء خاصك تحفظها فـ قيود المشتريات",
        highlightBox: "HT (6111) + TVA (34552) = TTC (5141 أو 4411)",
        point1: "إلا خلصنا بشيك ← 5141 Banques | إلا على الحساب (à crédit) ← 4411 Fournisseurs.",
        point2: "حساب 6111 ديما كياخد Net Commercial (بلا TVA).",
        point3: "بغيتي دروس وتمارين M104 كاملة بالدارجة؟ الرابط فالبايو.",
        point4: "",
        ctaText: "سجّل البوست للمراجعة قبل الامتحان",
        handleText: "@gestionbdarija",
      },
    ],
  },
  {
    id: "carousel_acct_bilan",
    label: "محاسبة M104: جدول Le Bilan كامل بالأرقام",
    category: "accounting",
    slides: [
      {
        theme: "brand_blue",
        layout: "reels_hook",
        badgeText: "M104 · Le Bilan (1/4)",
        headline: "كيفاش ترتب أصناف الميزانية (Cl.1 إلى Cl.5) بلا ما تغلط نهار الفرض؟",
        highlightBox: "أهم جدول فـ السداسي الأول (Comptabilité Générale 1)",
        point1: "ترتيب خاطئ لـ Actif أو Passif كيخلّي الميزانية ما توازنش!",
        point2: "شوف الخريطة الكاملة والجدول المحلول بالأرقام",
        point3: "",
        point4: "",
        ctaText: "اسحب لليسار للجدول المحلول ◀",
        handleText: "@gestionbdarija",
      },
      {
        theme: "brand_blue",
        layout: "acct_bilan",
        badgeText: "M104 · جدول الميزانية (2/4)",
        headline: "نموذج Le Bilan المغربي مرتب بالأصناف",
        highlightBox: "",
        point1: "",
        point2: "",
        point3: "",
        point4: "",
        ctaText: "اسحب لتفسير كل صنف ◀",
        handleText: "@gestionbdarija",
        accountingData: {
          dateOrCode: "01/01/2026",
          leftTitle: "ACTIF (الاستعمالات)",
          rightTitle: "PASSIF (المصادر)",
          headers: ["Masse", "Montant"],
          rows: [
            { side: "L", col1: "Cl.2", col2: "Actif Immobilisé (Matériel...)", col3: "180 000 DH" },
            { side: "L", col1: "Cl.3", col2: "Actif Circulant (Stocks, Clients)", col3: "70 000 DH" },
            { side: "L", col1: "Cl.5", col2: "Trésorerie - Actif (Banque, Caisse)", col3: "50 000 DH" },
            { side: "R", col1: "Cl.1", col2: "Financement Permanent (Capital...)", col3: "240 000 DH" },
            { side: "R", col1: "Cl.4", col2: "Passif Circulant (Fournisseurs...)", col3: "60 000 DH" },
          ],
          summaryLine: "Équilibre : TOTAL ACTIF (300 000) = TOTAL PASSIF (300 000)",
          darijaNote: "Actif مرتب من الحاجة الثقيلة (المحل/الماتريال) حتى للكاش؛ وPassif مرتب من الفلوس الدائمة (راس المال) حتى للديون القصيرة.",
        },
      },
      {
        theme: "brand_blue",
        layout: "versus_trap",
        badgeText: "M104 · فخ شائع (3/4)",
        headline: "Clients vs Fournisseurs — عمرك تقلبهم!",
        highlightBox: "Clients (3421) = كنتسالوهم | Fournisseurs (4411) = كيتسالونا",
        point1: "تحط Clients فـ Passif أو تحط Capital فـ Actif غير حيت سمعتي كلمة 'فلوس'.",
        point2: "Clients (3421) = Actif Circulant (حيت حق لينا عند الزبون).",
        point3: "Fournisseurs (4411) = Passif Circulant (حيت دين علينا للمزود).",
        point4: "",
        ctaText: "شوف القاعدة الذهبية لحساب Capital ◀",
        handleText: "@gestionbdarija",
      },
      {
        theme: "brand_blue",
        layout: "tip_card",
        badgeText: "M104 · الخلاصة (4/4)",
        headline: "حيلة سريعة إلا عطاوك تحسب Capital مجهول",
        highlightBox: "Capital = Total Actif - Total Dettes (Cl.1 Emprunts + Cl.4)",
        point1: "جمع كاع عناصر Actif (Cl.2 + Cl.3 + Cl.51) باش تلقى المجموع الكلي.",
        point2: "نقص منو الديون (Emprunts 1481 + Fournisseurs 4411) = هذاك هو Capital.",
        point3: "بغيتي تمارين البيلان مصححة خطوة بخطوة؟ الرابط فالبايو.",
        point4: "",
        ctaText: "سجّل البوست عندك للمراجعة",
        handleText: "@gestionbdarija",
      },
    ],
  },
  {
    id: "carousel_acct_amortissement",
    label: "محاسبة M107: جدول الاهتلاك الخطي بالأرقام",
    category: "accounting",
    slides: [
      {
        theme: "emerald_pro",
        layout: "reels_hook",
        badgeText: "M107 · الاهتلاك (1/4)",
        headline: "كيفاش تعمّر Tableau d'Amortissement فـ 3 دقائق بلا أخطاء؟",
        highlightBox: "مثال: آلة بـ 100 000 DH لمدة 5 سنوات (شراء في 01/01/2024)",
        point1: "أهم جدول فـ Comptabilité Générale 2 (أشغال نهاية السنة)",
        point2: "شوف الجدول المحلول والقيد ديالو فـ 31/12",
        point3: "",
        point4: "",
        ctaText: "اسحب لليسار للجدول المحلول ◀",
        handleText: "@gestionbdarija",
      },
      {
        theme: "emerald_pro",
        layout: "acct_table",
        badgeText: "M107 · Tableau d'Amortissement (2/4)",
        headline: "جدول الاهتلاك الخطي (t = 100 / 5 = 20%)",
        highlightBox: "",
        point1: "",
        point2: "",
        point3: "",
        point4: "",
        ctaText: "اسحب لتفسير القيد اليومي ◀",
        handleText: "@gestionbdarija",
        accountingData: {
          dateOrCode: "VO = 100 000 DH · Durée = 5 ans · Taux = 20%",
          leftTitle: "",
          rightTitle: "",
          headers: ["Année", "Annuité", "Cumul (ΣA)", "VNA"],
          rows: [
            { col1: "2024", col2: "20 000 DH", col3: "20 000 DH", col4: "80 000 DH" },
            { col1: "2025", col2: "20 000 DH", col3: "40 000 DH", col4: "60 000 DH" },
            { col1: "2026", col2: "20 000 DH", col3: "60 000 DH", col4: "40 000 DH" },
            { col1: "2027", col2: "20 000 DH", col3: "80 000 DH", col4: "20 000 DH" },
            { col1: "2028", col2: "20 000 DH", col3: "100 000 DH", col4: "0 DH", highlight: true },
          ],
          summaryLine: "VNA = VO - Cumul d'amortissement | آخر سنة VNA = 0 DH",
          darijaNote: "Annuité كتبقى ثابتة (20 000 DH كل عام)، وCumul كيتجمع، و VNA كتنقص حتى توصل لصفر.",
        },
      },
      {
        theme: "emerald_pro",
        layout: "acct_journal",
        badgeText: "M107 · قيد 31/12 (3/4)",
        headline: "التسجيل المحاسبي للـ Dotation في نهاية السنة",
        highlightBox: "",
        point1: "",
        point2: "",
        point3: "",
        point4: "",
        ctaText: "شوف الفخ القاتل ديال Prorata ◀",
        handleText: "@gestionbdarija",
        accountingData: {
          dateOrCode: "31/12/2024",
          leftTitle: "Débit",
          rightTitle: "Crédit",
          headers: ["N° Cpte", "Comptes", "Débit", "Crédit"],
          rows: [
            { side: "D", col1: "6193", col2: "DEA des immobilisations corporelles", col3: "20 000,00", col4: "" },
            { side: "C", col1: "2833", col2: "Amort. des inst. tech. mat. outillage", col3: "", col4: "20 000,00" },
          ],
          summaryLine: "Dotation de l'exercice 2024 (Linéaire 20%)",
          darijaNote: "سر ساهل باش تعقل على رقم الحساب: زيد رقم 8 من مورا 2 فحساب الأصل (233 ← 2833) وحطو فـ Crédit!",
        },
      },
      {
        theme: "emerald_pro",
        layout: "tip_card",
        badgeText: "M107 · الخلاصة (4/4)",
        headline: "رد البال من فخ تاريخ الشراء (Prorata Temporis)",
        highlightBox: "Annuité 1ère année = VO × Taux × (m / 12)",
        point1: "إلا تشرات الآلة وسط العام (مثلاً 01/04)، كتحسب فقط الشهور اللي دازت (9/12).",
        point2: "أي نهار وسط الشهر كيتحسب الشهر كامل ابتداءً من أول الشهر (مثلاً 18/05 ← كتحسب من ماي).",
        point3: "بغيتي دروس M107 كاملة مع تمارين التسوية؟ الرابط فالبايو.",
        point4: "",
        ctaText: "سجّل البوست عندك للمراجعة",
        handleText: "@gestionbdarija",
      },
    ],
  },
  {
    id: "carousel_m104_facture",
    label: "كاروسيل M104: الفاتورة (Remise & TVA)",
    category: "general",
    slides: [
      {
        theme: "vip_navy",
        layout: "reels_hook",
        badgeText: "M104 · درس مصغر (1/5)",
        headline: "علاش 80% ديال الطلبة كيغلطو فـ حساب TVA ديال الفاتورة؟",
        highlightBox: "مثال: سلعة بـ 10 000 DH وفيها Remise 10% و TVA 20%",
        point1: "بزاف كيحسبو 20% على 10 000 DH نيشان — وهذا خطأ كيضيّع النقطة!",
        point2: "تبع هاد 4 سلايدات باش تفهم الترتيب الصحيح وتضمن النقطة",
        point3: "",
        point4: "",
        ctaText: "اسحب لليسار باش تشوف الشرح والمثال ◀",
        handleText: "@gestionbdarija",
      },
      {
        theme: "vip_navy",
        layout: "mini_lesson",
        badgeText: "M104 · المنطق (2/5)",
        headline: "أول حاجة فهم علاش كاين هاد الترتيب؟",
        highlightBox: "القاعدة: الضريبة كتحسب على الفلوس الحقيقية اللي غتخلص",
        point1: "Remise (التخفيض التجاري) كيتعطى للزبون حيت شرا كمية كبيرة ولا زبون وفيّ — يعني الثمن الحقيقي نقص.",
        point2: "الدولة ما يمكنش تحسب عليك TVA على فلوس ما بعتيش بيهم! داكشي علاش كننقصو التخفيضات قبل الضريبة.",
        point3: "Net Commercial = Montant Brut - Remise/Rabais/Ristourne",
        point4: "ديما بدا بالـ Commercial، عاد الـ Financier (Escompte)، وفي اللخر TVA.",
        ctaText: "اسحب للمثال التطبيقي بالأرقام ◀",
        handleText: "@gestionbdarija",
      },
      {
        theme: "vip_navy",
        layout: "roadmap",
        badgeText: "M104 · تطبيق بالأرقام (3/5)",
        headline: "حلّ المثال خطوة بخطوة (سلعة 10 000 DH)",
        highlightBox: "معطيات: Brut = 10 000 DH | Remise = 10% | TVA = 20%",
        point1: "Montant Brut = 10 000 DH (الثمن الخام قبل أي تخفيض)",
        point2: "Remise 10% = 10 000 × 10% = 1 000 DH (كنقصوها هي اللولة)",
        point3: "Net Commercial = 10 000 - 1 000 = 9 000 DH (هذا هو الأساس)",
        point4: "TVA 20% = 9 000 × 20% = 1 800 DH ← Total TTC = 10 800 DH",
        ctaText: "شوف الفخ اللي كيطيحو فيه فالامتحان ◀",
        handleText: "@gestionbdarija",
      },
      {
        theme: "vip_navy",
        layout: "versus_trap",
        badgeText: "M104 · فخ الامتحان (4/5)",
        headline: "رد البال فـ l'examen من هاد الغلط!",
        highlightBox: "الـ Remise ما كتتسجلش فـ حساب بوحدها داخل Facture Doit",
        point1: "تحسب TVA على Brut (10 000) أو تسجّل Remise فـ حساب مستقل داخل فاتورة الشراء العادية.",
        point2: "في Facture Doit: كنحسبو كلشي فالسلسلة وكنسجلو فقط Net Commercial (9 000) فـ 6111.",
        point3: "ونزيدو TVA (1 800) فـ 34552، والمجموع (10 800) فـ 4411 أو 5141.",
        point4: "",
        ctaText: "سلايد أخير: الزبدة للحفظ ◀",
        handleText: "@gestionbdarija",
      },
      {
        theme: "vip_navy",
        layout: "tip_card",
        badgeText: "M104 · الخلاصة (5/5)",
        headline: "3 قواعد ذهبية احفظها لأي فاتورة فـ الامتحان",
        highlightBox: "Brut ➔ Net Commercial ➔ Net Financier ➔ TVA ➔ TTC",
        point1: "ديما خصم التخفيضات التجارية والمالية قبل ما تضرب فـ 20% ديال TVA.",
        point2: "الـ Remise فـ Facture Doit كتنقص الثمن وما كتدخلش للقيد اليومي.",
        point3: "بغيتي تمارين أكثر مصححة خطوة بخطوة؟ جرب المنصة مجاناً.",
        point4: "",
        ctaText: "سجّل البوست للمراجعة · الرابط فالبايو",
        handleText: "@gestionbdarija",
      },
    ],
  },
  {
    id: "carousel_m103_management",
    label: "كاروسيل M103: Efficacité vs Efficience",
    category: "general",
    slides: [
      {
        theme: "emerald_pro",
        layout: "reels_hook",
        badgeText: "M103 · درس مصغر (1/4)",
        headline: "تقدر توصل للهدف ديالك وتكون خاسر فـ الشركة! كيفاش؟",
        highlightBox: "السر فـ الفرق بين Efficacité و Efficience",
        point1: "هاد السؤال كيتحط بزاف فـ امتحانات Management و Analyse",
        point2: "أجي تفهمهم بمثال مغربي بسيط عمرك ما تنساه",
        point3: "",
        point4: "",
        ctaText: "اسحب لليسار باش تشوف المثال ◀",
        handleText: "@gestionbdarija",
      },
      {
        theme: "emerald_pro",
        layout: "mini_lesson",
        badgeText: "M103 · الفهم (2/4)",
        headline: "تخيل جوج شركات كيصنعو نفس الطابلة",
        highlightBox: "الهدف: نصنعو 100 طابلة فـ سيمانة وحدة",
        point1: "الشركة A صاوبات 100 طابلة، ولكن ضيّعات الخشب وخدّمات ساعات إضافية غالية = دارت Efficacité بلا Efficience.",
        point2: "الشركة B صاوبات نفس 100 طابلة فأقل وقت وبلا ضياع للخشب = هنا جمعات بين Efficacité و Efficience.",
        point3: "Efficacité = واش حققنا الهدف؟ (Objectifs atteints / Objectifs fixés)",
        point4: "Efficience = بأقل تكلفة وموارد؟ (Résultats / Moyens utilisés)",
        ctaText: "اسحب للمقارنة المباشرة ◀",
        handleText: "@gestionbdarija",
      },
      {
        theme: "emerald_pro",
        layout: "versus_trap",
        badgeText: "M103 · مقارنة الامتحان (3/4)",
        headline: "عقل على كلمة واحدة كتميز كل مفهوم!",
        highlightBox: "Efficacité = النتيجة فقط | Efficience = النتيجة + الاقتصاد فالموارد",
        point1: "Efficacité (الفعالية): كتقيس غير واش وصلنا للهدف ولا لا، واخا نصرفو ميزانية مضوبلة.",
        point2: "Efficience (الكفاءة/النجاعة): كتقيس جودة استغلال الموارد (الوقت، الفلوس، الماتريال).",
        point3: "المقاولة الناجحة فـ الامتحان خاصها تجمعهم بجوج = Performance.",
        point4: "",
        ctaText: "شوف الخلاصة النهائية ◀",
        handleText: "@gestionbdarija",
      },
      {
        theme: "emerald_pro",
        layout: "tip_card",
        badgeText: "M103 · الخلاصة (4/4)",
        headline: "كيفاش تجاوب فـ étude de cas فـ 10 ثواني؟",
        highlightBox: "Performance = Efficacité + Efficience",
        point1: "إلا لقيتي فالتمرين 'Chiffre d'affaires atteint' ← هضر على Efficacité.",
        point2: "إلا لقيتي 'Réduction des coûts / gain de temps' ← هضر على Efficience.",
        point3: "بغيتي دروس Management كاملة بالدارجة؟ الرابط فالبايو.",
        point4: "",
        ctaText: "سجّل البوست عندك باش تراجعو قبل الفرض",
        handleText: "@gestionbdarija",
      },
    ],
  },
];

export function parseInstagramDesignJson(
  rawJson: string,
  fallback: InstagramDesignState
): InstagramDesignState {
  const parsed = JSON.parse(rawJson) as unknown;
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("ملف JSON خاص يكون عبارة عن Object صالح.");
  }

  const src = parsed as Record<string, unknown>;
  const validFormats = Object.keys(INSTAGRAM_FORMATS) as InstagramFormatId[];
  const validThemes = Object.keys(INSTAGRAM_THEMES) as InstagramThemeId[];
  const validLayouts: InstagramLayoutId[] = [
    "tip_card",
    "roadmap",
    "versus_trap",
    "mini_lesson",
    "reels_hook",
    "acct_journal",
    "acct_t_account",
    "acct_bilan",
    "acct_table",
  ];

  const format =
    typeof src.format === "string" && validFormats.includes(src.format as InstagramFormatId)
      ? (src.format as InstagramFormatId)
      : fallback.format;

  const theme =
    typeof src.theme === "string" && validThemes.includes(src.theme as InstagramThemeId)
      ? (src.theme as InstagramThemeId)
      : fallback.theme;

  const layout =
    typeof src.layout === "string" && validLayouts.includes(src.layout as InstagramLayoutId)
      ? (src.layout as InstagramLayoutId)
      : fallback.layout;

  const pointsArr = Array.isArray(src.points)
    ? src.points.map((p) => (typeof p === "string" ? p : String(p ?? "")))
    : null;

  const str = (val: unknown, alt: string) =>
    typeof val === "string" ? val : val === null || val === undefined ? alt : String(val);

  const headline = str(src.headline, fallback.headline);
  if (!headline.trim()) {
    throw new Error("خاص يكون حقل 'headline' موجود وعامر.");
  }

  let accountingData: InstagramAccountingData | undefined = fallback.accountingData;
  if (src.accountingData && typeof src.accountingData === "object" && !Array.isArray(src.accountingData)) {
    const ad = src.accountingData as Record<string, unknown>;
    const rawRows = Array.isArray(ad.rows) ? ad.rows : [];
    const parsedRows: InstagramAccountingRow[] = rawRows
      .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === "object"))
      .map((r) => {
        const sVal = str(r.side, "");
        const side =
          sVal === "D" || sVal === "C" || sVal === "L" || sVal === "R" ? sVal : undefined;
        return {
          col1: str(r.col1, ""),
          col2: str(r.col2, ""),
          col3: str(r.col3, ""),
          col4: r.col4 !== undefined ? str(r.col4, "") : undefined,
          side,
          highlight: Boolean(r.highlight),
        };
      });

    accountingData = {
      dateOrCode: str(ad.dateOrCode, ""),
      leftTitle: str(ad.leftTitle, "Débit (+)"),
      rightTitle: str(ad.rightTitle, "Crédit (-)"),
      headers: Array.isArray(ad.headers) ? ad.headers.map((h) => str(h, "")) : [],
      rows: parsedRows.length > 0 ? parsedRows : DEFAULT_ACCOUNTING_DATA.rows,
      summaryLine: str(ad.summaryLine, ""),
      darijaNote: str(ad.darijaNote, ""),
    };
  }

  return {
    format,
    theme,
    layout,
    showSafeZone:
      typeof src.showSafeZone === "boolean" ? src.showSafeZone : fallback.showSafeZone,
    badgeText: str(src.badgeText, fallback.badgeText),
    headline,
    highlightBox: src.highlightBox !== undefined ? str(src.highlightBox, "") : fallback.highlightBox,
    point1: pointsArr ? (pointsArr[0] ?? "") : str(src.point1, fallback.point1),
    point2: pointsArr ? (pointsArr[1] ?? "") : str(src.point2, fallback.point2),
    point3: pointsArr ? (pointsArr[2] ?? "") : str(src.point3, fallback.point3),
    point4: pointsArr ? (pointsArr[3] ?? "") : src.point4 !== undefined ? str(src.point4, "") : fallback.point4,
    ctaText: str(src.ctaText, fallback.ctaText),
    handleText: str(src.handleText, fallback.handleText),
    accountingData,
  };
}

export function parseInstagramCarouselJson(
  rawJson: string,
  fallback: InstagramDesignState
): InstagramDesignState[] {
  const parsed = JSON.parse(rawJson) as unknown;
  if (Array.isArray(parsed)) {
    if (parsed.length === 0) {
      throw new Error("قائمة السلايدات فارغة.");
    }
    return parsed.map((item) =>
      parseInstagramDesignJson(JSON.stringify(item), fallback)
    );
  }

  if (!parsed || typeof parsed !== "object") {
    throw new Error("كود JSON خاص يكون Object أو قائمة سلايدات.");
  }

  const obj = parsed as Record<string, unknown>;
  if (Array.isArray(obj.slides)) {
    if (obj.slides.length === 0) {
      throw new Error('حقل "slides" خاصو يحتوي على سلايد واحد على الأقل.');
    }
    const baseFallback: InstagramDesignState = {
      ...fallback,
      format:
        typeof obj.format === "string" && obj.format in INSTAGRAM_FORMATS
          ? (obj.format as InstagramFormatId)
          : fallback.format,
      theme:
        typeof obj.theme === "string" && obj.theme in INSTAGRAM_THEMES
          ? (obj.theme as InstagramThemeId)
          : fallback.theme,
      handleText:
        typeof obj.handleText === "string" && obj.handleText.trim()
          ? obj.handleText
          : fallback.handleText,
    };

    return obj.slides.map((slide) => {
      const slideObj =
        slide && typeof slide === "object" && !Array.isArray(slide)
          ? (slide as Record<string, unknown>)
          : {};
      return parseInstagramDesignJson(
        JSON.stringify({
          format: baseFallback.format,
          theme: baseFallback.theme,
          handleText: baseFallback.handleText,
          ...slideObj,
        }),
        baseFallback
      );
    });
  }

  return [parseInstagramDesignJson(rawJson, fallback)];
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const paragraphs = clean.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmedPara = para.trim();
    if (!trimmedPara) continue;
    const words = trimmedPara.split(/\s+/);
    let currentLine = "";

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth || !currentLine) {
        currentLine = candidate;
      } else {
        lines.push(currentLine);
        currentLine = word;
      }
    }
    if (currentLine) {
      lines.push(currentLine);
    }
  }

  return lines;
}

function drawLinesRtl(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  x: number,
  startY: number,
  lineHeight: number,
  align: CanvasTextAlign = "right"
): number {
  ctx.textAlign = align;
  ctx.direction = "rtl";
  let y = startY;
  for (const line of lines) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
  return y;
}

export function renderInstagramPostToCanvas(
  canvas: HTMLCanvasElement,
  design: InstagramDesignState,
  options?: {
    includeSafeZoneOverlay?: boolean;
    slideIndex?: number;
    totalSlides?: number;
  }
): void {
  const format = INSTAGRAM_FORMATS[design.format];
  const theme = INSTAGRAM_THEMES[design.theme];
  const W = format.width;
  const H = format.height;

  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.save();
  ctx.textBaseline = "top";

  // 1. Background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, theme.bgStart);
  bgGrad.addColorStop(1, theme.bgEnd);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // 2. Subtle architectural grid
  ctx.strokeStyle = theme.gridColor;
  ctx.lineWidth = 1.5;
  const gridStep = 90;
  for (let gx = gridStep; gx < W; gx += gridStep) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = gridStep; gy < H; gy += gridStep) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  // 3. Soft decorative corner glow (subtle, editorial)
  const glowGrad = ctx.createRadialGradient(W * 0.15, H * 0.14, 20, W * 0.15, H * 0.14, 460);
  glowGrad.addColorStop(0, theme.isDark ? "rgba(251,191,36,0.16)" : "rgba(37,99,235,0.10)");
  glowGrad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glowGrad;
  ctx.fillRect(0, 0, W, H);

  // Determine safe padding depending on format (Reels needs extra top/bottom breathing room)
  const isReels = design.format === "reels_cover";
  const isSquare = design.format === "post_square";
  const padX = 76;
  const topPad = isReels ? 245 : isSquare ? 68 : 78;
  const bottomPad = isReels ? 295 : isSquare ? 68 : 78;
  const contentW = W - padX * 2;
  const rightX = W - padX;

  // 4. Top Brand Lockup ("GB" mark + "Gestion Bdarija" + Module/Kicker tag)
  const brandY = topPad;
  const logoSize = 62;
  drawRoundedRect(ctx, rightX - logoSize, brandY, logoSize, logoSize, 16);
  ctx.fillStyle = theme.accent;
  ctx.fill();

  ctx.fillStyle = theme.accentText;
  ctx.font = "900 28px 'Cairo', sans-serif";
  ctx.textAlign = "center";
  ctx.direction = "ltr";
  ctx.fillText("GB", rightX - logoSize / 2, brandY + 15);

  ctx.fillStyle = theme.textPrimary;
  ctx.font = "900 30px 'Cairo', sans-serif";
  ctx.textAlign = "right";
  ctx.direction = "ltr";
  ctx.fillText("Gestion Bdarija", rightX - logoSize - 18, brandY + 4);

  ctx.fillStyle = theme.textMuted;
  ctx.font = "700 20px 'Cairo', sans-serif";
  ctx.direction = "rtl";
  ctx.fillText("التسيير والمحاسبة بالدارجة", rightX - logoSize - 18, brandY + 38);

  // Module / Kicker badge on left side of header
  if (design.badgeText.trim()) {
    ctx.font = "800 22px 'Cairo', sans-serif";
    ctx.direction = "rtl";
    const badgeLabel = design.badgeText.trim();
    const badgeW = Math.min(contentW * 0.5, ctx.measureText(badgeLabel).width + 44);
    const badgeH = 48;
    const badgeX = padX;
    const badgeY = brandY + 7;
    drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 14);
    ctx.fillStyle = theme.badgeBg;
    ctx.fill();

    ctx.fillStyle = theme.badgeText;
    ctx.textAlign = "center";
    ctx.fillText(badgeLabel, badgeX + badgeW / 2, badgeY + 11, badgeW - 20);
  }

  // Hairline divider under header
  const headerBottomY = brandY + 86;
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, headerBottomY);
  ctx.lineTo(rightX, headerBottomY);
  ctx.stroke();

  // 5. Bottom Footer / CTA Bar (anchored cleanly above bottomPad)
  const footerH = 92;
  const footerY = H - bottomPad - footerH;
  drawRoundedRect(ctx, padX, footerY, contentW, footerH, 22);
  ctx.fillStyle = theme.ctaBg;
  ctx.fill();

  const totalSlides = options?.totalSlides ?? 1;
  const slideIndex = options?.slideIndex ?? 0;
  const hasCarouselDots = totalSlides > 1;

  ctx.fillStyle = theme.ctaText;
  ctx.font = "800 26px 'Cairo', sans-serif";
  ctx.textAlign = "right";
  ctx.direction = "rtl";
  ctx.fillText(
    design.ctaText.trim() || "ابدأ دابا فـ منصة Gestion Bdarija",
    rightX - 30,
    footerY + 30,
    contentW - (hasCarouselDots ? 380 : 280)
  );

  if (hasCarouselDots) {
    // Draw subtle progress pills inside footer left-center before handle
    const dotY = footerY + footerH / 2 - 5;
    const dotStartX = padX + 240;
    for (let i = 0; i < totalSlides; i += 1) {
      const isActive = i === slideIndex;
      const pillW = isActive ? 26 : 10;
      const offset = Array.from({ length: i }).reduce<number>(
        (acc, _, idx) => acc + (idx === slideIndex ? 32 : 16),
        0
      );
      drawRoundedRect(ctx, dotStartX + offset, dotY, pillW, 10, 5);
      ctx.fillStyle = isActive
        ? theme.ctaText
        : theme.isDark
        ? "rgba(255,255,255,0.35)"
        : "rgba(15,23,42,0.28)";
      ctx.fill();
    }
  }

  if (design.handleText.trim()) {
    ctx.font = "700 24px 'IBM Plex Mono', monospace";
    ctx.textAlign = "left";
    ctx.direction = "ltr";
    ctx.fillText(design.handleText.trim(), padX + 28, footerY + 32, 220);
  }

  // 6. Main Content Zone (between headerBottomY and footerY)
  let cursorY = headerBottomY + (isSquare ? 30 : 40);
  const maxContentBottomY = footerY - 26;

  if (design.layout === "reels_hook") {
    // REELS HOOK LAYOUT: Vertically centered inside the 1080x1080 / 4:5 center safe area!
    const safeCenterTop = Math.max(cursorY, H * 0.25);
    const safeCenterBottom = Math.min(maxContentBottomY, H * 0.74);
    const safeSpan = safeCenterBottom - safeCenterTop;

    ctx.font = "900 58px 'Cairo', sans-serif";
    const headlineLines = wrapTextLines(ctx, design.headline, contentW);
    const headlineH = headlineLines.length * 78;

    const hasHighlight = Boolean(design.highlightBox.trim());
    const highlightH = hasHighlight ? 104 : 0;

    const bullets = [design.point1, design.point2, design.point3]
      .map((p) => p.trim())
      .filter(Boolean);
    const bulletsH = bullets.length * 56;

    const totalBlockH =
      headlineH + (hasHighlight ? 28 + highlightH : 0) + (bullets.length ? 30 + bulletsH : 0);
    let y = safeCenterTop + Math.max(0, (safeSpan - totalBlockH) / 2);

    ctx.fillStyle = theme.textPrimary;
    ctx.font = "900 58px 'Cairo', sans-serif";
    y = drawLinesRtl(ctx, headlineLines, rightX, y, 78, "right");

    if (hasHighlight) {
      y += 22;
      drawRoundedRect(ctx, padX, y, contentW, highlightH, 22);
      ctx.fillStyle = theme.cardBg;
      ctx.fill();
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = theme.accent;
      ctx.font = "800 32px 'Cairo', sans-serif";
      ctx.textAlign = "center";
      ctx.direction = "rtl";
      ctx.fillText(design.highlightBox.trim(), W / 2, y + 32, contentW - 56);
      y += highlightH;
    }

    if (bullets.length > 0) {
      y += 28;
      ctx.font = "700 28px 'Cairo', sans-serif";
      for (const b of bullets) {
        if (y + 44 > maxContentBottomY) break;
        drawRoundedRect(ctx, rightX - 18, y + 12, 14, 14, 4);
        ctx.fillStyle = theme.accent;
        ctx.fill();

        ctx.fillStyle = theme.textMuted;
        ctx.textAlign = "right";
        ctx.direction = "rtl";
        ctx.fillText(b, rightX - 36, y, contentW - 44);
        y += 56;
      }
    }
  } else {
    const isAcctLayout =
      design.layout === "acct_journal" ||
      design.layout === "acct_t_account" ||
      design.layout === "acct_bilan" ||
      design.layout === "acct_table";
    // HEADLINE (shared across tip_card, roadmap, versus_trap, mini_lesson, and accounting tables)
    const headlineSize = isAcctLayout ? (isSquare ? 34 : 38) : isSquare ? 44 : 50;
    const headlineLH = isAcctLayout ? (isSquare ? 46 : 52) : isSquare ? 62 : 70;
    ctx.fillStyle = theme.textPrimary;
    ctx.font = `900 ${headlineSize}px 'Cairo', sans-serif`;
    const headlineLines = wrapTextLines(ctx, design.headline, contentW);
    cursorY = drawLinesRtl(ctx, headlineLines, rightX, cursorY, headlineLH, "right");
    cursorY += isAcctLayout ? 14 : isSquare ? 18 : 26;

    // HIGHLIGHT BOX
    if (design.highlightBox.trim()) {
      ctx.font = "800 29px 'Cairo', sans-serif";
      const hLines = wrapTextLines(ctx, design.highlightBox, contentW - 64);
      const boxH = Math.max(76, hLines.length * 42 + 34);
      drawRoundedRect(ctx, padX, cursorY, contentW, boxH, 20);
      ctx.fillStyle = theme.cardBg;
      ctx.fill();
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = theme.isDark ? theme.badgeText : theme.accent;
      drawLinesRtl(
        ctx,
        hLines,
        W / 2,
        cursorY + (boxH - hLines.length * 42) / 2 + 2,
        42,
        "center"
      );
      cursorY += boxH + (isSquare ? 20 : 28);
    }

    if (
      design.layout === "acct_journal" ||
      design.layout === "acct_t_account" ||
      design.layout === "acct_bilan" ||
      design.layout === "acct_table"
    ) {
      const acct = design.accountingData ?? DEFAULT_ACCOUNTING_DATA;
      const hasNote = Boolean(acct.darijaNote.trim());
      let noteH = 0;
      let noteLines: string[] = [];

      if (hasNote) {
        ctx.font = "700 22px 'Cairo', sans-serif";
        noteLines = wrapTextLines(ctx, acct.darijaNote, contentW - 60).slice(0, 3);
        noteH = Math.max(82, noteLines.length * 32 + 30);
      }

      const tableH = Math.max(260, maxContentBottomY - cursorY - (hasNote ? noteH + 18 : 0));
      const tableY = cursorY;

      // Outer accounting card
      drawRoundedRect(ctx, padX, tableY, contentW, tableH, 22);
      ctx.fillStyle = theme.isDark ? "rgba(15,23,42,0.85)" : "#ffffff";
      ctx.fill();
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Top dark/accent bar
      const topBarH = 56;
      drawRoundedRect(ctx, padX, tableY, contentW, topBarH, 20);
      ctx.fillStyle = theme.isDark ? "rgba(255,255,255,0.08)" : "#eff6ff";
      ctx.fill();

      const headerTitleMap: Record<string, string> = {
        acct_journal: `Livre-Journal · ${acct.dateOrCode || "Opération"}`,
        acct_t_account: `Compte en T · ${acct.dateOrCode || "5141"}`,
        acct_bilan: `Bilan Comptable · ${acct.dateOrCode || "Exercice"}`,
        acct_table: acct.dateOrCode || "Tableau Comptable",
      };

      ctx.fillStyle = theme.isDark ? theme.accent : theme.accent;
      ctx.font = "800 23px 'IBM Plex Mono', 'Cairo', monospace";
      ctx.textAlign = "center";
      ctx.direction = "ltr";
      ctx.fillText(headerTitleMap[design.layout], W / 2, tableY + 16, contentW - 44);

      const summaryBarH = acct.summaryLine.trim() ? 54 : 0;
      const bodyTop = tableY + topBarH + 6;
      const bodyBottom = tableY + tableH - summaryBarH - 8;
      const bodyH = Math.max(140, bodyBottom - bodyTop);

      if (design.layout === "acct_journal") {
        // 4 columns LTR: Code | Comptes | Débit | Crédit
        const codeW = 132;
        const debitW = 165;
        const creditW = 165;
        const labelW = contentW - codeW - debitW - creditW;

        const xCode = padX;
        const xLabel = xCode + codeW;
        const xDebit = xLabel + labelW;
        const xCredit = xDebit + debitW;

        // Column header row
        const colHdrH = 44;
        ctx.fillStyle = theme.isDark ? "rgba(255,255,255,0.05)" : "#f8fafc";
        ctx.fillRect(padX + 2, bodyTop, contentW - 4, colHdrH);

        ctx.fillStyle = theme.textMuted;
        ctx.font = "800 20px 'Cairo', sans-serif";
        ctx.direction = "ltr";
        ctx.textAlign = "center";
        ctx.fillText("Cpte", xCode + codeW / 2, bodyTop + 11);
        ctx.textAlign = "left";
        ctx.fillText("Comptes & Intitulés", xLabel + 16, bodyTop + 11);
        ctx.textAlign = "right";
        ctx.fillText("Débit", xDebit + debitW - 14, bodyTop + 11);
        ctx.fillText("Crédit", xCredit + creditW - 16, bodyTop + 11);

        // Vertical column dividers
        ctx.strokeStyle = theme.cardBorder;
        ctx.lineWidth = 1.5;
        [xLabel, xDebit, xCredit].forEach((vx) => {
          ctx.beginPath();
          ctx.moveTo(vx, bodyTop);
          ctx.lineTo(vx, bodyBottom);
          ctx.stroke();
        });
        // Header bottom line
        ctx.beginPath();
        ctx.moveTo(padX + 2, bodyTop + colHdrH);
        ctx.lineTo(rightX - 2, bodyTop + colHdrH);
        ctx.stroke();

        const rows = acct.rows.slice(0, 6);
        const rowAreaH = bodyH - colHdrH;
        const rowH = Math.min(72, Math.floor(rowAreaH / Math.max(1, rows.length)));

        rows.forEach((r, idx) => {
          const ry = bodyTop + colHdrH + idx * rowH;
          if (idx > 0) {
            ctx.strokeStyle = theme.isDark ? "rgba(255,255,255,0.08)" : "#e2e8f0";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(padX + 4, ry);
            ctx.lineTo(rightX - 4, ry);
            ctx.stroke();
          }

          const isCredit = r.side === "C";
          const textY = ry + Math.max(10, (rowH - 26) / 2);

          ctx.fillStyle = theme.isDark ? theme.badgeText : theme.accent;
          ctx.font = "700 22px 'IBM Plex Mono', monospace";
          ctx.textAlign = "center";
          ctx.direction = "ltr";
          ctx.fillText(r.col1, xCode + codeW / 2, textY, codeW - 16);

          ctx.fillStyle = theme.textPrimary;
          ctx.font = "700 22px 'Cairo', sans-serif";
          ctx.textAlign = "left";
          const accountLabel = isCredit ? `    à  ${r.col2}` : r.col2;
          ctx.fillText(accountLabel, xLabel + 14, textY - 2, labelW - 28);

          ctx.font = "700 21px 'IBM Plex Mono', monospace";
          ctx.textAlign = "right";
          if (r.col3.trim()) {
            ctx.fillStyle = theme.isDark ? "#93c5fd" : "#1d4ed8";
            ctx.fillText(r.col3, xDebit + debitW - 14, textY, debitW - 20);
          }
          if (r.col4?.trim()) {
            ctx.fillStyle = theme.isDark ? "#6ee7b7" : "#047857";
            ctx.fillText(r.col4, xCredit + creditW - 16, textY, creditW - 20);
          }
        });
      } else if (design.layout === "acct_t_account") {
        const midX = W / 2;
        const colHdrH = 48;

        // T top bar
        ctx.fillStyle = theme.isDark ? "#93c5fd" : "#1d4ed8";
        ctx.font = "900 23px 'Cairo', sans-serif";
        ctx.textAlign = "center";
        ctx.direction = "rtl";
        ctx.fillText(acct.leftTitle || "Débit (+)", padX + contentW * 0.25, bodyTop + 10);

        ctx.fillStyle = theme.isDark ? "#fca5a5" : "#b91c1c";
        ctx.fillText(acct.rightTitle || "Crédit (-)", padX + contentW * 0.75, bodyTop + 10);

        // Big T lines
        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(padX + 20, bodyTop + colHdrH);
        ctx.lineTo(rightX - 20, bodyTop + colHdrH);
        ctx.moveTo(midX, bodyTop + colHdrH);
        ctx.lineTo(midX, bodyBottom - 6);
        ctx.stroke();

        const leftRows = acct.rows.filter((r) => r.side === "D" || r.side === "L");
        const rightRows = acct.rows.filter((r) => r.side === "C" || r.side === "R");
        const maxRows = Math.max(leftRows.length, rightRows.length, 1);
        const rowH = Math.min(64, Math.floor((bodyH - colHdrH - 12) / maxRows));
        const halfW = contentW / 2 - 28;

        leftRows.slice(0, 6).forEach((r, idx) => {
          const ry = bodyTop + colHdrH + 14 + idx * rowH;
          ctx.fillStyle = theme.textPrimary;
          ctx.font = "700 20px 'Cairo', sans-serif";
          ctx.textAlign = "left";
          ctx.direction = "ltr";
          ctx.fillText(r.col1, padX + 22, ry, halfW - 140);

          ctx.fillStyle = theme.isDark ? "#93c5fd" : "#1d4ed8";
          ctx.font = "700 20px 'IBM Plex Mono', monospace";
          ctx.textAlign = "right";
          ctx.fillText(r.col2, midX - 18, ry + 2, 130);
        });

        rightRows.slice(0, 6).forEach((r, idx) => {
          const ry = bodyTop + colHdrH + 14 + idx * rowH;
          ctx.fillStyle = theme.textPrimary;
          ctx.font = "700 20px 'Cairo', sans-serif";
          ctx.textAlign = "left";
          ctx.direction = "ltr";
          ctx.fillText(r.col1, midX + 18, ry, halfW - 140);

          ctx.fillStyle = theme.isDark ? "#fca5a5" : "#b91c1c";
          ctx.font = "700 20px 'IBM Plex Mono', monospace";
          ctx.textAlign = "right";
          ctx.fillText(r.col2, rightX - 22, ry + 2, 130);
        });
      } else if (design.layout === "acct_bilan") {
        const midX = W / 2;
        const colHdrH = 48;

        ctx.fillStyle = theme.isDark ? "rgba(59,130,246,0.18)" : "#dbeafe";
        ctx.fillRect(padX + 2, bodyTop, contentW / 2 - 2, colHdrH);
        ctx.fillStyle = theme.isDark ? "rgba(16,185,129,0.18)" : "#d1fae5";
        ctx.fillRect(midX, bodyTop, contentW / 2 - 2, colHdrH);

        ctx.font = "900 22px 'Cairo', sans-serif";
        ctx.textAlign = "center";
        ctx.direction = "rtl";
        ctx.fillStyle = theme.isDark ? "#93c5fd" : "#1d4ed8";
        ctx.fillText(acct.leftTitle || "ACTIF (الاستعمالات)", padX + contentW * 0.25, bodyTop + 11);

        ctx.fillStyle = theme.isDark ? "#6ee7b7" : "#047857";
        ctx.fillText(acct.rightTitle || "PASSIF (المصادر)", padX + contentW * 0.75, bodyTop + 11);

        ctx.strokeStyle = theme.cardBorder;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(midX, bodyTop);
        ctx.lineTo(midX, bodyBottom);
        ctx.moveTo(padX + 2, bodyTop + colHdrH);
        ctx.lineTo(rightX - 2, bodyTop + colHdrH);
        ctx.stroke();

        const leftRows = acct.rows.filter((r) => r.side === "L" || r.side === "D");
        const rightRows = acct.rows.filter((r) => r.side === "R" || r.side === "C");
        const maxRows = Math.max(leftRows.length, rightRows.length, 1);
        const rowH = Math.min(72, Math.floor((bodyH - colHdrH - 12) / maxRows));

        const renderBilanCol = (
          items: InstagramAccountingRow[],
          colStartX: number,
          colEndX: number,
          amountColor: string
        ) => {
          items.slice(0, 6).forEach((r, idx) => {
            const ry = bodyTop + colHdrH + 10 + idx * rowH;
            if (r.col1.trim()) {
              drawRoundedRect(ctx, colStartX + 12, ry + 4, 58, 30, 8);
              ctx.fillStyle = theme.badgeBg;
              ctx.fill();
              ctx.fillStyle = theme.badgeText;
              ctx.font = "800 16px 'IBM Plex Mono', monospace";
              ctx.textAlign = "center";
              ctx.direction = "ltr";
              ctx.fillText(r.col1, colStartX + 41, ry + 11, 52);
            }

            const labelX = r.col1.trim() ? colStartX + 80 : colStartX + 14;
            const availLabelW = colEndX - labelX - 135;
            ctx.fillStyle = theme.textPrimary;
            ctx.font = "700 19px 'Cairo', sans-serif";
            ctx.textAlign = "left";
            ctx.direction = "ltr";
            ctx.fillText(r.col2, labelX, ry + 7, Math.max(80, availLabelW));

            ctx.fillStyle = amountColor;
            ctx.font = "700 19px 'IBM Plex Mono', monospace";
            ctx.textAlign = "right";
            ctx.fillText(r.col3, colEndX - 12, ry + 9, 125);
          });
        };

        renderBilanCol(leftRows, padX, midX, theme.isDark ? "#93c5fd" : "#1d4ed8");
        renderBilanCol(rightRows, midX, rightX, theme.isDark ? "#6ee7b7" : "#047857");
      } else {
        // Generic Structured Accounting Table (2 to 4 columns)
        const headers = acct.headers.length >= 2 ? acct.headers.slice(0, 4) : ["Élément", "Montant"];
        const cols = headers.length;
        const colW = contentW / cols;
        const colHdrH = 46;

        ctx.fillStyle = theme.isDark ? "rgba(255,255,255,0.06)" : "#f1f5f9";
        ctx.fillRect(padX + 2, bodyTop, contentW - 4, colHdrH);

        ctx.fillStyle = theme.isDark ? theme.badgeText : theme.accent;
        ctx.font = "900 20px 'Cairo', sans-serif";
        ctx.direction = "ltr";
        headers.forEach((h, cIdx) => {
          ctx.textAlign = cIdx === 0 ? "left" : cIdx === cols - 1 ? "right" : "center";
          const hx =
            cIdx === 0
              ? padX + 18
              : cIdx === cols - 1
              ? rightX - 18
              : padX + colW * cIdx + colW / 2;
          ctx.fillText(h, hx, bodyTop + 12, colW - 22);
        });

        ctx.strokeStyle = theme.cardBorder;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(padX + 2, bodyTop + colHdrH);
        ctx.lineTo(rightX - 2, bodyTop + colHdrH);
        ctx.stroke();

        const rows = acct.rows.slice(0, 7);
        const rowH = Math.min(64, Math.floor((bodyH - colHdrH - 8) / Math.max(1, rows.length)));

        rows.forEach((r, idx) => {
          const ry = bodyTop + colHdrH + idx * rowH;
          if (r.highlight) {
            ctx.fillStyle = theme.isDark ? "rgba(251,191,36,0.14)" : "#fef3c7";
            ctx.fillRect(padX + 4, ry + 2, contentW - 8, rowH - 4);
          } else if (idx % 2 === 1) {
            ctx.fillStyle = theme.isDark ? "rgba(255,255,255,0.025)" : "#f8fafc";
            ctx.fillRect(padX + 4, ry, contentW - 8, rowH);
          }

          const cells = [r.col1, r.col2, r.col3, r.col4 ?? ""].slice(0, cols);
          cells.forEach((val, cIdx) => {
            ctx.fillStyle = r.highlight
              ? theme.isDark
                ? theme.accent
                : "#92400e"
              : theme.textPrimary;
            ctx.font =
              cIdx === 0
                ? `${r.highlight ? "900" : "700"} 21px 'Cairo', sans-serif`
                : `${r.highlight ? "800" : "700"} 20px 'IBM Plex Mono', monospace`;
            ctx.textAlign = cIdx === 0 ? "left" : cIdx === cols - 1 ? "right" : "center";
            ctx.direction = "ltr";
            const cx =
              cIdx === 0
                ? padX + 18
                : cIdx === cols - 1
                ? rightX - 18
                : padX + colW * cIdx + colW / 2;
            ctx.fillText(val, cx, ry + Math.max(10, (rowH - 24) / 2), colW - 22);
          });
        });
      }

      // Summary bar inside bottom of accounting table
      if (acct.summaryLine.trim()) {
        const sumY = tableY + tableH - summaryBarH;
        drawRoundedRect(ctx, padX + 10, sumY + 4, contentW - 20, summaryBarH - 12, 12);
        ctx.fillStyle = theme.isDark ? "rgba(16,185,129,0.16)" : "#ecfdf5";
        ctx.fill();

        ctx.fillStyle = theme.isDark ? "#6ee7b7" : "#047857";
        ctx.font = "800 20px 'Cairo', sans-serif";
        ctx.textAlign = "center";
        ctx.direction = "ltr";
        ctx.fillText(acct.summaryLine, W / 2, sumY + 13, contentW - 44);
      }

      // Darija Professor Note below the table
      if (hasNote) {
        const noteY = tableY + tableH + 16;
        drawRoundedRect(ctx, padX, noteY, contentW, noteH, 18);
        ctx.fillStyle = theme.cardBg;
        ctx.fill();
        ctx.strokeStyle = theme.cardBorder;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = theme.textPrimary;
        ctx.font = "700 22px 'Cairo', sans-serif";
        drawLinesRtl(
          ctx,
          noteLines,
          rightX - 24,
          noteY + Math.max(14, (noteH - noteLines.length * 32) / 2),
          32,
          "right"
        );
      }
    } else if (design.layout === "mini_lesson") {
      // MINI LESSON LAYOUT: Top Explanation Card + Bottom Practical Example Card
      const explainParts = [design.point1, design.point2].map((s) => s.trim()).filter(Boolean);
      const exampleParts = [design.point3, design.point4].map((s) => s.trim()).filter(Boolean);
      const availH = maxContentBottomY - cursorY;
      const gap = 22;

      const textFontSize = isSquare ? 24 : 26;
      const lh = isSquare ? 36 : 39;

      ctx.font = `600 ${textFontSize}px 'Cairo', sans-serif`;
      const explainWrapped = explainParts.flatMap((part) => [
        ...wrapTextLines(ctx, part, contentW - 60),
        "",
      ]);
      if (explainWrapped[explainWrapped.length - 1] === "") explainWrapped.pop();

      const exampleWrapped = exampleParts.flatMap((part) => [
        ...wrapTextLines(ctx, part, contentW - 60),
        "",
      ]);
      if (exampleWrapped[exampleWrapped.length - 1] === "") exampleWrapped.pop();

      const hasExample = exampleWrapped.length > 0;
      const explainDesiredH = Math.max(170, 74 + explainWrapped.length * lh + 26);
      const exampleDesiredH = hasExample
        ? Math.max(150, 74 + exampleWrapped.length * lh + 24)
        : 0;

      let explainH = explainDesiredH;
      let exampleH = exampleDesiredH;
      if (hasExample && explainH + exampleH + gap > availH) {
        const ratio = availH / (explainH + exampleH + gap);
        explainH = Math.floor(explainH * ratio);
        exampleH = Math.max(120, availH - explainH - gap);
      } else if (!hasExample) {
        explainH = Math.min(availH, Math.max(220, explainDesiredH));
      }

      // Card 1: Logic & Explanation
      drawRoundedRect(ctx, padX, cursorY, contentW, explainH, 22);
      ctx.fillStyle = theme.cardBg;
      ctx.fill();
      ctx.strokeStyle = theme.cardBorder;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = theme.isDark ? theme.badgeText : theme.accent;
      ctx.font = "900 24px 'Cairo', sans-serif";
      ctx.textAlign = "right";
      ctx.direction = "rtl";
      ctx.fillText("💡 الشرح المبسط والمنطق", rightX - 28, cursorY + 22);

      ctx.fillStyle = theme.textPrimary;
      ctx.font = `600 ${textFontSize}px 'Cairo', sans-serif`;
      let ty = cursorY + 68;
      for (const line of explainWrapped) {
        if (ty + lh > cursorY + explainH - 14) break;
        if (!line) {
          ty += Math.floor(lh * 0.35);
          continue;
        }
        ctx.fillText(line, rightX - 28, ty, contentW - 56);
        ty += lh;
      }

      // Card 2: Practical Example / Formula
      if (hasExample) {
        const exY = cursorY + explainH + gap;
        drawRoundedRect(ctx, padX, exY, contentW, exampleH, 22);
        ctx.fillStyle = theme.isDark ? "rgba(16,185,129,0.12)" : "#f0fdf4";
        ctx.fill();
        ctx.strokeStyle = theme.isDark ? "rgba(52,211,153,0.45)" : "#86efac";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = theme.isDark ? "#6ee7b7" : "#047857";
        ctx.font = "900 24px 'Cairo', sans-serif";
        ctx.textAlign = "right";
        ctx.direction = "rtl";
        ctx.fillText("✍️ تطبيق عملي / القاعدة", rightX - 28, exY + 22);

        ctx.fillStyle = theme.textPrimary;
        ctx.font = `700 ${textFontSize}px 'Cairo', sans-serif`;
        let ey = exY + 68;
        for (const line of exampleWrapped) {
          if (ey + lh > exY + exampleH - 12) break;
          if (!line) {
            ey += Math.floor(lh * 0.35);
            continue;
          }
          ctx.fillText(line, rightX - 28, ey, contentW - 56);
          ey += lh;
        }
      }
    } else if (design.layout === "versus_trap") {
      // TWO SIDE-BY-SIDE CARDS: TRAP / MISTAKE vs RIGHT ANSWER
      const gap = 24;
      const colW = (contentW - gap) / 2;
      const boxH = Math.min(430, Math.max(240, maxContentBottomY - cursorY - 10));

      // Right column (in RTL: first concept / common mistake)
      const rightColX = padX + colW + gap;
      drawRoundedRect(ctx, rightColX, cursorY, colW, boxH, 22);
      ctx.fillStyle = theme.isDark ? "rgba(239,68,68,0.12)" : "#fef2f2";
      ctx.fill();
      ctx.strokeStyle = theme.isDark ? "rgba(248,113,113,0.45)" : "#fca5a5";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = theme.isDark ? "#fca5a5" : "#b91c1c";
      ctx.font = "900 26px 'Cairo', sans-serif";
      ctx.textAlign = "right";
      ctx.direction = "rtl";
      ctx.fillText("✕ الخطأ الشائع", rightColX + colW - 28, cursorY + 28);

      ctx.fillStyle = theme.textPrimary;
      ctx.font = "700 25px 'Cairo', sans-serif";
      const errLines = wrapTextLines(ctx, design.point1, colW - 56);
      drawLinesRtl(ctx, errLines, rightColX + colW - 28, cursorY + 84, 38, "right");

      // Left column (in RTL: second concept / correct rule)
      const leftColX = padX;
      drawRoundedRect(ctx, leftColX, cursorY, colW, boxH, 22);
      ctx.fillStyle = theme.isDark ? "rgba(16,185,129,0.14)" : "#ecfdf5";
      ctx.fill();
      ctx.strokeStyle = theme.isDark ? "rgba(52,211,153,0.45)" : "#6ee7b7";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = theme.isDark ? "#6ee7b7" : "#047857";
      ctx.font = "900 26px 'Cairo', sans-serif";
      ctx.textAlign = "right";
      ctx.direction = "rtl";
      ctx.fillText("✓ القاعدة الصحيحة", leftColX + colW - 28, cursorY + 28);

      const okText = [design.point2, design.point3].filter((s) => s.trim()).join("\n");
      ctx.fillStyle = theme.textPrimary;
      ctx.font = "700 25px 'Cairo', sans-serif";
      const okLines = wrapTextLines(ctx, okText, colW - 56);
      drawLinesRtl(ctx, okLines, leftColX + colW - 28, cursorY + 84, 38, "right");
    } else if (design.layout === "roadmap") {
      // NUMBERED ROADMAP NODES WITH DYNAMIC ROW HEIGHTS
      const items = [design.point1, design.point2, design.point3, design.point4]
        .map((p) => p.trim())
        .filter(Boolean);
      const count = items.length;
      if (count > 0) {
        const availH = maxContentBottomY - cursorY;
        const stepGap = Math.min(20, Math.max(12, Math.floor(availH * 0.035)));
        const badgeSize = 52;
        const lineX = rightX - badgeSize / 2;
        const fontSize = isSquare ? 23 : 25;
        const lh = isSquare ? 33 : 36;

        ctx.font = `700 ${fontSize}px 'Cairo', sans-serif`;
        const wrappedPerItem = items.map((item) =>
          wrapTextLines(ctx, item, contentW - badgeSize - 76)
        );
        const desiredHeights = wrappedPerItem.map((lines) =>
          Math.max(84, lines.length * lh + 34)
        );
        const totalDesired =
          desiredHeights.reduce((a, b) => a + b, 0) + stepGap * (count - 1);
        const scale = totalDesired > availH ? availH / totalDesired : 1;
        const rowHeights = desiredHeights.map((h) => Math.floor(h * scale));

        const yPositions: number[] = [];
        let accY = cursorY;
        for (let i = 0; i < count; i += 1) {
          yPositions.push(accY);
          accY += rowHeights[i] + stepGap;
        }

        if (count > 1) {
          ctx.strokeStyle = theme.accent;
          ctx.lineWidth = 3;
          ctx.setLineDash([7, 7]);
          ctx.beginPath();
          ctx.moveTo(lineX, yPositions[0] + rowHeights[0] / 2);
          ctx.lineTo(lineX, yPositions[count - 1] + rowHeights[count - 1] / 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        items.forEach((_, idx) => {
          const itemY = yPositions[idx];
          const rowH = rowHeights[idx];
          drawRoundedRect(ctx, padX, itemY, contentW - badgeSize - 20, rowH, 18);
          ctx.fillStyle = theme.cardBg;
          ctx.fill();
          ctx.strokeStyle = theme.cardBorder;
          ctx.lineWidth = 1.5;
          ctx.stroke();

          drawRoundedRect(
            ctx,
            rightX - badgeSize,
            itemY + (rowH - badgeSize) / 2,
            badgeSize,
            badgeSize,
            15
          );
          ctx.fillStyle = theme.accent;
          ctx.fill();

          ctx.fillStyle = theme.accentText;
          ctx.font = "900 24px 'IBM Plex Mono', monospace";
          ctx.textAlign = "center";
          ctx.direction = "ltr";
          ctx.fillText(
            `0${idx + 1}`,
            rightX - badgeSize / 2,
            itemY + (rowH - badgeSize) / 2 + 13
          );

          ctx.fillStyle = theme.textPrimary;
          ctx.font = `700 ${fontSize}px 'Cairo', sans-serif`;
          const textLines = wrappedPerItem[idx];
          const textStartY = itemY + Math.max(12, (rowH - textLines.length * lh) / 2);
          drawLinesRtl(
            ctx,
            textLines,
            rightX - badgeSize - 42,
            textStartY,
            lh,
            "right"
          );
        });
      }
    } else {
      // TIP CARD: CLEAN CARDS WITH DYNAMIC HEIGHTS SO LONGER MINI-LESSONS NEVER CLIP
      const items = [design.point1, design.point2, design.point3, design.point4]
        .map((p) => p.trim())
        .filter(Boolean);
      const count = items.length;
      if (count > 0) {
        const availH = maxContentBottomY - cursorY;
        const gap = 16;
        const fontSize = isSquare ? 23 : 25;
        const lh = isSquare ? 33 : 36;

        ctx.font = `700 ${fontSize}px 'Cairo', sans-serif`;
        const wrappedPerItem = items.map((item) =>
          wrapTextLines(ctx, item, contentW - 106)
        );
        const desiredHeights = wrappedPerItem.map((lines) =>
          Math.max(84, lines.length * lh + 34)
        );
        const totalDesired =
          desiredHeights.reduce((a, b) => a + b, 0) + gap * (count - 1);
        const scale = totalDesired > availH ? availH / totalDesired : 1;
        const rowHeights = desiredHeights.map((h) => Math.floor(h * scale));

        let accY = cursorY;
        items.forEach((_, idx) => {
          const itemY = accY;
          const rowH = rowHeights[idx];
          accY += rowH + gap;

          drawRoundedRect(ctx, padX, itemY, contentW, rowH, 18);
          ctx.fillStyle = theme.cardBg;
          ctx.fill();
          ctx.strokeStyle = theme.cardBorder;
          ctx.lineWidth = 1.5;
          ctx.stroke();

          const checkSize = 36;
          drawRoundedRect(
            ctx,
            rightX - 24 - checkSize,
            itemY + (rowH - checkSize) / 2,
            checkSize,
            checkSize,
            10
          );
          ctx.fillStyle = theme.badgeBg;
          ctx.fill();

          ctx.fillStyle = theme.badgeText;
          ctx.font = "900 22px 'Cairo', sans-serif";
          ctx.textAlign = "center";
          ctx.direction = "ltr";
          ctx.fillText(
            "✓",
            rightX - 24 - checkSize / 2,
            itemY + (rowH - checkSize) / 2 + 6
          );

          ctx.fillStyle = theme.textPrimary;
          ctx.font = `700 ${fontSize}px 'Cairo', sans-serif`;
          const textLines = wrappedPerItem[idx];
          const textStartY = itemY + Math.max(12, (rowH - textLines.length * lh) / 2);
          drawLinesRtl(ctx, textLines, rightX - 80, textStartY, lh, "right");
        });
      }
    }
  }

  // 7. Optional Safe-Zone Overlay for Preview Only (never exported!)
  if (options?.includeSafeZoneOverlay && design.format === "reels_cover") {
    ctx.save();
    // Shade top & bottom Instagram Reels UI zones
    ctx.fillStyle = "rgba(239, 68, 68, 0.18)";
    ctx.fillRect(0, 0, W, 220);
    ctx.fillRect(0, H - 270, W, 270);

    // Center 4:5 profile grid crop guide (1080 x 1350 centered in 1080 x 1920)
    const cropTop = (H - 1350) / 2;
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 10]);
    ctx.strokeRect(16, cropTop, W - 32, 1350);

    ctx.fillStyle = "#f59e0b";
    ctx.font = "800 22px 'Cairo', sans-serif";
    ctx.textAlign = "right";
    ctx.direction = "rtl";
    ctx.fillText("حدود شبكة البروفايل (4:5)", W - 36, cropTop + 12);

    ctx.fillStyle = "#fecaca";
    ctx.fillText("منطقة واجهة الريلز الفوقانية", W - 36, 170);
    ctx.fillText("منطقة الوصف والأزرار التحتانية", W - 36, H - 255);
    ctx.restore();
  }

  ctx.restore();
}
