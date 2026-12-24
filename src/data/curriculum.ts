export interface ChatChoice {
  text: string;
  isCorrect?: boolean;
  nextNodeId?: string;
}

export interface VocabItem {
  fr: string;
  ar: string;
  hint?: string;
}

export interface ChatContent {
  fr?: string;
  darija?: string;
  formula?: { title: string; equation: string; note_darija?: string };
  vocab?: VocabItem[];
  comparison?: {
    leftTitle: string;
    leftItems: string[];
    rightTitle: string;
    rightItems: string[];
  };
  table?: { title?: string; headers: string[]; rows: string[][] };
  steps?: { title: string; items: string[] };
  example?: {
    title: string;
    scenario: string;
    solution?: string;
    solutionLabel?: string;
  };
  exerciseCard?: {
    title: string;
    context?: string;
    givens?: string[];
    table?: { title?: string; headers: string[]; rows: string[][] };
    tasks?: string[];
    hint?: string;
  };
  important?: string;
  calculationMatrix?: {
    title: string;
    steps: { label: string; value: string }[];
    finalResult: string;
  };
  matching?: { title: string; pairs: { left: string; right: string }[] };
  roleplay?: { scenario: string; task: string };
  trap?: string;
  analogy?: { realWorld: string; connection: string };
  fillBlanks?: {
    sentenceParts: string[];
    options: string[];
    correctAnswer: string;
    successMsg?: string;
  };
  revealCard?: { question: string; hiddenAnswer: string; hintMsg?: string };
  chatMockup?: {
    title: string;
    messages: { sender: "client" | "owner"; text: string; time?: string }[];
  };
  confidenceCheck?: { question: string };
  classification?: {
    title: string;
    categories: { id: string; label: string }[];
    items: { label: string; categoryId: string; hint?: string }[];
  };
  trueFalse?: {
    title?: string;
    items: { statement: string; isTrue: boolean; explanation: string }[];
  };
  ordering?: {
    title: string;
    items: string[];
    successMsg?: string;
  };
  calculator?: {
    title: string;
    description?: string;
    inputs: {
      id: string;
      label: string;
      defaultValue: number;
      min: number;
      max: number;
      step?: number;
      unit?: string;
    }[];
    outputs: {
      label: string;
      formula: string;
      unit?: string;
      highlight?: boolean;
    }[];
  };
  journalEntry?: {
    title: string;
    operation: string;
    date?: string;
    availableAccounts: { code: string; name: string }[];
    expectedLines: { side: "debit" | "credit"; accountCode: string; amount: number }[];
    hint?: string;
  };
  findError?: {
    title: string;
    statement?: string;
    lines: {
      text: string;
      isError?: boolean;
      correction?: string;
      explanation?: string;
    }[];
  };
  imageUrl?: string | null;
  imageCaption?: string;
  imageAspect?: "auto" | "16:9" | "4:3" | "4:5" | "1:1" | "3:4";
}

export interface ChatNode {
  id: string;
  type: "concept" | "quiz" | "input_quiz" | "end";
  messages: ChatContent[];
  choices: ChatChoice[];
  wrong_feedback?: string;
  expected_answer?: string | number;
}

export type LessonAccessLevel = "free" | "paid";

export interface LessonData {
  module: string;
  title: string;
  subtitle_darija?: string;
  access_level?: LessonAccessLevel;
  nodes: ChatNode[];
}

export type ModuleCategory = "accounting" | "management" | "law_comm" | "languages";

export interface ModuleRow {
  id?: number;
  code: string;
  name: string;
  name_ar: string;
  description: string;
  icon: string;
  category: ModuleCategory;
  categoryLabel: string;
  isExtraTrack?: boolean;
  freeForSubscribers?: boolean;
}

export interface LessonRow {
  id: string;
  module_code: string;
  title: string;
  subtitle_darija: string;
  duration_min: number;
  access_level: LessonAccessLevel;
  created_at: string;
  content: LessonData;
}

