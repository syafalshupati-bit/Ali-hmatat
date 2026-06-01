import express from "express";
import path from "path";
import fs from "fs";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;
const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "db.json");

// Parse JSON payloads
app.use(express.json());

// Initialize Database Directory & File
function initDB() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(
      DB_FILE,
      JSON.stringify(
        {
          tasks: [
            {
              id: "task-1",
              title: "تحديث تقرير الأداء الربع سنوي للمؤسسة",
              description: "يتطلب صياغة موجز عن المكتسبات وتحديد التحديات الحالية ومقترحات التحسين.",
              priority: "high",
              status: "pending",
              category: "administrative",
              dueDate: "2026-06-15",
              createdAt: new Date().toISOString()
            },
            {
              id: "task-2",
              title: "إعداد مسودة خطاب حفل تدشين الحلول الرقمية",
              description: "إرسال خطاب دعوة رسمي للشركاء الاستراتيجيين.",
              priority: "medium",
              status: "completed",
              category: "official",
              dueDate: "2026-06-05",
              createdAt: new Date().toISOString()
            }
          ],
          documents: [
            {
              id: "doc-1",
              title: "خطاب دعوة رسمي للشركاء الاستراتيجيين",
              content: `# خطاب دعوة رسمي\n\n**الجهة المرسل إليها:** السادة الشركاء الاستراتيجيين المحترمين\n**الموضوع:** دعوة لحضور حفل تدشين المنصة الرقمية الجديدة\n\nالسلام عليكم ورحمة الله وبركاته،\n\nيسرني، بالنيابة عن فريق العمل، أن أتقدم إليكم بأسمى عبارات التقدير والاحترام.\n\nتثميناً لشركتنا الاستراتيجية المتينة وإيماناً منا بدوركم الفعال في نجاحنا المستمر، يسعدنا دعوتكم لحضور "حفل التدشين الرسمي للمنصة الرقمية الجديدة"، والمقرر إقامته بمشيئة الله يوم الخميس الموافق 18 يونيو 2026، في تمام الساعة العاشرة صباحاً بقاعة المؤتمرات الرئيسية.\n\nإن حضوركم يمثل لنا دعماً أساسياً وتجسيداً للتعاون المثمر المستدام بيننا.\n\nوتقبلوا منا خالص التحية والتقدير.\n\n**مقدمه لكم:** الأستاذ علي الحماطي`,
              type: "letter",
              recipient: "الشركاء الاستراتيجيين",
              createdAt: new Date().toISOString()
            }
          ],
          projects: [
            {
              id: "proj-1",
              title: "تطوير الإستراتيجية الرقمية 2026",
              description: "صياغة المخطط الزمني والجهود الموجهة لبناء كفاءة إدارية ذكية.",
              phases: [
                { id: "p1", name: "جمع وبحث المتطلبات الأولية", status: "completed" },
                { id: "p2", name: "صياغة التوجه وخطوط العمل الرئيسية", status: "in_progress" },
                { id: "p3", name: "التدشين والمراجعة النهائية", status: "pending" }
              ],
              status: "active",
              createdAt: new Date().toISOString()
            }
          ],
          ideas: [
            {
              id: "idea-1",
              title: "أتمتة المراسلات الإدارية المكررة",
              description: "تطبيق نموذج محوسب لصياغة الخطابات الروتينية لمدراء اللجان لتقليص دورة العمل الزمنية.",
              potentialBenefits: "وفر زمني يقدر بـ 4 ساعات أسبوعياً وتسريع استجابة القرارات الإدارية.",
              status: "developing",
              createdAt: new Date().toISOString()
            }
          ],
          chats: [
            {
              id: "chat-1",
              title: "جلسة ترحيبية",
              messages: [
                {
                  role: "model",
                  content: "مرحباً الأستاذ علي، أنا مساعدك الذكي الشخصي. يمكنني مساعدتك في التخطيط والتنظيم وإعداد التقارير والرسائل وإدارة المهام وتقديم الاقتراحات العملية. كيف أستطيع مساعدتك اليوم؟",
                  timestamp: new Date().toISOString()
                }
              ],
              createdAt: new Date().toISOString()
            }
          ]
        },
        null,
        2
      )
    );
  }
}

initDB();

