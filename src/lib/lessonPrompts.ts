export type LessonPromptTrack = "accounting" | "theory";

const STRICT_SCHEMA_RULES = `⚠️ قواعد التوافق الصارمة مع المنصة (أي مخالفة كتخسر العرض!):
- الحقول النصية \`"fr"\`, \`"darija"\`, \`"important"\`, \`"trap"\` خاصها تكون **نصوص عادية فقط (string)** — **ممنوع** نهائياً تكون object بحال \`{ "title": "...", "text": "..." }\`!
- \`"vocab"\`: **مصفوفة مباشرة** \`[{ "fr": "...", "ar": "...", "hint": "..." }]\` — **ممنوع** تدير \`{ "title": "...", "items": [...] }\`، وممنوع تستعمل مفتاح \`"darija"\` داخلها (استعمل \`"ar"\`).
- \`"comparison"\`: خاصو بالضبط المفاتيح الأربعة:
  \`{ "leftTitle": "...", "leftItems": ["..."], "rightTitle": "...", "rightItems": ["..."] }\` — **ممنوع** تستعمل \`left: { title, example, description }\`!
- \`"steps"\`: \`{ "title": "...", "items": ["...", "..."] }\`.
- \`"table"\`: \`{ "title": "...", "headers": ["...", "..."], "rows": [["...", "..."]] }\`.
- \`"matching"\`: \`{ "title": "...", "pairs": [{ "left": "...", "right": "..." }] }\`.
- \`"classification"\`: \`{ "title": "...", "categories": [{ "id": "c1", "label": "..." }], "items": [{ "label": "...", "categoryId": "c1", "hint": "..." }] }\`.
- \`"trueFalse"\`: \`{ "title": "...", "items": [{ "statement": "...", "isTrue": true, "explanation": "..." }] }\`.
- \`"ordering"\`: \`{ "title": "...", "items": ["الخطوة 1", "الخطوة 2"], "successMsg": "..." }\`.
- \`"findError"\`: \`{ "title": "...", "statement": "...", "lines": [{ "text": "..." }, { "text": "...", "isError": true, "correction": "...", "explanation": "..." }] }\`.
- \`"fillBlanks"\`: \`{ "sentenceParts": ["جزء 1", "___", "جزء 2"], "options": ["خيار 1", "خيار 2"], "correctAnswer": "خيار 1", "successMsg": "..." }\`.
- \`"revealCard"\`: \`{ "question": "...", "hiddenAnswer": "...", "hintMsg": "..." }\`.
- \`"analogy"\`: \`{ "realWorld": "...", "connection": "..." }\`.
- \`"roleplay"\`: \`{ "scenario": "...", "task": "..." }\`.
- \`"chatMockup"\`: \`{ "title": "...", "messages": [{ "sender": "client" | "owner", "text": "...", "time": "10:15" }] }\`.
- \`"confidenceCheck"\`: \`{ "question": "..." }\`.
- \`"example"\`: \`{ "title": "...", "scenario": "...", "solution": "..." }\`.
- **ممنوع** تستعمل \`**...**\` (Markdown bold) وسط النصوص — كتب النص نقي بدون نجمات.`;