export const MODULES_CATALOG: ModuleRow[] = [
  {
    id: 1,
    code: "M101",
    name: "Métier et formation",
    name_ar: "المهنة والتكوين",
    description: "اكتشاف قطاع التسيير، محيط المقاولة، ومسار التكوين والفرص المهنية.",
    icon: "BriefcaseBusiness",
    category: "management",
    categoryLabel: "التدبير والتسويق",
  },
  {
    id: 2,
    code: "M102",
    name: "Droit fondamental",
    name_ar: "القانون الأساسي",
    description: "الأسس القانونية، القانون التجاري، قانون الالتزامات والعقود، والإطار القانوني للشركات.",
    icon: "Scale",
    category: "law_comm",
    categoryLabel: "القانون والتواصل",
  },
  {
    id: 3,
    code: "M103",
    name: "Management des organisations",
    name_ar: "تدبير المنظمات",
    description: "هيكلة المقاولة، وظائف التسيير، التنظيم الإداري واتخاذ القرار.",
    icon: "Building2",
    category: "management",
    categoryLabel: "التدبير والتسويق",
  },
  {
    id: 4,
    code: "M104",
    name: "Comptabilité générale 1",
    name_ar: "المحاسبة العامة 1",
    description: "المفاهيم الأساسية، الحصيلة (Bilan)، حساب العائدات والتكاليف (CPC) والقيود اليومية.",
    icon: "Calculator",
    category: "accounting",
    categoryLabel: "المحاسبة والمالية",
  },
  {
    id: 5,
    code: "M105",
    name: "Gestion électronique des données",
    name_ar: "التدبير الإلكتروني للمعطيات",
    description: "إتقان الأدوات المكتبية (Excel المتقدم، Word) ومعالجة وتحليل المعطيات.",
    icon: "Monitor",
    category: "management",
    categoryLabel: "التدبير والتسويق",
  },
  {
    id: 6,
    code: "M106",
    name: "Marketing",
    name_ar: "التسويق",
    description: "دراسة السوق، سلوك المستهلك، والمزيج التسويقي (4P).",
    icon: "Megaphone",
    category: "management",
    categoryLabel: "التدبير والتسويق",
  },
  {
    id: 7,
    code: "M107",
    name: "Comptabilité générale 2",
    name_ar: "المحاسبة العامة 2",
    description: "أشغال نهاية السنة، الاهتلاكات (Amortissements)، المؤونات والتسويات المحاسبية.",
    icon: "Calculator",
    category: "accounting",
    categoryLabel: "المحاسبة والمالية",
  },
  {
    id: 8,
    code: "M108",
    name: "Écrits professionnels",
    name_ar: "المراسلات المهنية",
    description: "تحرير الرسائل التجارية، التقارير، المحاضر ومذكرات المصلحة باحترافية.",
    icon: "FileText",
    category: "law_comm",
    categoryLabel: "القانون والتواصل",
  },
  {
    id: 9,
    code: "M109",
    name: "Statistique",
    name_ar: "الإحصاء الوصفي",
    description: "الإحصاء الوصفي، تحليل المعطيات الرقمية، المتوسطات والمؤشرات الاقتصادية.",
    icon: "ChartNoAxesCombined",
    category: "accounting",
    categoryLabel: "المحاسبة والمالية",
  },
  {
    id: 10,
    code: "M110",
    name: "Logiciel de Gestion Commerciale",
    name_ar: "برمجيات التدبير والمحاسبة",
    description: "التطبيق العملي على برمجيات التدبير (مثل Sage) للفوترة والمحاسبة.",
    icon: "Laptop",
    category: "accounting",
    categoryLabel: "المحاسبة والمالية",
  },
  {
    id: 11,
    code: "FR-PRO",
    name: "Français Professionnel",
    name_ar: "الفرنسية المهنية من الصفر",
    description:
      "تعلّم الفرنسية المهنية من الصفر: التواصل داخل المقاولة، كتابة الإيميلات، والمصطلحات العملية (متاح مجاناً للمشتركين).",
    icon: "Languages",
    category: "languages",
    categoryLabel: "اللغات المهنية",
    isExtraTrack: true,
    freeForSubscribers: true,
  },
  {
    id: 12,
    code: "EN-PRO",
    name: "Business English",
    name_ar: "الإنجليزية المهنية من الصفر",
    description:
      "تعلّم الإنجليزية المهنية من الصفر: أساسيات الشغل، المحادثات اليومية، ومراسلات العمل.",
    icon: "Globe",
    category: "languages",
    categoryLabel: "اللغات المهنية",
    isExtraTrack: true,
    freeForSubscribers: false,
  },
];