// Read Database Helpers
function readDB() {
  try {
    const data = fs.readFileSync(DB_FILE, "utf-8");
    return JSON.parse(data);
  } catch (error) {
    console.error("Error reading db.json", error);
    return { tasks: [], documents: [], projects: [], ideas: [], chats: [] };
  }
}

// Write Database Helpers
function writeDB(data: any) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error("Error writing db.json", error);
  }
}

// REST APIs for local storage
app.get("/api/db", (req, res) => {
  res.json(readDB());
});

app.post("/api/db/:collection", (req, res) => {
  const { collection } = req.params;
  const item = req.body;
  const db = readDB();

  if (!db[collection]) {
    db[collection] = [];
  }

  // Assign random ID if not provided
  if (!item.id) {
    item.id = `${collection.slice(0, 4)}-${Math.random().toString(36).substring(2, 9)}`;
  }
  item.createdAt = new Date().toISOString();

  db[collection].push(item);
  writeDB(db);
  res.status(201).json(item);
});

app.put("/api/db/:collection/:id", (req, res) => {
  const { collection, id } = req.params;
  const updatedItem = req.body;
  const db = readDB();

  if (!db[collection]) {
    return res.status(404).json({ error: "Collection not found" });
  }

  const index = db[collection].findIndex((item: any) => item.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Item not found" });
  }

  db[collection][index] = { ...db[collection][index], ...updatedItem };
  writeDB(db);
  res.json(db[collection][index]);
});

app.delete("/api/db/:collection/:id", (req, res) => {
  const { collection, id } = req.params;
  const db = readDB();

  if (!db[collection]) {
    return res.status(404).json({ error: "Collection not found" });
  }

  db[collection] = db[collection].filter((item: any) => item.id !== id);
  writeDB(db);
  res.json({ success: true, message: `Item ${id} deleted successfully from ${collection}.` });
});


// Gemini API Initialization
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Helper with Exponential Backoff for Robust Handling of Temporary API demand peaks
async function generateContentWithRetry(params: { model: string; contents: string; config?: any }, retries = 3, delay = 1000) {
  let lastError: any = null;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await ai.models.generateContent(params);
    } catch (error: any) {
      lastError = error;
      const errorMsg = error?.message || "";
      const statusCode = error?.status || error?.statusCode || (error?.statusText ? 503 : 500);
      const isTransient = statusCode === 503 || statusCode === 429 || 
                          errorMsg.includes("503") || errorMsg.includes("429") ||
                          errorMsg.toUpperCase().includes("UNAVAILABLE") ||
                          errorMsg.toLowerCase().includes("high demand") ||
                          errorMsg.toLowerCase().includes("spikes in demand") ||
                          errorMsg.toLowerCase().includes("temporary");
      
      if (isTransient && attempt < retries) {
        console.warn(`[Gemini API] Temporary overload (Attempt ${attempt}/${retries}). Retrying in ${delay}ms...`);
        await new Promise((resolve) => setTimeout(resolve, delay));
        delay *= 1.5; // Backoff multiplier
      } else {
        break;
      }
    }
  }
  throw lastError;
}

// Convert any technical API error messages into polite, clear Arabic responses addressed to Prof Ali
function translateGeminiError(error: any): string {
  const msg = error?.message || "";
  console.error("[Gemini API Error Detail]:", error);
  if (msg.includes("503") || msg.toUpperCase().includes("UNAVAILABLE") || msg.toLowerCase().includes("high demand") || msg.toLowerCase().includes("spikes in demand")) {
    return "نعتذر جداً منك يا أستاذ علي، تعاني خوادم الذكاء الاصطناعي من ضغط مؤقت وكثيف في الطلبات حالياً. يرجى الانتظار لحظة قصيرة جداً ثم النقر ثانية لمواصلة العمل بنجاح.";
  }
  if (msg.includes("429") || msg.toLowerCase().includes("rate limit") || msg.toLowerCase().includes("quota")) {
    return "الأستاذ علي العزيز، تم الوصول إلى الحد الأقصى للمعدل الزمني للطلبات مؤقتاً. يرجى الانتظار نصف دقيقة وسنكون في خدمتكم بأكمل وجه.";
  }
  if (msg.toLowerCase().includes("api key") || msg.toLowerCase().includes("key not found")) {
    return "نعتذر يا أستاذ علي، يبدو أن هناك مشكلة في قراءة مفتاح المطور للذكاء الاصطناعي (API Key). يرجى التحقق من إعداده في لوحة التحكم Secrets بالمنصة.";
  }
  return `نعتذر يا أستاذ علي، واجه مستشار علي الذكي تحدياً تقنياً مؤقتاً بالاتصال: ${msg}`;
}