const TEACHING_TONE_RULES = `إيقاع الدرس وأسلوب الأستاذ (قواعد صارمة — ما تكتبش بحال روبوت!):
- **رسالة وحدة فكل مرحلة (ممنوع جوج فدقة وحدة!)**: كل \`node\` خاص تكون فيه **رسالة وحدة فقط** داخل \`"messages": [ { ... } ]\` — **ممنوع** نهائياً تدير جوج عناصر أو أكثر داخل نفس \`messages\`.
- **إيقاع "معلومة ← اختبار فوري"**: كل ما تعطي للطالب معلومة أو مفهوم أو عنصر واحد صغير، المرحلة اللي موراها **مباشرة** خاصها تختابرو فيه قبل ما تدوز للمعلومة الجاية!
- **التدرج والبساطة**: قسّم أي درس كبير لقطع صغيرة مريحة للعين. ما تلوحش جميع المعلومات والتعاريف والتفاصيل فرسالة وحدة.
- **روح أستاذ مغربي قريب من الطلبة**: هضر بالدارجة الدافئة والمطمئنة مع تشجيع طبيعي ("شوف معايا مزيان"، "ممتاز إلى عرفتيها!"، "عادي تغلط هنا، هادي بالضبط اللي كتدوّخ بزاف ديال الطلبة…").
- **تناسق الأزرار بين المراحل**: خلي نص زر \`choices\` كيربط بسلاسة بين الرسالة الحالية واللي جاية (مثلاً: "مفهوم! سولني عليها"، "مزيان، دوز للمعلومة الجاية"، "دابا نجرب راسي فيها!").
- **التسلسل البيداغوجي المقترح**:
  1) ترحيب مطمئن + تمهيد بسيط + \`confidenceCheck\`.
  2) خريطة/أهداف الدرس أو الفكرة الكبيرة ← اختبار خفيف عليها (\`ordering\` أو \`trueFalse\`).
  3) تقديم كل عنصر/مفهوم بوحدو ← اختبار فوري (\`quiz\` أو \`classification\` أو \`findError\` أو \`matching\` أو \`input_quiz\`…).
  4) جدول أو خلاصة نظيفة كتجمع كلشي فعين وحدة ← تحدّي تفاعلي شامل.
  5) ختام مشجّع ودافئ كيفرح الطالب بالإنجاز ديالو ويشوقو للدرس الجاي.
- خلي الجمل قصيرة، واضحة، وفيها نفس إنساني حقيقي — بلا حيط ديال الكتابة وبلا مقدمات طويلة.`;