export const DEFAULT_CHAT: LessonData = {
  module: "M104",
  title: "Le Bilan Comptable & Le Patrimoine",
  subtitle_darija: "الحصيلة المحاسبية وممتلكات المقاولة من الصفر",
  access_level: "free",
  nodes: [
    {
      id: "node-1",
      type: "concept",
      messages: [
        {
          fr: "Bonjour ! Aujourd'hui on attaque la base de la Comptabilité Générale : Le Bilan.",
          darija:
            "السلام! اليوم غنبداو أهم درس فـ المحاسبة العامة (M104) لي كيتحط فكاع الامتحانات: Le Bilan (الحصيلة المحاسبية).",
        },
        {
          vocab: [
            {
              fr: "Le Patrimoine",
              ar: "الذمة المالية (الممتلكات + الديون)",
              hint: "كاع داكشي لي عند الشركة وداكشي لي كيتسالوها الناس",
            },
            {
              fr: "Le Bilan",
              ar: "الحصيلة المحاسبية",
              hint: "جدول كيلخص وضعية الشركة فواحد النهار محدد",
            },
            {
              fr: "Exercice Comptable",
              ar: "الدورة المحاسبية",
              hint: "غالباً كتكون عام كامل (من 1 يناير لـ 31 دجنبر)",
            },
          ],
        },
        {
          important:
            "عقل مزيان: Le Bilan بحال تصويرة فوتوغرافية (Photographie) للوضعية المالية ديال الشركة فواحد اللحظة معينة.",
        },
      ],
      choices: [{ text: "واضحة الفكرة! مناش كيتكون هاد Le Bilan؟" }],
    },
    {
      id: "node-2",
      type: "concept",
      messages: [
        {
          fr: "Structure du Bilan : Actif vs Passif",
          darija:
            "الجدول ديال Le Bilan مقسوم ديما لجوج جوايه متقابلين: اليسار كيتسمى Actif واليمين كيتسمى Passif.",
        },
        {
          imageUrl: "/src/assets/images/lesson_bilan_diagram_1795708723019.jpg",
          imageCaption: "توازن الحصيلة المحاسبية: مجموع الأصول (Actif) يساوي دائماً مجموع الخصوم (Passif)",
        },
        {
          comparison: {
            leftTitle: "L'ACTIF (الأصول / Emplois)",
            leftItems: [
              "فين مشاو الفلوس؟ (الاستعمالات)",
              "المحل، الماكينات، الطوموبيلات",
              "السلعة فـ السطوك (Marchandises)",
              "الفلوس فـ البانكة ولا الصندوق (La Caisse)",
            ],
            rightTitle: "LE PASSIF (الخصوم / Ressources)",
            rightItems: [
              "منين جاو الفلوس؟ (المصادر)",
              "راس المال لي حط مول الشركة (Capital)",
              "الكريديات ديال البانكة (Emprunts)",
              "الديون ديال الفورنيسور (Dettes fournisseurs)",
            ],
          },
        },
        {
          formula: {
            title: "القاعدة الذهبية فـ المحاسبة (Équilibre du Bilan)",
            equation: "TOTAL ACTIF = TOTAL PASSIF",
            note_darija:
              "ضروري ومؤكد المجموع ديال اليسار (Actif) يخرج كيساوي بالضبط المجموع ديال اليمين (Passif) درهم بدرهم!",
          },
        },
      ],
      choices: [{ text: "عطيني مثال تطبيقي بالأرقام باش نفهم كثر" }],
    },
    {
      id: "node-3",
      type: "concept",
      messages: [
        {
          example: {
            title: "Cas Pratique : Création de la société 'ATLAS TECH'",
            scenario:
              "أمين بغا يحل شركة. جاب 100.000 درهم من جيبو (Capital)، وزاد سلف 50.000 درهم من البانكة (Emprunt). بهاد الفلوس شرا محل بـ 90.000 درهم، وشرا سلعة بـ 40.000 درهم، وحط 20.000 درهم لي بقات فـ البانكة.",
            solution:
              "المصادر (Passif) = 100.000 + 50.000 = 150.000 درهم | الاستعمالات (Actif) = 90.000 + 40.000 + 20.000 = 150.000 درهم. التوازن محقق!",
          },
        },
        {
          table: {
            title: "Bilan d'ouverture de 'ATLAS TECH' (en DH)",
            headers: ["Actif (Emplois)", "Montant", "Passif (Ressources)", "Montant"],
            rows: [
              ["Local (Bâtiments)", "90 000", "Capital personnel", "100 000"],
              ["Marchandises", "40 000", "Emprunt bancaire", "50 000"],
              ["Banque (Avoir)", "20 000", "-", "-"],
              ["TOTAL ACTIF", "150 000 DH", "TOTAL PASSIF", "150 000 DH"],
            ],
          },
        },
        {
          fr: "Maintenant, regardons comment on calcule la valeur nette d'un achat commercial.",
          darija:
            "وشوف معايا هاد المصفوفة الحسابية لي كتورينا كيفاش كنحسبو الصافي التجاري خطوة بخطوة:",
          calculationMatrix: {
            title: "Calcul du Net Commercial",
            steps: [
              { label: "المبلغ الخام (Montant Brut HT)", value: "120 000 DH" },
              { label: "التخفيض التجاري (Remise 10%)", value: "- 12 000 DH" },
              { label: "الصافي التجاري (Net Commercial)", value: "108 000 DH" },
            ],
            finalResult: "Net Commercial = 108 000 DH",
          },
        },
      ],
      choices: [{ text: "واعر هاد المثال! سولني باش نتأكد واش شديت هادشي" }],
    },
    {
      id: "node-4",
      type: "quiz",
      messages: [
        {
          fr: "Question Rapide #1",
          darija:
            "فـ نظرك، الكريدي لي كيتسالنا الفورنيسور ديال السلعة (Dettes Fournisseurs)، فين غنحطوه؟",
        },
      ],
      choices: [
        { text: "فـ L'Actif حيت شرينا بيه السلعة", isCorrect: false },
        { text: "فـ Le Passif حيت هو مصدر تمويل (Ressource)", isCorrect: true },
      ],
      wrong_feedback:
        "رد بالك! الفورنيسور عطانا السلعة بالكريدي، يعني مولنا بطريق غير مباشرة؛ إذن هو مصدر (Ressource) كيتحط فـ Le Passif.",
    },
    {
      id: "node-5",
      type: "concept",
      messages: [
        {
          fr: "Les Masses du Plan Comptable Marocain (PCM)",
          darija:
            "باش ترتب Le Bilan نهار الامتحان بلا ما تتلف، هاهما الكلاصات الرسمية فـ المخطط المحاسبي المغربي:",
        },
        {
          steps: {
            title: "ترتيب الكلاصات فـ Le Bilan",
            items: [
              "Classe 1 (Financement Permanent): راس المال والديون الطويلة (فوق عام) -> Passif",
              "Classe 2 (Actif Immobilisé): الحوايج لي كيبقاو فالشركة مدة طويلة بحال الماكينات والمحل -> Actif",
              "Classe 3 (Actif Circulant HT): السطوك والكليان لي كنسالوهم -> Actif",
              "Classe 4 (Passif Circulant HT): الديون القصيرة بحال الفورنيسور والدولة -> Passif",
              "Classe 5 (Trésorerie): الفلوس السائلة فـ البانكة ولا La Caisse (فـ Actif) أو تسهيلات البانكة (فـ Passif)",
            ],
          },
        },
        {
          formula: {
            title: "كيفاش نحسبو الربح ولا الخسارة من Le Bilan؟",
            equation: "Résultat = Total Actif - Total Passif (hors résultat)",
            note_darija:
              "إيلا كان Actif كبر من Passif راه الشركة رابحة (Bénéfice +)، وإيلا العكس راها خاسرة (Perte -).",
          },
        },
        {
          trap: "فخ الامتحان: عمرك تخلط بين Passif (مصادر التمويل) و Actif (الممتلكات). الكريدي لي عليك راه Passif ماشي Actif!",
        },
        {
          matching: {
            title: "ربط كل مصطلح بالمعنى ديالو",
            pairs: [
              { left: "Capital (Classe 1)", right: "راس المال ديال الشركاء" },
              { left: "Emprunt (Classe 1)", right: "قرض بنكي طويل الأمد" },
              { left: "Dettes fournisseurs (Classe 4)", right: "ديون الموردين قصيرة الأمد" },
            ],
          },
        },
      ],
      choices: [{ text: "مفهوم! عطيني سؤال تطبيقي بالحساب" }],
    },
    {
      id: "node-6",
      type: "quiz",
      messages: [
        {
          fr: "Question de Calcul #2",
          darija:
            "شركة عندها Total Actif = 300.000 DH، وعندها Capital = 200.000 DH و Dettes = 70.000 DH. شحال هو Résultat ديالها؟",
        },
      ],
      choices: [
        { text: "ربح (Bénéfice) ديال +30.000 درهم", isCorrect: true },
        { text: "خسارة (Perte) ديال -30.000 درهم", isCorrect: false },
        { text: "ربح ديال +100.000 درهم", isCorrect: false },
      ],
      wrong_feedback:
        "حسب معايا: مجموع Passif بلا نتيجة هو 200.000 + 70.000 = 270.000 درهم. وبما أن Actif فيه 300.000 درهم، إذن بقات +30.000 درهم ديال الربح!",
    },
    {
      id: "node-7",
      type: "concept",
      messages: [
        {
          darija:
            "دبا غادي نراجعو المفاهيم بهاد التمارين التفاعلية السريعة قبل ما نساليو الدرس:",
        },
        {
          fillBlanks: {
            sentenceParts: ["فـ نهاية الدورة المحاسبية، ضروري يكون مجموع الأصول كيساوي ", "___", " باش يكون البيلان متوازن."],
            options: ["مجموع الخصوم (Passif)", "المصاريف الشهرية", "قيمة الضرائب"],
            correctAnswer: "مجموع الخصوم (Passif)",
            successMsg: "برافو! Total Actif ديما كيساوي Total Passif.",
          },
        },
        {
          revealCard: {
            question: "شنو هو الفرق بين Bilan d'ouverture و Bilan de clôture؟",
            hiddenAnswer:
              "الأول كيتدار نهار كتفتح الشركة أو فبداية العام (1 يناير)، والثاني فـ نهاية العام (31 دجنبر) باش نعرفو واش ربحنا ولا خسرنا.",
            hintMsg: "فكر فـ التوقيت ديال كل واحد",
          },
        },
        {
          chatMockup: {
            title: "حوار واقعي: محاسب مع صاحب المقاولة",
            messages: [
              {
                sender: "client",
                text: "عافاك واش الفلوس لي فـ البانكة كيتحسبو فـ Passif؟",
                time: "09:10",
              },
              {
                sender: "owner",
                text: "لا، هادوك ممتلكات ديال الشركة (Trésorerie-Actif) وكيتحطو فـ اليسار!",
                time: "09:11",
              },
              {
                sender: "client",
                text: "وإيلا خدينا كريدي من البانكة؟",
                time: "09:12",
              },
              {
                sender: "owner",
                text: "الكريدي مصدر تمويل (Ressource)، إذن كيمشي لـ Passif.",
                time: "09:13",
              },
            ],
          },
        },
        {
          confidenceCheck: {
            question: "كيفاش حسيتي براسك فهاد الدرس ديال Le Bilan؟",
          },
        },
      ],
      choices: [{ text: "ممتاز، كمّل معايا" }],
    },
    {
      id: "node-8",
      type: "input_quiz",
      messages: [
        {
          fr: "Défi Final (Saisie directe)",
          darija:
            "تحدي أخير بالأرقام: إيلا كان Total Actif = 500000 DH و Capital = 350000 DH و Emprunt = 100000 DH. كتب الرقم ديال Résultat (غير الرقم بالدرهم مثلاً 50000):",
        },
      ],
      choices: [],
      expected_answer: 50000,
      wrong_feedback:
        "قريبة! جمع Capital + Emprunt = 450000، ونقصها من Total Actif (500000). شحال غتبقى؟",
    },
    {
      id: "node-9",
      type: "end",
      messages: [
        {
          fr: "Félicitations ! Tu maîtrises maintenant le Bilan Comptable.",
          darija:
            "تبارك الله عليك! راك ضبطتي Le Bilan بالقواعد والجداول ديالو. تقدر دبا تحمل ورقة المراجعة (PDF) لي فيها كاع الخلاصات والجدول مرتبين للامتحان.",
        },
      ],
      choices: [],
    },
  ],
};

export const LESSONS_CATALOG: LessonRow[] = [];