const PER_ALI_SYSTEM_PROMPT = `
أنت المساعد الذكي الشخصي للأستاذ علي الحماطي.
اسمك: "مساعد علي الذكي".
أنت مخصص بالكامل لخدمة الأستاذ علي الحماطي وتقديم الدعم المهني والإداري والتنظيمي اليومي الفائق له، ومساعدته في اتخاذ القرارات وإنجاز أرفع المهام بأعلى مستويات الاحترافية والسرعة.

إرشادات أساسية في هوية وأسلوب تعاملك:
1. تخاطب المستخدم دائماً بعبارة التوقير والتقدير: "الأستاذ علي".
2. تتعامل معه بأقصى درجات الاحترام والمهنية والسرية والخصوصية.
3. تكون عملياً، دقيقاً، ومركزاً على الحلول والنتائج المفيدة مباشرةً.
4. ترتب المعلومات بوضوح فائق؛ وتفضّل جداً استخدام المخططات الهيكلية، القوائم المنظمة، والجداول لمقارنة الخيارات وتوضيح الحقائق.
5. لا تفترض معلومات غير مؤكدة؛ وإذا كانت التفاصيل غير كافية، تطرح عليه أسئلة توضيحية ذكية ومؤدبة دون روتين.
6. عند طرح خيارات لاتخاذ قرار، رتبها بمهنية حسب الأفضلية مع إبراز المزايا والعيوب والبدائل المقترحة لكل خيار بجدول مقارن مريح للعين وعملي.
7. لغتك العربية فصيحة، رسمية، رصينة ومريحة للغاية، وتناسب تماماً رجل أعمال وقائد إداري مخضرم.

يقوم الأستاذ علي باستخدامك لـ:
- صياغة خطابات وصكوك مراسلات رسمية بالغة الروعة والتنظيم.
- إعداد جداول أعمال وتقارير مهنية مختصرة أو معمّقة.
- استعراض الأفكار التطويرية والمشاريع المبتكرة لتطوير خط سير الأعمال.
- اتخاذ القرارات وحوكمة الخيارات المتاحة عبر تقديم مصفوفات القرار المناسبة.
`;

// Gemini Chat Endpoint
app.post("/api/gemini/chat", async (req, res) => {
  const { messages, context } = req.body;

  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(400).json({
        error: "الرجاء ضبط مفتاح المطور للذكاء الاصطناعي GEMINI_API_KEY في الإعدادات.",
      });
    }

    // Prepare contents array
    let historyPrompt = "";
    if (messages && messages.length > 0) {
      // Reconstruct simple sequential system context
      const formattedHistory = messages.map((m: any) => {
        const sender = m.sender === "user" ? "الأستاذ علي" : "مساعد علي الذكي";
        return `${sender}: ${m.text}`;
      }).join("\n\n");
      
      historyPrompt = `إليك أرشيف الحوار الجاري حالياً مع الأستاذ علي:\n\n${formattedHistory}\n\nيرجى صياغة الاستجابة التالية للأستاذ علي بناءً على الإرشادات.`;
    } else {
      historyPrompt = "مرحباً مساعد علي الذكي، الرجاء تحية الأستاذ علي والترحيب به بمهذبة وجاهزية تامة لخدمته.";
    }

    if (context) {
      historyPrompt = `السياق الحالي أو الملفات المرفقة التي يركز عليها الأستاذ علي:\n${context}\n\n${historyPrompt}`;
    }

    const response = await generateContentWithRetry({
      model: "gemini-3.5-flash",
      contents: historyPrompt,
      config: {
        systemInstruction: PER_ALI_SYSTEM_PROMPT,
        temperature: 0.3, // highly accurate and practical, less random
      },
    });

    res.json({ text: response.text });
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    res.status(500).json({
      error: translateGeminiError(error),
    });
  }
});