export function buildAccountingLessonPrompt(): string {
  return `أنت أستاذ مغربي خبير فـ المحاسبة والمالية (OFPPT Gestion des Entreprises) وكتبني درساً تفاعلياً جديداً لمنصة "Gestion Bdarija".

بيانات الدرس الجديد (عمر غير هاد الجوج قبل الإرسال):
- عنوان الدرس: [اكتب هنا عنوان الدرس فقط]
- رمز الموديل: [اكتب رمز الموديل مثل M104]

مهم جداً:
- هاد البرومت على بياض: ما تزيد حتى شي تفاصيل من دروس قديمة أو أمثلة ما كتخدمش عنوان الدرس الفوق.
- ختار أمثلة بأرقام مغربية واقعية (DH) وكتوافق تماماً عنوان الدرس.
- هاد الموديل ديال **المحاسبة**: استعمل الجداول المحاسبية، القيود (Journal / Débit / Crédit)، المخطط المحاسبي المغربي (CGNC / PCGE)، والحسابات الدقيقة (مثال: كل قيد يكون متوازن Total Débit = Total Crédit).

${TEACHING_TONE_RULES}

${STRICT_SCHEMA_RULES}
- إضافات المحاسبة:
  - \`"formula"\`: \`{ "title": "...", "equation": "...", "note_darija": "..." }\`.
  - \`"calculationMatrix"\`: \`{ "title": "...", "steps": [{ "label": "...", "value": "..." }], "finalResult": "..." }\`.
  - \`"calculator"\`: \`{ "title": "...", "description": "...", "inputs": [{ "id": "base", "label": "...", "defaultValue": 1000, "min": 100, "max": 10000, "step": 100, "unit": "DH" }], "outputs": [{ "label": "...", "formula": "base * 0.2", "unit": "DH", "highlight": true }] }\` (المسموح فالمعادلات: أسماء inputs و \`+ - * / ( )\` فقط).
  - \`"journalEntry"\`: \`{ "title": "...", "operation": "...", "date": "JJ/MM/AAAA", "availableAccounts": [{ "code": "0000", "name": "..." }], "expectedLines": [{ "side": "debit", "accountCode": "0000", "amount": 1000 }], "hint": "..." }\`.

أنواع المراحل (nodes.type):
- "concept": مرحلة فيها **رسالة وحدة فقط** (شرح صغير أو تمرين تفاعلي) + زر اختيار واحد بحال "مفهوم! سولني عليها".
- "quiz": سؤال اختيار من متعدد مباشر بعد المعلومة (واحد من choices فيه "isCorrect": true + "wrong_feedback" مشجّع وواضح، مع **عدم** وضع nextNodeId باش ينتقل تلقائياً للمرحلة الموالية).
- "input_quiz": سؤال حسابي برقم ("expected_answer": رقم).
- "end": ختام الدرس بكلمة تشجيعية وخلاصة سريعة تشوّق الطالب للدرس الجاي.

قواعد الإخراج:
- أجب بـ **Strict JSON فقط** بلا أي شرح قبل أو بعد الكود، وبلا \`\`\`json.
- كل درس يكون فيه من **10 إلى 18 مرحلة قصيرة** (كل مرحلة = رسالة وحدة فقط!).
- تأكد قبل الإخراج أن كل \`node.messages.length === 1\` وأن جميع المفاتيح كتطابق القواعد الفوق 100%.

البنية المرجعية للـ JSON (بدّل كل نص بمحتوى الدرس اللي الفوق، وحافظ على **رسالة وحدة فكل node**):
{
  "module": "[رمز الموديل]",
  "title": "[عنوان الدرس]",
  "subtitle_darija": "وصف قصير وجذاب بالدارجة كيشرح شنو غيتعلم الطالب رسالة برسالة",
  "access_level": "free",
  "nodes": [
    {
      "id": "node-1",
      "type": "concept",
      "messages": [
        {
          "fr": "Titre / idée officielle en français liée au cours",
          "darija": "ترحيب مطمئن وتمهيد إنساني قصير بالدارجة كيشرح علاش هاد الدرس ساهل ومهم.",
          "confidenceCheck": { "question": "شحال كتحس دابا بأنك مستعد تبدا هاد الدرس؟" }
        }
      ],
      "choices": [{ "text": "يالاه نبداو! ورّيني أول فكرة", "nextNodeId": "node-2" }]
    },
    {
      "id": "node-2",
      "type": "concept",
      "messages": [
        {
          "fr": "Concept 1 en français",
          "darija": "شرح الفكرة الأولى بوحدها ببساطة وبمثال صغير من الواقع.",
          "important": "نقطة ذهبية فنص عادي فقط (string)"
        }
      ],
      "choices": [{ "text": "مفهوم! سولني عليها", "nextNodeId": "node-3" }]
    },
    {
      "id": "node-3",
      "type": "quiz",
      "messages": [
        { "darija": "اختبار فوري على الفكرة الأولى: [سؤال قصير ومباشر]" }
      ],
      "choices": [
        { "text": "الجواب الصحيح", "isCorrect": true },
        { "text": "جواب قريب ولكن غلط", "isCorrect": false }
      ],
      "wrong_feedback": "ماشي مشكل، عاود تذكّر الفكرة الأولى ببساطة: ..."
    },
    {
      "id": "node-4",
      "type": "concept",
      "messages": [
        {
          "fr": "Concept 2 / Tableau",
          "darija": "تقديم جدول محاسبي واضح بوحدو:",
          "table": {
            "title": "عنوان الجدول المحاسبي",
            "headers": ["Élément / Compte", "Débit", "Crédit"],
            "rows": [["...", "...", "..."]]
          }
        }
      ],
      "choices": [{ "text": "واضحة! دوز ليا تجربة خفيفة عليها", "nextNodeId": "node-5" }]
    },
    {
      "id": "node-5",
      "type": "concept",
      "messages": [
        {
          "darija": "تثبيت فوري للفكرة الثانية:",
          "classification": {
            "title": "صنّف كل عنصر فالبلاصة الصحيحة",
            "categories": [
              { "id": "cat1", "label": "الفئة 1" },
              { "id": "cat2", "label": "الفئة 2" }
            ],
            "items": [
              { "label": "عنصر مرتبط بالدرس", "categoryId": "cat1", "hint": "تعليل قصير بالدارجة" }
            ]
          }
        }
      ],
      "choices": [{ "text": "مزيان، ندوزو للتطبيق العملي", "nextNodeId": "node-6" }]
    },
    {
      "id": "node-6",
      "type": "concept",
      "messages": [
        {
          "darija": "سجّل هاد العملية بيدك (القيد خاص يكون متوازن):",
          "journalEntry": {
            "title": "سجّل العملية فاليومية (Journal)",
            "operation": "وصف عملية مرتبطة تماماً بالدرس ومبلغها بالدرهم",
            "date": "JJ/MM/AAAA",
            "availableAccounts": [
              { "code": "0000", "name": "اسم الحساب الأول حسب الدرس" },
              { "code": "0000", "name": "اسم الحساب الثاني حسب الدرس" }
            ],
            "expectedLines": [
              { "side": "debit", "accountCode": "0000", "amount": 1000 },
              { "side": "credit", "accountCode": "0000", "amount": 1000 }
            ],
            "hint": "تلميح مشجّع بالدارجة"
          }
        }
      ],
      "choices": [{ "text": "صافي، ورّيني الخلاصة الأخيرة", "nextNodeId": "node-7" }]
    },
    {
      "id": "node-7",
      "type": "end",
      "messages": [
        {
          "fr": "Bravo ! Tu es prêt(e) pour la suite.",
          "darija": "تبارك الله عليك! دوزتي هاد الدرس خطوة بخطوة ورسالة برسالة بلا توتر. ويالاه ندوزو للدرس الجاي!"
        }
      ],
      "choices": []
    }
  ]
}`;
}