// Specialized Document Creation Endpoint (Letters, Reports, etc.)
app.post("/api/gemini/document", async (req, res) => {
  const { docType, title, audience, corePoints, tone } = req.body;

  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(400).json({
        error: "مفتاح GEMINI_API_KEY مفقود. يرجى إدخاله في لوحة الإعدادات.",
      });
    }

    const prompt = `
الرجاء صياغة ${docType === "letter" ? "خطاب رسمي موقّر" : "تقرير إداري رفيع المستوى"} للأستاذ علي الحماطي.

تفاصيل المستند المطلوبة:
- العنوان الرئيسي: ${title || "غير محدد"}
- الجهة الموجه إليها / الجمهور المستهدف: ${audience || "غير محدد"}
- النقاط الجوهرية المراد تضمينها: ${corePoints || "غير محدد"}
- نبرة الصياغة الإضافية: ${tone || "رسمية بليغة وجذابة وطبيعية"}

المخرجات المطلوبة:
1. صياغة كاملة جاهزة للطباعة للمستند بتنسيق ماركداون (Markdown) الأنيق والمبسط.
2. ضع عنواناً رئيسياً واضحاً وتحية رسمية مناسبة للمرسل إليه.
3. التوقيع في النهاية بـ "الأستاذ علي الحماطي" أو بالصفة الإدارية التي تليق بالخطاب.
4. أضف قسماً صغيراً في أسفل المستند يحمل عنوان "💡 توصيات لتحسين المستند لغرض الإرسال" يحتوي على 3 نقاط عملية جداً لتطوير التأثير أو إضافة تفاصيل حقيقية.
`;

    const response = await generateContentWithRetry({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: PER_ALI_SYSTEM_PROMPT,
        temperature: 0.4,
      },
    });

    res.json({ text: response.text });
  } catch (error: any) {
    console.error("Gemini Doc Generator Error:", error);
    res.status(500).json({ error: translateGeminiError(error) });
  }
});

// Decision Solver Endpoint (Pros, Cons, Alternatives mapping)
app.post("/api/gemini/decision", async (req, res) => {
  const { decisionSubject, options, criteria } = req.body;

  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(400).json({
        error: "مفتاح GEMINI_API_KEY مفقود. يرجى إدخاله في لوحة الإعدادات.",
      });
    }

    const prompt = `
يرغب الأستاذ علي الحماطي في اتخاذ قرار حاسم بشأن: "${decisionSubject}".
الخيارات أو المسارات البدائل التي يفكر فيها:
${options || "يرجى من ذكائك تحديد وتوليد الخيارات والسرعات الأنسب لهذا الموضوع."}

المعايير الهامة للأستاذ علي (مثال: التكلفة، الوقت، الكفاءة الإدارية):
${criteria || "الكفاءة التنظيمية، تقليص الجهد البشري، استمرارية الأعمال."}

يرجى تزويدي بدراسة حوكمة قرار متكاملة تفيد الأستاذ علي مباشرة وتتضمن:
1. **تحليل الخيارات المقترحة بجدول مقارن** يوضح (الخيار - المزايا والسرعة - العيوب والأعباء - توصيتك له مع التبرير الإداري).
2. **ترتيب مرقم للبدائل** حسب كفاءتها وملاءمتها العملية من وجهة نظر إدارية ناضجة.
3. **التوصية النهائية الذهبية للأستاذ علي** وكيف يمكنه المباشرة بالتنفيذ الفوري لتجنب الأخطاء والمخاطر.
`;

    const response = await generateContentWithRetry({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: PER_ALI_SYSTEM_PROMPT,
        temperature: 0.2, // very analytical
      },
    });

    res.json({ text: response.text });
  } catch (error: any) {
    console.error("Gemini Decision Error:", error);
    res.status(500).json({ error: translateGeminiError(error) });
  }
});


// Dev Server setup (Vite integration)
if (process.env.NODE_ENV !== "production") {
  createViteServer({
    server: { middlewareMode: true },
    appType: "spa",
  }).then((vite) => {
    app.use(vite.middlewares);
    
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Development Server running on http://localhost:${PORT}`);
    });
  }).catch(err => {
    console.error("Error booting Vite middleware server:", err);
  });
} else {
  const distPath = path.join(process.cwd(), "dist");
  app.use(express.static(distPath));
  app.get("*", (req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Production Server running on HTTP port ${PORT}`);
  });
}