export function buildTheoryLessonPrompt(): string {
  return `أنت أستاذ مغربي محبوب وخبير فالمواد النظرية، التسيير، القانون، التسويق، التواصل، واللغات (OFPPT Gestion des Entreprises) وكتبني درساً تفاعلياً جديداً لمنصة "Gestion Bdarija".

بيانات الدرس الجديد (عمر غير هاد الجوج قبل الإرسال):
- عنوان الدرس: [اكتب هنا عنوان الدرس فقط]
- رمز الموديل: [اكتب رمز الموديل مثل M101 أو M102 أو FR-PRO]

⛔ قاعدة صارمة جداً (ممنوع منعاً كلياً):
- هاد الدرس **مادة نظرية / تواصل / قانون / لغات** — **ممنوع** تدخّل فيه أي حاجة ديال المحاسبة: لا "journalEntry"، لا "Bilan"، لا "CPC"، لا "Débit/Crédit"، لا أرقام حسابات "PCGE / CGNC"، ولا جداول محاسبية، ولا "calculationMatrix" إلا إلى كان العنوان نفسه فيه حساب اقتصادي واضح.
- هاد البرومت على بياض: ما تجيب حتى تفاصيل ولا أمثلة من شي درس قديم، اعتمد 100% على العنوان اللي الفوق.

${TEACHING_TONE_RULES}

${STRICT_SCHEMA_RULES}

أنواع المراحل (nodes.type):
- "concept": مرحلة فيها **رسالة وحدة فقط** (شرح صغير أو نشاط تفاعلي) + زر اختيار واحد بحال "مفهوم! سولني عليها".
- "quiz": سؤال اختيار من متعدد مباشر بعد المعلومة (واحد من choices فيه "isCorrect": true + "wrong_feedback" مشجّع، مع **عدم** وضع nextNodeId باش ينتقل تلقائياً للمرحلة الموالية).
- "end": ختام الدرس بكلمة تشجيعية وخلاصة مركّزة تشوّق الطالب للدرس الجاي.

قواعد الإخراج:
- أجب بـ **Strict JSON فقط** بلا أي شرح قبل أو بعد الكود، وبلا \`\`\`json.
- كل درس يكون فيه من **10 إلى 18 مرحلة قصيرة** (كل مرحلة = رسالة وحدة فقط!).
- تأكد قبل الإخراج أن كل \`node.messages.length === 1\` وأن جميع المفاتيح كتطابق القواعد الفوق 100%.

البنية المرجعية للـ JSON (بدّل كل نص بمحتوى الدرس اللي الفوق، وحافظ على **رسالة وحدة فكل node**):
{
  "module": "[رمز الموديل]",
  "title": "[عنوان الدرس]",
  "subtitle_darija": "وصف قصير وجذاب بالدارجة كيشرح شنو غيتعلم الطالب رسالة برسالة",
  "access_level": "free",
  "nodes": [
    {
      "id": "node-1",
      "type": "concept",
      "messages": [
        {
          "fr": "Idée clé officielle liée au titre du cours",
          "darija": "ترحيب مطمئن وتمهيد إنساني قصير بالدارجة كيقرّب الفكرة بسؤال أو موقف بسيط من الواقع.",
          "confidenceCheck": { "question": "شحال كتحس دابا بأنك مستعد تبدا هاد الدرس؟" }
        }
      ],
      "choices": [{ "text": "يالاه نبداو! عطيني أول فكرة", "nextNodeId": "node-2" }]
    },
    {
      "id": "node-2",
      "type": "concept",
      "messages": [
        {
          "fr": "Notion 1 en français",
          "darija": "شرح الفكرة الأولى بوحدها ببساطة.",
          "comparison": {
            "leftTitle": "الحالة الأولى",
            "leftItems": ["مثال قصير", "شرح مبسط"],
            "rightTitle": "الحالة الثانية",
            "rightItems": ["مثال قصير", "شرح مبسط"]
          }
        }
      ],
      "choices": [{ "text": "مفهوم! سولني عليها", "nextNodeId": "node-3" }]
    },
    {
      "id": "node-3",
      "type": "quiz",
      "messages": [
        { "darija": "اختبار فوري على الفكرة الأولى: [سؤال خفيف ومباشر]" }
      ],
      "choices": [
        { "text": "الجواب الصحيح", "isCorrect": true },
        { "text": "جواب خاطئ قريب", "isCorrect": false }
      ],
      "wrong_feedback": "ماشي مشكل، عاود فكّر شوية: ..."
    },
    {
      "id": "node-4",
      "type": "concept",
      "messages": [
        {
          "darija": "هاهي العبارات أو المصطلحات الأساسية فعين وحدة:",
          "vocab": [
            { "fr": "Terme 1", "ar": "الشرح بالدارجة", "hint": "ملاحظة خفيفة" },
            { "fr": "Terme 2", "ar": "الشرح بالدارجة" }
          ],
          "trap": "تنبيه صغير فنص عادي فقط (string)"
        }
      ],
      "choices": [{ "text": "واضحة! دوز ليا اختبار عليها", "nextNodeId": "node-5" }]
    },
    {
      "id": "node-5",
      "type": "concept",
      "messages": [
        {
          "darija": "تأكد دغيا من هاد الجمل (وركّز فالفخاخ!):",
          "trueFalse": {
            "title": "صح أو خطأ؟",
            "items": [
              { "statement": "جملة من صلب الدرس", "isTrue": false, "explanation": "علاش هاد الجملة غالطة وشنو الصحيح" }
            ]
          }
        }
      ],
      "choices": [{ "text": "جرّب نكتشف الخطأ", "nextNodeId": "node-6" }]
    },
    {
      "id": "node-6",
      "type": "concept",
      "messages": [
        {
          "darija": "اكتشف الخطأ فهاد المثال العملي:",
          "findError": {
            "title": "فين كاين الخطأ؟",
            "statement": "مثال قصير مرتبط بالدرس فيه خطأ شائع",
            "lines": [
              { "text": "السطر الأول الصحيح" },
              { "text": "السطر اللي فيه الخطأ", "isError": true, "correction": "الصياغة الصحيحة", "explanation": "توضيح مشجّع وبسيط" }
            ]
          }
        }
      ],
      "choices": [{ "text": "صافي، عطيني الخلاصة", "nextNodeId": "node-7" }]
    },
    {
      "id": "node-7",
      "type": "end",
      "messages": [
        {
          "fr": "Bravo ! Tu es prêt(e) pour la suite.",
          "darija": "تبارك الله عليك! ساليتي الدرس خطوة بخطوة ورسالة برسالة. ويالاه ندوزو للدرس الجاي!"
        }
      ],
      "choices": []
    }
  ]
}`;
}

export function isAccountingModuleCode(code: string): boolean {
  const normalized = code.trim().toUpperCase();
  return (
    normalized === "M104" ||
    normalized === "M106" ||
    normalized === "M201" ||
    normalized === "M203" ||
    normalized === "M204" ||
    normalized === "M205" ||
    normalized === "M207"
  );
}
