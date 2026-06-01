import React, { useState, useEffect, useRef } from "react";
import { 
  LayoutDashboard, 
  CheckSquare, 
  FileText, 
  BrainCircuit, 
  Folders, 
  MessageSquare, 
  Send, 
  Plus, 
  Trash2, 
  Sparkles, 
  AlertCircle, 
  Check, 
  Loader2, 
  Clock, 
  FileDown, 
  Printer, 
  ChevronLeft, 
  ThumbsUp, 
  Calendar,
  AlertTriangle,
  Lightbulb,
  ArrowRightLeft,
  Lock,
  Unlock,
  KeyRound
} from "lucide-react";
import { formatArabicDate, parseMarkdown } from "./utils";
import { Task, DocumentDraft, ProjectPlan, IdeaItem, ChatSession, ChatMessage } from "./types";
import { motion, AnimatePresence } from "motion/react";

export default function App() {
  // Passcode Security States
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return sessionStorage.getItem("ali_assistant_unlocked") === "true";
    }
    return false;
  });
  const [savedPasscode, setSavedPasscode] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("ali_assistant_passcode") || "1122";
    }
    return "1122";
  });
  const [enteredPin, setEnteredPin] = useState<string>("");
  const [pinError, setPinError] = useState<string>("");
  const [showPinChangeModal, setShowPinChangeModal] = useState<boolean>(false);
  const [newPinInput, setNewPinInput] = useState<string>("");
  const [pinSuccessMsg, setPinSuccessMsg] = useState<string>("");

  const handlePinDigit = (digit: string) => {
    if (enteredPin.length < 4) {
      const val = enteredPin + digit;
      setEnteredPin(val);
      setPinError("");
      
      // Auto submit if 4 digits
      if (val === savedPasscode) {
        setTimeout(() => {
          setIsUnlocked(true);
          sessionStorage.setItem("ali_assistant_unlocked", "true");
          setEnteredPin("");
        }, 150);
      } else if (val.length === 4) {
        setTimeout(() => {
          setPinError("نعتذر منك الأستاذ علي، الرقم السري غير صحيح. يرجى إعادة المحاولة.");
          setEnteredPin("");
        }, 200);
      }
    }
  };

  const handleBackspace = () => {
    setEnteredPin(prev => prev.slice(0, -1));
    setPinError("");
  };

  useEffect(() => {
    if (isUnlocked) return;
    
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= "0" && e.key <= "9") {
        handlePinDigit(e.key);
      } else if (e.key === "Backspace") {
        handleBackspace();
      }
    };
    
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enteredPin, isUnlocked, savedPasscode]);

  // Navigation State
  const [activeTab, setActiveTab] = useState<"dashboard" | "chat" | "composer" | "decision" | "projects" | "tasks" | "ideas">("dashboard");
  
  // Database States
  const [tasks, setTasks] = useState<Task[]>([]);
  const [documents, setDocuments] = useState<DocumentDraft[]>([]);
  const [projects, setProjects] = useState<ProjectPlan[]>([]);
  const [ideas, setIdeas] = useState<IdeaItem[]>([]);
  const [chats, setChats] = useState<ChatSession[]>([]);
  const [activeChatId, setActiveChatId] = useState<string>("");
  const [loadingDb, setLoadingDb] = useState<boolean>(true);

  // loading indicators for Gemini
  const [generatingDoc, setGeneratingDoc] = useState<boolean>(false);
  const [analyzingDecision, setAnalyzingDecision] = useState<boolean>(false);
  const [chatLoading, setChatLoading] = useState<boolean>(false);

  // App Input States
  // 1. Task form state
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskPriority, setTaskPriority] = useState<"high" | "medium" | "low">("medium");
  const [taskCategory, setTaskCategory] = useState<"administrative" | "projects" | "official" | "personal">("administrative");
  const [taskDueDate, setTaskDueDate] = useState("");

  // 2. Document form state
  const [docType, setDocType] = useState<"letter" | "report" | "memo" | "proposal">("letter");
  const [docTitle, setDocTitle] = useState("");
  const [docRecipient, setDocRecipient] = useState("");
  const [docCorePoints, setDocCorePoints] = useState("");
  const [docTone, setDocTone] = useState("رسمية وقورة وبليغة");
  const [generatedDocContent, setGeneratedDocContent] = useState("");

  // School Letterhead States
  const [letterheadDay, setLetterheadDay] = useState<string>(() => {
    return new Date().toLocaleDateString("ar-YE", { weekday: "long" });
  });
  const [letterheadDate, setLetterheadDate] = useState<string>(() => {
    return new Date().toLocaleDateString("ar-YE", { year: "numeric", month: "long", day: "numeric" });
  });
  const [letterheadSubject, setLetterheadSubject] = useState<string>("");

  // Sync letterhead subject when docTitle changes
  useEffect(() => {
    if (docTitle) {
      setLetterheadSubject(docTitle);
    }
  }, [docTitle]);

  // 3. Decision form state
  const [decisionSubject, setDecisionSubject] = useState("");
  const [decisionOptions, setDecisionOptions] = useState("");
  const [decisionCriteria, setDecisionCriteria] = useState("");
  const [decisionResult, setDecisionResult] = useState("");

  // 4. Ideas form state
  const [ideaTitle, setIdeaTitle] = useState("");
  const [ideaDesc, setIdeaDesc] = useState("");
  const [ideaBenefits, setIdeaBenefits] = useState("");

  // 5. Chat states
  const [chatInput, setChatInput] = useState("");
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Initial Fetch of entire Database
  const fetchDatabase = async () => {
    try {
      setLoadingDb(true);
      const res = await fetch("/api/db");
      if (res.ok) {
        const data = await res.json();
        setTasks(data.tasks || []);
        setDocuments(data.documents || []);
        setProjects(data.projects || []);
        setIdeas(data.ideas || []);
        setChats(data.chats || []);
        
        // Auto-select latest chat or first chat
        if (data.chats && data.chats.length > 0) {
          setActiveChatId(data.chats[0].id);
        }
      }
    } catch (e) {
      console.error("Failed to load local DB state:", e);
    } finally {
      setLoadingDb(false);
    }
  };

  useEffect(() => {
    fetchDatabase();
  }, []);

  // Sync scroll on chat messages
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chats, activeChatId, chatLoading]);

  // General Create Helper in database
  const createDbItem = async (collection: string, payload: any) => {
    try {
      const res = await fetch(`/api/db/${collection}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const item = await res.json();
        await fetchDatabase();
        return item;
      }
    } catch (e) {
      console.error(`Error saving to ${collection}:`, e);
    }
  };

  // General Update Helper in database
  const updateDbItem = async (collection: string, id: string, payload: any) => {
    try {
      const res = await fetch(`/api/db/${collection}/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        await fetchDatabase();
      }
    } catch (e) {
      console.error(`Error updating ${collection}/${id}:`, e);
    }
  };

  // General Delete Helper
  const deleteDbItem = async (collection: string, id: string) => {
    try {
      const res = await fetch(`/api/db/${collection}/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await fetchDatabase();
      }
    } catch (e) {
      console.error(`Error deleting ${collection}/${id}:`, e);
    }
  };

  // Handlers for App Actions
  // 1. Task Hub Actions
  const handleAddNewTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;

    const newTask = {
      title: taskTitle,
      description: taskDesc,
      priority: taskPriority,
      status: "pending",
      category: taskCategory,
      dueDate: taskDueDate,
    };

    await createDbItem("tasks", newTask);
    
    // reset form
    setTaskTitle("");
    setTaskDesc("");
    setTaskPriority("medium");
    setTaskCategory("administrative");
    setTaskDueDate("");
  };

  const handleToggleTaskStatus = async (task: Task) => {
    const updatedStatus = task.status === "pending" ? "completed" : "pending";
    await updateDbItem("tasks", task.id, { status: updatedStatus });
  };

  // 2. Chatbot Helpers
  const handleSendChat = async (e?: React.FormEvent, presetMessage?: string) => {
    if (e) e.preventDefault();
    const finalMsg = presetMessage || chatInput;
    if (!finalMsg.trim()) return;

    if (!activeChatId) {
      // Create a new session first
      const newSession = await createDbItem("chats", {
        title: finalMsg.substring(0, 30) + "...",
        messages: []
      });
      if (newSession) {
        setActiveChatId(newSession.id);
        await executeChatCall(newSession.id, finalMsg);
      }
    } else {
      await executeChatCall(activeChatId, finalMsg);
    }
    
    if (!presetMessage) setChatInput("");
  };

  const executeChatCall = async (sessionId: string, userText: string) => {
    const targetSession = chats.find(c => c.id === sessionId);
    if (!targetSession) return;

    const newUserMessage: ChatMessage = {
      role: "user",
      content: userText,
      timestamp: new Date().toISOString()
    };

    const updatedMessages = [...targetSession.messages, newUserMessage];
    
    // Optimistically update React State
    const updatedChats = chats.map(c => {
      if (c.id === sessionId) {
        return { ...c, messages: updatedMessages };
      }
      return c;
    });
    setChats(updatedChats);
    setChatLoading(true);

    try {
      const res = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMessages.map(m => ({ sender: m.role, text: m.content })),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const apiResponse = data.text;

        const newModelMessage: ChatMessage = {
          role: "model",
          content: apiResponse,
          timestamp: new Date().toISOString()
        };

        const finalMessages = [...updatedMessages, newModelMessage];
        await updateDbItem("chats", sessionId, { messages: finalMessages });
      } else {
        const errorData = await res.json();
        alert(errorData.error || "عذراً، فشل المساعد في الاستجابة حالياً.");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setChatLoading(false);
    }
  };

  const handleStartNewChatSession = async () => {
    const dateStr = new Date().toLocaleDateString("ar-EG", { month: "short", day: "numeric" });
    const newSession = await createDbItem("chats", {
      title: `جلسة استشارية جديدة - ${dateStr}`,
      messages: [
        {
          role: "model",
          content: `مرحباً الأستاذ علي، أنا مساعدك الذكي الشخصي. يسرني تقديم المشورة والاستشارات الإدارية الفورية وتدوين أفكارك المبتكرة. كيف يمكنني إعانتك الآن؟`,
          timestamp: new Date().toISOString()
        }
      ]
    });
    if (newSession) {
      setActiveChatId(newSession.id);
      setActiveTab("chat");
    }
  };

  // 3. Document Composer Actions
  const handleComposeDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim()) return;

    setGeneratingDoc(true);
    setGeneratedDocContent("");

    try {
      const res = await fetch("/api/gemini/document", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          docType,
          title: docTitle,
          audience: docRecipient,
          corePoints: docCorePoints,
          tone: docTone
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setGeneratedDocContent(data.text);
      } else {
        alert("فشل في تحضير مسودة المستند. يرجى مراجعة الاتصال.");
      }
    } catch (error) {
      console.error(error);
    } finally {
      setGeneratingDoc(false);
    }
  };

  const saveGeneratedDocToDrafts = async () => {
    if (!docTitle || !generatedDocContent) return;
    
    await createDbItem("documents", {
      title: docTitle,
      content: generatedDocContent,
      type: docType,
      recipient: docRecipient
    });
    
    alert("تم حفظ مسودة المستند بنجاح في أرشيف صائغ الخطابات!");
  };

  // 4. Decision Maker Actions
  const handleEvaluateDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!decisionSubject.trim()) return;

    setAnalyzingDecision(true);
    setDecisionResult("");

    try {
      const res = await fetch("/api/gemini/decision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decisionSubject,
          options: decisionOptions,
          criteria: decisionCriteria
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setDecisionResult(data.text);
      } else {
        alert("تعذر على المساعد إجراء تحليل الحوكمة للقرار حالياً.");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAnalyzingDecision(false);
    }
  };

  const createProjectFromDecision = async () => {
    if (!decisionSubject || !decisionResult) return;

    const newProj = {
      title: `متابعة: ${decisionSubject}`,
      description: `خطة عمل مستخلصة من مستند حوكمة القرار المنجز للتنفيذ.`,
      phases: [
        { id: "ph1", name: "دراسة التوصية الإدارية وتبنيها", status: "in_progress" },
        { id: "ph2", name: "إعداد ميزانية وجدولة التنفيذ حيال الخيار المختار", status: "pending" },
        { id: "ph3", name: "قياس الفائدة المكتسبة ونسب النجاح", status: "pending" }
      ],
      status: "planning"
    };

    await createDbItem("projects", newProj);
    
    // Also save as a document/report report
    await createDbItem("documents", {
      title: `دراسة حوكمة قرارات: ${decisionSubject}`,
      content: decisionResult,
      type: "report",
      recipient: "الأستاذ علي الحماطي"
    });

    alert("رائع الأستاذ علي! تم إرسال مسودة القرار إلى لوحة المشاريع، وحفظ التقرير التفصيلي بالأرشيف لتسهيل إدارته.");
    setActiveTab("projects");
  };

  // 5. Idea Factory Actions
  const handleAddIdea = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ideaTitle.trim()) return;

    const newIdea = {
      title: ideaTitle,
      description: ideaDesc,
      potentialBenefits: ideaBenefits,
      status: "draft"
    };

    await createDbItem("ideas", newIdea);
    setIdeaTitle("");
    setIdeaDesc("");
    setIdeaBenefits("");
    
    alert("تم تدوين فكرتكم التطويرية بالأرشيف بنجاح!");
  };

  // Utility to handle high-fidelity PDF export & sharing via native print capabilities using a clean sandboxed iframe
  const handleExportToPDF = (title: string, markdownContent: string) => {
    const finalSubject = (title === docTitle && letterheadSubject) ? letterheadSubject : title;

    // Convert basic markdown lines into printer-friendly HTML markup
    const convertMarkdownToHtmlForPDF = (mdText: string): string => {
      if (!mdText) return "";
      const lines = mdText.split("\n");
      let html = "";
      let inList = false;
      let inTable = false;
      let tableHeaders: string[] = [];
      let tableRows: string[][] = [];

      const flushList = () => {
        if (inList) {
          html += "</ul>";
          inList = false;
        }
      };

      const flushTable = () => {
        if (inTable) {
          if (tableHeaders.length > 0 || tableRows.length > 0) {
            html += `<table style="width: 100%; border-collapse: collapse; margin: 15px 0;">`;
            if (tableHeaders.length > 0) {
              html += `<thead style="background-color: #f1f5f9;"><tr>`;
              tableHeaders.forEach(hd => {
                html += `<th style="border: 1px solid #cbd5e1; padding: 10px; font-weight: bold; background-color: #0d9488; color: white; text-align: right;">${hd}</th>`;
              });
              html += `</tr></thead>`;
            }
            html += `<tbody>`;
            tableRows.forEach((row, rIdx) => {
              html += `<tr style="${rIdx % 2 === 1 ? 'background-color: #f8fafc;' : 'background-color: #ffffff;'}">`;
              row.forEach(cell => {
                html += `<td style="border: 1px solid #cbd5e1; padding: 10px; text-align: right; color: #334155;">${cell}</td>`;
              });
              html += `</tr>`;
            });
            html += `</tbody></table>`;
          }
          tableHeaders = [];
          tableRows = [];
          inTable = false;
        }
      };

      lines.forEach((lineText) => {
        const line = lineText.trim();

        // Table divider, skip
        if (inTable && line.startsWith("|") && (line.includes("---") || line.includes("-:-"))) {
          return;
        }

        // Headers
        if (line.startsWith("#")) {
          flushList();
          flushTable();
          let level = 0;
          while (line[level] === "#") level++;
          const content = line.substring(level).trim();
          const fontSize = level === 1 ? "18px" : level === 2 ? "16px" : "14px";
          const color = "#0d9488";
          html += `<h${Math.min(level + 1, 6)} style="color: ${color}; font-size: ${fontSize}; font-weight: bold; font-family: 'Arial'; margin-top: 20px; margin-bottom: 10px; border-bottom: 1.5px solid #e2e8f0; padding-bottom: 5px;">${content}</h${Math.min(level + 1, 6)}>`;
          return;
        }

        // Blockquote
        if (line.startsWith(">")) {
          flushList();
          flushTable();
          const content = line.substring(1).trim();
          html += `<blockquote style="border-right: 4px solid #0d9488; background-color: #f0fdfa; padding: 12px; margin: 15px 0; color: #115e59; font-weight: bold; font-family: 'Arial';">${content}</blockquote>`;
          return;
        }

        // Tables
        if (line.startsWith("|")) {
          flushList();
          inTable = true;
          const cells = line.split("|").map(c => c.trim()).filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);
          if (tableHeaders.length === 0 && tableRows.length === 0) {
            tableHeaders = cells;
          } else {
            tableRows.push(cells);
          }
          return;
        } else if (inTable) {
          flushTable();
        }

        // Bullets
        if (line.startsWith("- ") || line.startsWith("* ")) {
          flushTable();
          if (!inList) {
            html += `<ul style="list-style-type: square; margin-right: 20px; padding-right: 15px;">`;
            inList = true;
          }
          const content = line.substring(2).trim();
          html += `<li style="margin-bottom: 6px; font-family: 'Arial'; font-size: 14px; line-height: 1.5; color: #334155;">${content}</li>`;
          return;
        } else if (inList) {
          flushList();
        }

        // Empty Line
        if (line === "") {
          html += `<p style="height: 12px; margin: 0;"></p>`;
          return;
        }

        // Default Paragraph
        const formattedLine = line.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
        html += `<p style="font-family: 'Arial'; line-height: 1.6; margin-bottom: 12px; font-size: 14px; color: #334155;">${formattedLine}</p>`;
      });

      flushList();
      flushTable();
      return html;
    };

    const docBodyHtml = convertMarkdownToHtmlForPDF(markdownContent);
    const letterheadHtml = `
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="utf-8">
        <title>${title}</title>
        <style>
          @media print {
            body { 
              -webkit-print-color-adjust: exact; 
              print-color-adjust: exact; 
              background-color: #ffffff;
              padding: 0 !important;
              margin: 0 !important;
            }
            @page { 
              size: A4 portrait; 
              margin: 15mm 15mm 15mm 15mm; 
            }
            .no-print {
              display: none !important;
            }
            .page-container {
              border: none !important;
              box-shadow: none !important;
              padding: 0 !important;
              margin: 0 !important;
              max-width: 100% !important;
            }
          }
          body {
            font-family: 'Arial', sans-serif;
            direction: rtl;
            text-align: right;
            font-size: 13.5px;
            color: #1e293b;
            background-color: #f1f5f9;
            padding: 24px;
            margin: 0;
          }
          .no-print {
            max-width: 800px;
            margin: 0 auto 20px auto;
            background-color: #fff;
            border-right: 5px solid #0d9488;
            border-top: 1px solid #e2e8f0;
            border-left: 1px solid #e2e8f0;
            border-bottom: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 20px;
            box-shadow: 0 4px 12px rgba(13, 148, 136, 0.15);
            font-family: 'Arial', sans-serif;
          }
          .no-print-header {
            font-size: 16px;
            font-weight: bold;
            color: #115e59;
            margin-bottom: 10px;
            display: flex;
            align-items: center;
            gap: 10px;
          }
          .no-print-text {
            font-size: 13px;
            color: #334155;
            line-height: 1.7;
            margin-bottom: 16px;
          }
          .no-print-actions {
            display: flex;
            gap: 12px;
          }
          .no-print-btn-primary {
            background-color: #0d9488;
            color: white;
            border: none;
            padding: 10px 22px;
            border-radius: 8px;
            font-weight: bold;
            cursor: pointer;
            font-size: 13.5px;
            transition: background-color 0.2s, transform 0.1s;
          }
          .no-print-btn-primary:hover {
            background-color: #0f766e;
            transform: translateY(-1px);
          }
          .no-print-btn-secondary {
            background-color: #e2e8f0;
            color: #475569;
            border: none;
            padding: 10px 18px;
            border-radius: 8px;
            font-weight: bold;
            cursor: pointer;
            font-size: 13.5px;
            transition: background-color 0.2s;
          }
          .no-print-btn-secondary:hover {
            background-color: #cbd5e1;
          }
          .page-container {
            max-width: 800px;
            margin: 0 auto;
            background-color: #ffffff;
            box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1);
            border: 1px solid #e2e8f0;
            border-radius: 4px;
            padding: 20mm;
            min-height: 297mm;
            box-sizing: border-box;
          }
          .header-table {
            width: 100%;
            border-collapse: collapse;
            border-bottom: 3px double #0d9488;
            margin-bottom: 25px;
          }
          .right-header {
            text-align: right;
            font-size: 11px;
            font-weight: bold;
            color: #1e293b;
            line-height: 1.6;
          }
          .center-header {
            text-align: center;
          }
          .left-header {
            text-align: left;
            font-size: 11px;
            font-weight: bold;
            color: #1e293b;
            line-height: 1.6;
          }
          .logo-box {
            width: 55px;
            height: 55px;
            background-color: #0d9488;
            border-radius: 12px;
            margin: 0 auto;
            text-align: center;
            color: #ffffff;
            font-weight: bold;
            font-size: 14px;
            line-height: 55px;
          }
          .logo-text {
            font-size: 12px;
            font-weight: bold;
            color: #0d9488;
            margin-top: 4px;
          }
          .logo-motto {
            font-size: 8px;
            color: #64748b;
          }
          .subject-container {
            text-align: center;
            margin: 15px auto;
          }
          .subject-box {
            display: inline-block;
            background-color: #f0fdfa;
            border: 1.5px solid #0d9488;
            border-radius: 8px;
            text-align: center;
            padding: 8px 24px;
            font-size: 14px;
            font-weight: bold;
            color: #115e59;
            width: auto;
            max-width: 100%;
          }
          .document-content {
            margin-top: 25px;
            line-height: 1.8;
            font-family: 'Arial';
            font-size: 13.5px;
            color: #1e293b;
            min-height: 350px;
          }
          .signature-section {
            margin-top: 60px;
            display: table;
            width: 100%;
          }
          .signature-row {
            display: table-row;
          }
          .signature-col {
            display: table-cell;
            width: 50%;
            text-align: center;
            font-size: 12px;
            font-weight: bold;
            color: #334155;
          }
          .doc-footer {
            margin-top: 70px;
            border-top: 1px solid #cbd5e1;
            padding-top: 10px;
            text-align: center;
            font-size: 9px;
            color: #94a3b8;
            font-weight: bold;
          }
        </style>
      </head>
      <body>
        <div class="no-print">
          <div class="no-print-header">
            <span>📄</span>
            <span>مدارس الرشيد الحديثة - معاينة المستند والمشاركة للهواتف</span>
          </div>
          <div class="no-print-text">
            أستاذ علي العزيز، لتنزيل هذا الخطاب أو المستند بصيغة ملف <strong>PDF</strong> جاهز للطباعة على هاتفكم الذكي:
            <br/>
            <strong>١.</strong> انقر على زر الأخضر الداكن <strong>"بدء التحميل والحفظ كـ PDF"</strong> أدناه لتنشيط نافذة الهاتف.
            <br/>
            <strong>٢.</strong> تأكد من اختيار الوجهة لتكون <strong>"حفظ كملف PDF" (Save as PDF)</strong> من قائمة الطابعات المتاحة، ثم اضغط على زر <strong>حفظ (Save)</strong> على هاتفك للاحتفاظ بالمستند فوراً.
          </div>
          <div class="no-print-actions">
            <button class="no-print-btn-primary" onclick="window.print();">
              📥 بدء التحميل والحفظ كـ PDF
            </button>
            <button class="no-print-btn-secondary" onclick="window.close();">
              رجوع
            </button>
          </div>
        </div>

        <div class="page-container">
          <table class="header-table">
            <tr>
              <td class="right-header" style="width: 35%; vertical-align: top; padding-bottom: 8px;">
                <div>الجمهورية اليمنية</div>
                <div>وزارة التربية والتعليم</div>
                <div>منطقة معين التعليمية</div>
                <div style="color: #0d9488;">مدارس الرشيد الحديثة - فرع البنين</div>
              </td>
              <td class="center-header" style="width: 30%; vertical-align: top; padding-bottom: 8px;">
                <svg width="55" height="55" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" style="display: block; margin: 0 auto; user-select: none;">
                  <rect width="100" height="100" rx="20" fill="#0d9488"/>
                  <path d="M50,75 L50,55" stroke="white" stroke-width="3.5" stroke-linecap="round"/>
                  <path d="M50,55 C37,43 23,48 18,58 L18,70 C23,60 37,55 50,65 Z" fill="#e2e8f0"/>
                  <path d="M50,55 C63,43 77,48 82,58 L82,70 C77,60 63,55 50,65 Z" fill="#cbd5e1"/>
                  
                  <path d="M50,48 C41,36 29,39 24,47 C29,39 41,36 50,48 Z" fill="#c084fc"/>
                  <path d="M50,48 C59,36 71,39 76,47 Z" fill="#a855f7"/>
                  
                  <path d="M50,41 C43,31 33,33 29,40 Z" fill="#facc15"/>
                  <path d="M50,41 C57,31 67,33 71,40 Z" fill="#eab308"/>
                  
                  <path d="M50,34 Q38,20 34,26 Z" fill="white"/>
                  <path d="M50,34 Q62,20 66,26 Z" fill="#cbd5e1"/>
                </svg>
                <div class="logo-text">مدارس الرشيد الحديثة</div>
                <div class="logo-motto">نساهم في بناء جيل نفخر به</div>
              </td>
              <td class="left-header" style="width: 35%; vertical-align: top; text-align: left; padding-bottom: 8px;">
                <div><span style="color: #64748b;">اليوم:</span> ${letterheadDay}</div>
                <div style="margin-top: 4px;"><span style="color: #64748b;">التاريخ:</span> ${letterheadDate}</div>
              </td>
            </tr>
          </table>
          
          <div class="subject-container">
            <div class="subject-box">
              الموضوع: ${finalSubject}
            </div>
          </div>
          
          <div class="document-content">
            ${docBodyHtml}
          </div>

          <div class="signature-section">
            <div class="signature-row">
              <div class="signature-col">
                <div>المشرف التعليمي بالفرع</div>
                <div style="margin-top: 45px; border-bottom: 1px dashed #cbd5e1; width: 140px; margin-left: auto; margin-right: auto;"></div>
              </div>
              <div class="signature-col">
                <div>المدير العام لمدارس الرشيد الحديثة فرع البنين</div>
                <div style="margin-top: 45px; border-bottom: 1px dashed #cbd5e1; width: 160px; margin-left: auto; margin-right: auto;"></div>
              </div>
            </div>
          </div>
          
          <div class="doc-footer">
            المساعد المكتبي لمدارس الرشيد الحديثة - صادر إلكترونياً عن الأستاذ علي
          </div>
        </div>

        <script>
          // Automatic invocation on load to streamline user tap on most mobile browsers
          window.addEventListener('DOMContentLoaded', () => {
            setTimeout(() => {
              window.print();
            }, 850);
          });
        </script>
      </body>
      </html>
    `;

    // 1. Try to open clean new tab/window for full compatibility and direct mobile print viewport
    let printWindow: Window | null = null;
    try {
      printWindow = window.open("", "_blank");
    } catch (e) {
      console.warn("Popup blocked, falling back to iframe approach.", e);
    }

    if (printWindow) {
      printWindow.document.write(letterheadHtml);
      printWindow.document.close();
    } else {
      // 2. Fallback to iframe printing if popups are fully blocked
      const iframe = document.createElement("iframe");
      iframe.style.position = "fixed";
      iframe.style.right = "0";
      iframe.style.bottom = "0";
      iframe.style.width = "0";
      iframe.style.height = "0";
      iframe.style.border = "0";
      document.body.appendChild(iframe);

      const frameDoc = iframe.contentWindow?.document || iframe.contentDocument;
      if (frameDoc) {
        frameDoc.open();
        // Since it's in a hidden iframe, hide the custom guidelines banner
        frameDoc.write(letterheadHtml.replace('class="no-print"', 'class="no-print" style="display:none;"'));
        frameDoc.close();
      }

      setTimeout(() => {
        if (iframe.contentWindow) {
          iframe.contentWindow.focus();
          iframe.contentWindow.print();
        }
        setTimeout(() => {
          if (iframe.parentNode) {
            document.body.removeChild(iframe);
          }
        }, 2000);
      }, 600);
    }
  };

  const handlePrintDocument = (contentId: string) => {
    // Re-route printable-doc to high-fidelity PDF print layout for maximum quality without full refresh
    if (contentId === "printable-doc") {
      handleExportToPDF(docTitle, generatedDocContent);
    } else {
      const printContent = document.getElementById(contentId);
      if (!printContent) return;
      const originalContent = document.body.innerHTML;
      document.body.innerHTML = printContent.innerHTML;
      window.print();
      document.body.innerHTML = originalContent;
      window.location.reload();
    }
  };

  const handleExportToWord = (title: string, markdownContent: string) => {
    // Convert basic markdown lines into Word-compatible HTML markup
    const convertMarkdownToHtml = (mdText: string): string => {
      if (!mdText) return "";
      const lines = mdText.split("\n");
      let html = "";
      let inList = false;
      let inTable = false;
      let tableHeaders: string[] = [];
      let tableRows: string[][] = [];

      const flushList = () => {
        if (inList) {
          html += "</ul>";
          inList = false;
        }
      };

      const flushTable = () => {
        if (inTable) {
          if (tableHeaders.length > 0 || tableRows.length > 0) {
            html += `<table style="width: 100%; border-collapse: collapse; margin: 15px 0;">`;
            if (tableHeaders.length > 0) {
              html += `<thead style="background-color: #f1f5f9;"><tr>`;
              tableHeaders.forEach(hd => {
                html += `<th style="border: 1px solid #cbd5e1; padding: 10px; font-weight: bold; background-color: #0d9488; color: white; text-align: right;">${hd}</th>`;
              });
              html += `</tr></thead>`;
            }
            html += `<tbody>`;
            tableRows.forEach((row, rIdx) => {
              html += `<tr style="${rIdx % 2 === 1 ? 'background-color: #f8fafc;' : 'background-color: #ffffff;'}">`;
              row.forEach(cell => {
                html += `<td style="border: 1px solid #cbd5e1; padding: 10px; text-align: right; color: #334155;">${cell}</td>`;
              });
              html += `</tr>`;
            });
            html += `</tbody></table>`;
          }
          tableHeaders = [];
          tableRows = [];
          inTable = false;
        }
      };

      lines.forEach((lineText) => {
        const line = lineText.trim();

        // Table divider, skip
        if (inTable && line.startsWith("|") && (line.includes("---") || line.includes("-:-"))) {
          return;
        }

        // Headers
        if (line.startsWith("#")) {
          flushList();
          flushTable();
          let level = 0;
          while (line[level] === "#") level++;
          const content = line.substring(level).trim();
          const fontSize = level === 1 ? "18px" : level === 2 ? "16px" : "14px";
          const color = "#0d9488";
          html += `<h${Math.min(level + 1, 6)} style="color: ${color}; font-size: ${fontSize}; font-weight: bold; font-family: 'Arial'; margin-top: 20px; margin-bottom: 10px; border-bottom: 1.5px solid #e2e8f0; padding-bottom: 5px;">${content}</h${Math.min(level + 1, 6)}>`;
          return;
        }

        // Blockquote
        if (line.startsWith(">")) {
          flushList();
          flushTable();
          const content = line.substring(1).trim();
          html += `<blockquote style="border-right: 4px solid #0d9488; background-color: #f0fdfa; padding: 12px; margin: 15px 0; color: #115e59; font-weight: bold; font-family: 'Arial';">${content}</blockquote>`;
          return;
        }

        // Tables
        if (line.startsWith("|")) {
          flushList();
          inTable = true;
          const cells = line.split("|").map(c => c.trim()).filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);
          if (tableHeaders.length === 0 && tableRows.length === 0) {
            tableHeaders = cells;
          } else {
            tableRows.push(cells);
          }
          return;
        } else if (inTable) {
          flushTable();
        }

        // Bullets
        if (line.startsWith("- ") || line.startsWith("* ")) {
          flushTable();
          if (!inList) {
            html += `<ul style="list-style-type: square; margin-right: 20px; padding-right: 15px;">`;
            inList = true;
          }
          const content = line.substring(2).trim();
          html += `<li style="margin-bottom: 6px; font-family: 'Arial'; font-size: 14px; line-height: 1.5; color: #334155;">${content}</li>`;
          return;
        } else if (inList) {
          flushList();
        }

        // Empty Line
        if (line === "") {
          html += `<p style="height: 12px; margin: 0;"></p>`;
          return;
        }

        // Default Paragraph
        const formattedLine = line.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
        html += `<p style="font-family: 'Arial'; line-height: 1.6; margin-bottom: 12px; font-size: 14px; color: #334155;">${formattedLine}</p>`;
      });

      flushList();
      flushTable();
      return html;
    };

    const docBodyHtml = convertMarkdownToHtml(markdownContent);
    
    // Word Document Template utilizing Yemen ministries & Al-Rasheed header
    const wordDocumentContent = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset="utf-8">
        <title>${title}</title>
        <style>
          @page {
            size: A4;
            margin: 1.0in 1.0in 1.0in 1.0in;
          }
          body {
            font-family: 'Arial', sans-serif;
            direction: rtl;
            text-align: right;
            font-size: 14px;
            color: #1e293b;
          }
          .header-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 25px;
          }
          .right-header {
            text-align: right;
            font-size: 11px;
            font-weight: bold;
            color: #0f172a;
            line-height: 1.5;
          }
          .center-header {
            text-align: center;
          }
          .left-header {
            text-align: left;
            font-size: 11px;
            font-weight: bold;
            color: #0f172a;
            line-height: 1.5;
          }
          .logo-text {
            font-size: 13px;
            font-weight: bold;
            color: #0d9488;
            margin-top: 4px;
          }
          .logo-motto {
            font-size: 8px;
            color: #64748b;
          }
          .subject-box {
            background-color: #f0fdfa;
            border: 1.5px solid #0d9488;
            text-align: center;
            padding: 10px;
            margin: 20px auto;
            width: 75%;
            font-size: 15px;
            font-weight: bold;
            color: #115e59;
          }
          .doc-footer {
            margin-top: 60px;
            border-top: 1px solid #e2e8f0;
            padding-top: 10px;
            text-align: center;
            font-size: 9px;
            color: #94a3b8;
          }
        </style>
      </head>
      <body>
        <table class="header-table" style="width: 100%; border-bottom: 2px solid #0d9488; margin-bottom: 25px;">
          <tr>
            <td style="text-align: right; vertical-align: top; width: 35%; padding-bottom: 10px;">
              <div style="font-weight: bold; font-size: 11px; color: #1e293b; font-family: 'Arial';">الجمهورية اليمنية</div>
              <div style="font-weight: bold; font-size: 11px; color: #1e293b; font-family: 'Arial';">وزارة التربية والتعليم</div>
              <div style="font-weight: bold; font-size: 11px; color: #1e293b; font-family: 'Arial';">منطقة معين التعليمية</div>
              <div style="font-weight: bold; font-size: 11px; color: #0d9488; font-family: 'Arial';">مدارس الرشيد الحديثة - فرع البنين</div>
            </td>
            <td style="text-align: center; vertical-align: top; width: 30%; padding-bottom: 10px;">
              <!-- Embedded clean vector-like circle representing school branding -->
              <div style="width: 60px; height: 60px; background-color: #0d9488; border-radius: 12px; margin: 0 auto; display: block; text-align: center; line-height: 60px; color: #ffffff; font-weight: bold; font-size: 15px; font-family: 'Arial';">
                الرشيد
              </div>
              <div class="logo-text" style="font-size: 12px; font-weight: bold; color: #0d9488; margin-top: 4px; font-family: 'Arial';">مدارس الرشيد الحديثة</div>
              <div class="logo-motto" style="font-size: 8px; color: #64748b; font-family: 'Arial';">نساهم في بناء جيل نفخر به</div>
            </td>
            <td style="text-align: left; vertical-align: top; width: 35%; padding-bottom: 10px;">
              <div style="font-size: 11px; color: #1e293b; font-family: 'Arial';"><span style="color: #64748b;">اليوم:</span> ${letterheadDay}</div>
              <div style="font-size: 11px; color: #1e293b; font-family: 'Arial'; margin-top: 5px;"><span style="color: #64748b;">التاريخ:</span> ${letterheadDate}</div>
            </td>
          </tr>
        </table>
        
        <div style="text-align: center; margin: 15px auto;">
          <div class="subject-box" style="display: inline-block; background-color: #f0fdfa; border: 1.5px solid #0d9488; padding: 10px 24px; font-weight: bold; font-size: 15px; color: #115e59; font-family: 'Arial'; border-radius: 8px;">
            الموضوع: ${letterheadSubject || title}
          </div>
        </div>
        
        <div class="document-body" style="margin-top: 25px; line-height: 1.6; font-family: 'Arial';">
          ${docBodyHtml}
        </div>
        
        <div class="doc-footer" style="margin-top: 60px; border-top: 1px solid #cbd5e1; padding-top: 10px; text-align: center; font-size: 9px; color: #94a3b8; font-family: 'Arial';">
          المدير العام لمدارس الرشيد الحديثة فرع البنين - صادر عبر المساعد الذكي للأستاذ علي
        </div>
      </body>
      </html>
    `;
    
    // Create download trigger
    const blob = new Blob(['\ufeff' + wordDocumentContent], {
      type: 'application/msword;charset=utf-8'
    });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title || "مستند_الرشيد_الحديثة"}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Quick stats calculations
  const pendingTasks = tasks.filter(t => t.status === "pending");
  const highPriorityTasks = pendingTasks.filter(t => t.priority === "high");
  const activeProjects = projects.filter(p => p.status === "active");

  if (!isUnlocked) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center font-sans antialiased text-slate-100 p-4 relative overflow-hidden" style={{ direction: "rtl" }}>
        
        {/* Subtle executive background glowing mesh */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-teal-500/10 rounded-full filter blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-amber-500/5 rounded-full filter blur-3xl pointer-events-none"></div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md bg-slate-900/90 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-2xl backdrop-blur-md relative z-10 flex flex-col items-center text-center space-y-6"
        >
          {/* Logo Badge */}
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-teal-600 to-emerald-500 flex items-center justify-center text-white shadow-lg shadow-teal-500/20">
            <Lock className="w-8 h-8 animate-pulse text-amber-300" />
          </div>

          <div className="space-y-2">
            <h2 className="text-xl md:text-2xl font-black tracking-tight text-slate-100">
              بوابة الوصول الآمن للأستاذ علي
            </h2>
            <p className="text-xs text-slate-400">
              يرجى إدخال الرمز السري المكون من 4 أرقام لتأمين واجهة العمل وحفظ المراسلات
            </p>
          </div>

          {/* Code Dots Indicator */}
          <div className="flex gap-4 justify-center items-center py-2">
            {[0, 1, 2, 3].map((index) => (
              <motion.div
                key={index}
                animate={{
                  scale: enteredPin.length > index ? [1, 1.2, 1] : 1,
                  backgroundColor: enteredPin.length > index ? "#0d9488" : "#334155"
                }}
                transition={{ duration: 0.15 }}
                className="w-4 h-4 rounded-full border border-slate-700 transition"
              />
            ))}
          </div>

          {/* Error Message */}
          <div className="h-8 flex items-center justify-center">
            <AnimatePresence mode="wait">
              {pinError && (
                <motion.div 
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 5 }}
                  className="text-xs bg-red-500/10 text-red-400 border border-red-500/20 px-3 py-1.5 rounded-lg flex items-center justify-center gap-2"
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{pinError}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Virtual Digit Keypad */}
          <div className="grid grid-cols-3 gap-3 w-full max-w-[280px]">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => (
              <button
                key={digit}
                onClick={() => handlePinDigit(digit)}
                className="w-16 h-16 rounded-full bg-slate-800 hover:bg-slate-750 text-xl font-bold font-mono text-slate-200 border border-slate-700/60 active:scale-95 transition-all flex items-center justify-center mx-auto"
              >
                {digit}
              </button>
            ))}
            {/* Backspace Button */}
            <button
              onClick={handleBackspace}
              className="w-16 h-16 rounded-full bg-slate-800/40 hover:bg-red-900/25 text-red-400 text-xs font-semibold active:scale-95 transition-all flex items-center justify-center mx-auto"
            >
              مسح
            </button>
            {/* Zero Button */}
            <button
              onClick={() => handlePinDigit("0")}
              className="w-16 h-16 rounded-full bg-slate-800 hover:bg-slate-750 text-xl font-bold font-mono text-slate-200 border border-slate-700/60 active:scale-95 transition-all flex items-center justify-center mx-auto"
            >
              0
            </button>
          </div>

          {/* Help Information Card */}
          <div className="w-full bg-slate-800/40 border border-slate-800 rounded-xl p-3 text-right">
            <p className="text-[11px] text-slate-400 leading-relaxed font-sans flex items-start gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-teal-500 shrink-0 mt-0.5" />
              <span>
                الرمز الافتراضي للدخول هو <strong className="text-teal-400 font-mono">1122</strong>.
                يمكن للأستاذ علي تغيير الرمز السري من ترويسة المساعد المكتبي في أي وقت.
              </span>
            </p>
          </div>

        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans select-none antialiased" style={{ direction: "rtl" }}>
      
      {/* Upper Status Line & Corporate Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          
          {/* Logo & Welcome text */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-600 flex items-center justify-center text-white shadow-md shadow-teal-150">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
                مساعد علي الذكي
                <span className="text-xs bg-teal-100 text-teal-800 px-2 py-0.5 rounded-full font-medium">المكتبي الخاص</span>
              </h1>
              <p className="text-xs text-slate-400">نظام دعم القرار وإداري شخصي ذكي للأستاذ علي الحماطي</p>
            </div>
          </div>

          {/* Time and User Display & Security Actions */}
          <div className="flex items-center gap-3 flex-wrap text-xs">
            <div className="bg-slate-100 border border-slate-200 text-slate-600 px-3 py-1.5 rounded-md flex items-center gap-2 font-mono">
              <Clock className="w-3.5 h-3.5 text-teal-600" />
              <span>{new Date().toLocaleDateString("ar-EG", { weekday: "long", year: "numeric", month: "short", day: "numeric" })}</span>
            </div>
            
            <div className="bg-teal-50 px-3 py-1.5 rounded-md text-teal-800 font-medium flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-teal-500 inline-block animate-ping"></span>
              <span>الأستاذ علي</span>
            </div>

            {/* Change Passcode Action */}
            <button
              onClick={() => {
                setNewPinInput("");
                setShowPinChangeModal(true);
              }}
              className="px-3 py-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 flex items-center gap-1 font-semibold transition"
              title="تعديل الرقم السري"
            >
              <KeyRound className="w-3.5 h-3.5 text-teal-600" />
              <span>تغيير الرمز السري</span>
            </button>

            {/* Logout/Lock Action */}
            <button
              onClick={() => {
                setIsUnlocked(false);
                sessionStorage.removeItem("ali_assistant_unlocked");
              }}
              className="px-3 py-1.5 rounded-md bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 flex items-center gap-1 font-semibold transition"
              title="خروج وقفل المساعد"
            >
              <Lock className="w-3.5 h-3.5 text-red-500" />
              <span>خروج آمن</span>
            </button>
          </div>

        </div>
      </header>

      {/* Main Workspace Frame */}
      <div className="max-w-7xl mx-auto w-full flex-1 flex flex-col md:flex-row gap-6 p-4 md:p-6">
        
        {/* Right-Aligned Sidebar Navigation */}
        <aside className="w-full md:w-64 shrink-0 flex flex-col gap-2">
          
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col gap-1">
            <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400 px-3 mb-2">أقسام المساعد المكتبي</p>
            
            <button
              id="sidebar-nav-dashboard"
              onClick={() => setActiveTab("dashboard")}
              className={`w-full text-right px-4 py-3 rounded-lg flex items-center gap-3 text-sm font-medium transition-all ${
                activeTab === "dashboard"
                  ? "bg-teal-600 text-white shadow-md shadow-teal-600/10"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-800"
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>لوحة التحكم المركزية</span>
            </button>

            <button
              id="sidebar-nav-chat"
              onClick={() => setActiveTab("chat")}
              className={`w-full text-right px-4 py-3 rounded-lg flex items-center gap-3 text-sm font-medium transition-all ${
                activeTab === "chat"
                  ? "bg-teal-600 text-white shadow-md shadow-teal-600/10"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-800"
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>جلسة المحادثة والاستشارات</span>
            </button>

            <button
              id="sidebar-nav-composer"
              onClick={() => setActiveTab("composer")}
              className={`w-full text-right px-4 py-3 rounded-lg flex items-center gap-3 text-sm font-medium transition-all ${
                activeTab === "composer"
                  ? "bg-teal-600 text-white shadow-md shadow-teal-600/10"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-800"
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>صائغ الخطابات والتقارير</span>
            </button>

            <button
              id="sidebar-nav-decision"
              onClick={() => setActiveTab("decision")}
              className={`w-full text-right px-4 py-3 rounded-lg flex items-center gap-3 text-sm font-medium transition-all ${
                activeTab === "decision"
                  ? "bg-teal-600 text-white shadow-md shadow-teal-600/10"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-800"
              }`}
            >
              <BrainCircuit className="w-4 h-4" />
              <span>حوكمة ودراسة القرارات</span>
            </button>

            <button
              id="sidebar-nav-projects"
              onClick={() => setActiveTab("projects")}
              className={`w-full text-right px-4 py-3 rounded-lg flex items-center gap-3 text-sm font-medium transition-all ${
                activeTab === "projects"
                  ? "bg-teal-600 text-white shadow-md shadow-teal-600/10"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-800"
              }`}
            >
              <Folders className="w-4 h-4" />
              <span>مخطط السير والمشاريع</span>
            </button>

            <button
              id="sidebar-nav-tasks"
              onClick={() => setActiveTab("tasks")}
              className={`w-full text-right px-4 py-3 rounded-lg flex items-center gap-3 text-sm font-medium transition-all ${
                activeTab === "tasks"
                  ? "bg-teal-600 text-white shadow-md shadow-teal-600/10"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-800"
              }`}
            >
              <CheckSquare className="w-4 h-4" />
              <span>منظم الأولويات والمهام</span>
              {pendingTasks.length > 0 && (
                <span className="mr-auto bg-red-100 text-red-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {pendingTasks.length}
                </span>
              )}
            </button>

            <button
              id="sidebar-nav-ideas"
              onClick={() => setActiveTab("ideas")}
              className={`w-full text-right px-4 py-3 rounded-lg flex items-center gap-3 text-sm font-medium transition-all ${
                activeTab === "ideas"
                  ? "bg-teal-600 text-white shadow-md shadow-teal-600/10"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-800"
              }`}
            >
              <Lightbulb className="w-4 h-4" />
              <span>بنك الأفكار التطويرية</span>
            </button>
          </div>

          {/* Prompt Assist Launcher Card */}
          <div className="bg-slate-900 text-slate-100 rounded-xl p-4 shadow-md flex flex-col gap-3">
            <div className="flex items-center gap-2 text-amber-400">
              <Sparkles className="w-4 h-4" />
              <span className="font-bold text-xs uppercase tracking-wider">طلب استشارة فورية</span>
            </div>
            <p className="text-slate-300 text-xs leading-relaxed">
              افتح جلسة استشارية جديدة مصممة خصيصاً للتوجيه الإداري وترتيب مخططات عملك الراهنة.
            </p>
            <button
              onClick={handleStartNewChatSession}
              className="w-full text-center bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold py-2 rounded-lg transition-all"
            >
              بدء استشارة جديدة +
            </button>
          </div>

        </aside>

        {/* Content Panel Area */}
        <main className="flex-1 min-w-0">
          <AnimatePresence mode="wait">
            
            {/* TAB 1: CENTRAL CONTROL DASHBOARD */}
            {activeTab === "dashboard" && (
              <motion.div
                key="dashboard-tab"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-6"
              >
                {/* Executive Welcome Hero Banner */}
                <div className="bg-gradient-to-l from-slate-900 via-slate-800 to-slate-950 rounded-2xl p-6 md:p-8 text-white relative shadow-lg overflow-hidden border border-slate-700">
                  <div className="relative z-10 space-y-3">
                    <span className="text-xs bg-amber-400/20 text-amber-300 border border-amber-400/30 px-3 py-1 rounded-full font-semibold">مرحباً بك، المتحدث والمشرف الرئيسي للأستاذ علي</span>
                    <h2 className="text-xl md:text-3xl font-extrabold tracking-tight">الأستاذ علي الحماطي المحترم</h2>
                    <p className="text-slate-300 text-sm leading-relaxed max-w-2xl">
                        أهلاً بك في منصتكم التنفيذية المخصصة. أنا مساعدك الرقمي الشامل، مبرمج بكل دقة لمساعدة سماحتكم في حوكمة وصياغة القرارات والخطابات الرسمية، وتنظيم جداول أعمالكم ومشاريعكم بشكل لحظي وباحترافية كاملة.
                    </p>
                    <div className="pt-2 flex flex-wrap gap-2">
                      <button 
                        onClick={() => setActiveTab("chat")} 
                        className="bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold px-4 py-2 rounded-lg shadow-sm transition-all flex items-center gap-1"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>اسأل المساعد الذكي الآن</span>
                      </button>
                      <button 
                        onClick={() => setActiveTab("composer")} 
                        className="bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-semibold px-4 py-2 rounded-lg transition-all flex items-center gap-1"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>صياغة خطاب موجه جديد</span>
                      </button>
                    </div>
                  </div>
                  <div className="absolute left-0 bottom-0 top-0 w-1/3 bg-radial-gradient opacity-10 pointer-events-none"></div>
                </div>

                {/* Dashboard Executive Bento Stats */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  
                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-2">
                    <span className="text-xs text-slate-400 block font-medium">المهام القائمة العاجلة</span>
                    <div className="flex items-center justify-between">
                      <span className="text-2xl font-black text-slate-800">{pendingTasks.length}</span>
                      <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center font-bold">
                        <CheckSquare className="w-4 h-4" />
                      </div>
                    </div>
                    <span className="text-[10px] text-red-600 block bg-red-50 px-2 py-0.5 rounded-sm inline-block font-medium">
                      منها {highPriorityTasks.length} مهام ذات أولوية قصوى
                    </span>
                  </div>

                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-2">
                    <span className="text-xs text-slate-400 block font-medium">مسودات الخطابات والتقارير</span>
                    <div className="flex items-center justify-between">
                      <span className="text-2xl font-black text-slate-800">{documents.length}</span>
                      <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center font-bold">
                        <FileText className="w-4 h-4" />
                      </div>
                    </div>
                    <span className="text-[10px] text-teal-600 block bg-teal-50 px-2 py-0.5 rounded-sm inline-block font-medium">خطابات وجداول أعمال رسمية جاهزة للطباعة</span>
                  </div>

                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-2">
                    <span className="text-xs text-slate-400 block font-medium">مشاريع إدارية قيد المتابعة</span>
                    <div className="flex items-center justify-between">
                      <span className="text-2xl font-black text-slate-800">{activeProjects.length}</span>
                      <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                        <Folders className="w-4 h-4" />
                      </div>
                    </div>
                    <span className="text-[10px] text-amber-600 block bg-amber-50 px-2 py-0.5 rounded-sm inline-block font-medium">تحسين العمليات والأتمتة الإدارية</span>
                  </div>

                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-2">
                    <span className="text-xs text-slate-400 block font-medium">بنك الأفكار التطويرية</span>
                    <div className="flex items-center justify-between">
                      <span className="text-2xl font-black text-slate-800">{ideas.length}</span>
                      <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                        <Lightbulb className="w-4 h-4" />
                      </div>
                    </div>
                    <span className="text-[10px] text-indigo-600 block bg-indigo-50 px-2 py-0.5 rounded-sm inline-block font-medium">مبادرات إبداعية لتحسين الجودة</span>
                  </div>

                </div>

                {/* Main Content Split: Important Items Overview & Quick Consult Form */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  
                  {/* Executive Urgent Tasks Pane */}
                  <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 lg:col-span-2 space-y-4">
                    <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                      <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                        <CheckSquare className="w-4 h-4 text-teal-600" />
                        <span>أبرز جدول المهام المطلوبة</span>
                      </h3>
                      <button 
                        onClick={() => setActiveTab("tasks")} 
                        className="text-xs text-teal-600 hover:text-teal-700 font-semibold"
                      >
                        عرض المهام كلها ←
                      </button>
                    </div>

                    <div className="space-y-3">
                      {tasks.slice(0, 3).map((task) => (
                        <div 
                          key={task.id} 
                          onClick={() => handleToggleTaskStatus(task)}
                          className={`p-3.5 rounded-lg border transition-all cursor-pointer flex gap-3 ${
                            task.status === "completed" 
                              ? "bg-slate-50 border-slate-200 text-slate-400 line-through" 
                              : "bg-white border-slate-200 hover:border-slate-300 shadow-xxs"
                          }`}
                        >
                          <div className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                            task.status === "completed" 
                              ? "bg-teal-50 border-teal-500 text-teal-600" 
                              : "border-slate-300"
                          }`}>
                            {task.status === "completed" && <Check className="w-3.5 h-3.5" />}
                          </div>
                          
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex justify-between items-start gap-2">
                              <p className="font-bold text-slate-700 text-xs truncate">{task.title}</p>
                              <span className={`text-[9px] px-1.5 py-0.5 rounded shrink-0 font-bold ${
                                task.priority === "high" 
                                  ? "bg-red-100 text-red-800" 
                                  : task.priority === "medium" 
                                    ? "bg-amber-100 text-amber-800" 
                                    : "bg-teal-100 text-teal-800"
                              }`}>
                                {task.priority === "high" ? "عاجل" : task.priority === "medium" ? "متوسط" : "عادي"}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 truncate">{task.description}</p>
                            {task.dueDate && (
                              <p className="text-[10px] text-slate-400 flex items-center gap-1 font-mono pt-1">
                                <Clock className="w-3 h-3 text-slate-300" />
                                <span>تاريخ الاستحقاق: {task.dueDate}</span>
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                      {tasks.length === 0 && (
                        <div className="text-center p-8 border border-dashed rounded-lg bg-slate-50 text-slate-400 text-xs">
                          لا توجد أي مهام قائمة بجدولك حالياً. يمكنك إضافة أول مهمة من تبويب المهام.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Suggestions for Ali */}
                  <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4">
                    <h3 className="font-bold text-slate-850 text-xs flex items-center gap-2 pb-2 border-b border-slate-100">
                      <Sparkles className="w-4 h-4 text-amber-500" />
                      <span>مقترحات استشارية ذكية لليوم</span>
                    </h3>
                    
                    <p className="text-slate-500 text-xs leading-relaxed">
                      الأستاذ علي، يوصي المساعد اليوم بتبني إحدى هذه المهام الإدارية السلسة لضمان التنظيم الاستراتيجي العالي:
                    </p>

                    <div className="space-y-2">
                      <button 
                        onClick={() => {
                          setDocTitle("خطاب تهنئة بالشراكة الجديدة");
                          setDocRecipient("معالي المدير التنفيذي للجهة الشريكة المحترم");
                          setDocCorePoints("تقديم أخلص التهاني بمناسبة توقيع مذكرات التفاهم والتأكيد على تفعيل التعاون المشترك");
                          setDocType("letter");
                          setActiveTab("composer");
                        }}
                        className="w-full text-right p-2.5 rounded-lg border border-slate-150 hover:bg-teal-50 hover:border-teal-200 text-xs text-slate-700 transition"
                      >
                        ✍️ صياغة خطاب شراكة جديدة
                      </button>

                      <button 
                        onClick={() => {
                          setDecisionSubject("التحول لـ أرشفة سحابية لتخزين المستندات الإدارية");
                          setDecisionOptions("دراسة تبني حلول تخزين مأمونة ذات حوكمة وطنية عالية بدلاً من الخوادم الفيزيائية اليدوية");
                          setDecisionCriteria("أمن البيانات، الكلفة، سهولة الوصول الفوري للملفات");
                          setActiveTab("decision");
                        }}
                        className="w-full text-right p-2.5 rounded-lg border border-slate-150 hover:bg-teal-50 hover:border-teal-200 text-xs text-slate-700 transition"
                      >
                        🧠 تقييم قرار الأرشفة السحابية
                      </button>

                      <button 
                        onClick={() => {
                          setActiveTab("chat");
                        }}
                        className="w-full text-right p-2.5 rounded-lg border border-slate-150 hover:bg-teal-50 hover:border-teal-200 text-xs text-slate-700 transition"
                      >
                        📋 إعداد جدول روتيني لإدارة الأولويات
                      </button>
                    </div>

                  </div>

                </div>

                {/* Layout History Archives View (Latest Documents Generated) */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
                  <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                    <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                      <FileText className="w-4 h-4 text-indigo-500" />
                      <span>مسودات الخطابات والتقارير المحفوظة مؤخراً</span>
                    </h3>
                    <button 
                      onClick={() => setActiveTab("composer")} 
                      className="text-xs text-indigo-600 hover:text-indigo-700 font-semibold"
                    >
                      محرر المستندات ←
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {documents.slice(0, 4).map((doc) => (
                      <div key={doc.id} className="p-4 rounded-lg border border-slate-150 hover:border-slate-300 bg-slate-50/50 space-y-2 flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-center font-bold text-xs mb-1">
                            <span className="text-slate-800 truncate font-sans">{doc.title}</span>
                            <span className="text-[10px] bg-slate-200 text-slate-600 px-2 py-0.5 rounded-md font-semibold">
                              {doc.type === "letter" ? "خطاب" : doc.type === "report" ? "تقرير" : "أعمال إدارية"}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed font-sans font-medium text-right">
                            {doc.content.replace(/[#*`]/g, "").substring(0, 100)}...
                          </p>
                        </div>
                        
                        <div className="space-y-2 pt-2 border-t border-slate-100">
                          <div className="flex justify-between items-center text-[9px] text-slate-400 font-mono">
                            <span>{doc.recipient ? `إلى: ${doc.recipient}` : "مستند رسمي"}</span>
                            <span>{formatArabicDate(doc.createdAt)}</span>
                          </div>
                          
                          <div className="flex justify-between items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                setDocTitle(doc.title);
                                setDocType(doc.type as any);
                                setDocRecipient(doc.recipient || "");
                                setGeneratedDocContent(doc.content);
                                setActiveTab("composer");
                              }}
                              className="text-[10px] text-teal-700 hover:text-white bg-teal-50 hover:bg-teal-600 border border-teal-200 hover:border-teal-650 px-2.5 py-1 rounded-md font-bold transition cursor-pointer"
                            >
                              فتح في المحرر
                            </button>
                             <button
                              type="button"
                              onClick={() => handleExportToWord(doc.title, doc.content)}
                              className="text-[10px] text-indigo-700 hover:text-white bg-indigo-50 hover:bg-indigo-650 border border-indigo-200 hover:border-indigo-650 px-2.5 py-1 rounded-md font-bold transition flex items-center gap-0.5 cursor-pointer"
                            >
                              <FileText className="w-3 h-3" />
                              <span>تصدير Word</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleExportToPDF(doc.title, doc.content)}
                              className="text-[10px] text-rose-700 hover:text-white bg-rose-50 hover:bg-rose-650 border border-rose-200 hover:border-rose-650 px-2.5 py-1 rounded-md font-bold transition flex items-center gap-1 cursor-pointer"
                            >
                              <FileDown className="w-3.5 h-3.5" />
                              <span>تصدير PDF</span>
                            </button>
                          </div>
                        </div>

                      </div>
                    ))}
                    {documents.length === 0 && (
                      <div className="col-span-2 text-center p-8 border border-dashed rounded-lg bg-slate-50 text-slate-400 text-xs">
                        لم يجز الأستاذ علي أي مستندات رسمية هناً حتى الآن. صمم أي مستند أولاً في قسم صائغ الخطابات!
                      </div>
                    )}
                  </div>
                </div>

              </motion.div>
            )}

            {/* TAB 2: SMART ADVISORY CHAT */}
            {activeTab === "chat" && (
              <motion.div
                key="chat-tab"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-[calc(100vh-180px)] min-h-[550px] overflow-hidden"
              >
                {/* Chat Panel Title */}
                <div className="bg-slate-900 text-white p-4 flex justify-between items-center shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-teal-500 flex items-center justify-center text-white">
                      <Sparkles className="w-4.5 h-4.5 animate-pulse" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm">مساعد علي الذكي</h3>
                      <p className="text-[10px] text-teal-300">مستشارك الإداري الرقمي المباشر والأمين</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={handleStartNewChatSession}
                      className="bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xs px-2.5 py-1 rounded transition"
                    >
                      بدء جلسة جديدة +
                    </button>
                    {activeChatId && (
                      <button 
                        onClick={() => deleteDbItem("chats", activeChatId)}
                        className="bg-red-500/20 hover:bg-red-500/40 text-red-300 border border-red-500/30 text-xs p-1 rounded transition"
                        title="حذف الجلسة الحالية"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Main Split: Left Area Sidebar Chats / Right Messages */}
                <div className="flex-1 flex overflow-hidden">
                  
                  {/* Sidebar with Chats Logs history */}
                  <div className="w-64 border-l border-slate-200 bg-slate-50/50 flex flex-col overflow-y-auto hidden md:flex shrink-0">
                    <p className="p-3 text-[10px] font-bold text-slate-400 border-b border-slate-200">جلسات الاستشارة المخزنة</p>
                    <div className="flex-1 space-y-1 p-2">
                      {chats.map((ch) => (
                        <div
                          key={ch.id}
                          onClick={() => setActiveChatId(ch.id)}
                          className={`p-3 rounded-md text-right text-xs cursor-pointer transition-all ${
                            activeChatId === ch.id 
                              ? "bg-teal-50 border-r-4 border-teal-600 text-teal-800 font-bold" 
                              : "hover:bg-slate-200/50 text-slate-600"
                          }`}
                        >
                          <div className="truncate font-sans">{ch.title}</div>
                          <span className="text-[9px] text-slate-400 font-mono inline-block pt-1">
                            {formatArabicDate(ch.createdAt)}
                          </span>
                        </div>
                      ))}
                      {chats.length === 0 && (
                        <div className="text-center text-slate-400 text-[10px] p-6">لا توجد سجلات بعد.</div>
                      )}
                    </div>
                  </div>

                  {/* Messaging Panel */}
                  <div className="flex-1 flex flex-col justify-between bg-slate-50 overflow-hidden">
                    
                    {/* Chat log messages area */}
                    <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
                      {chats.find(c => c.id === activeChatId)?.messages.map((msg, index) => (
                        <div
                          key={index}
                          className={`flex items-start gap-3 max-w-[85%] ${
                            msg.role === "user" ? "mr-auto flex-row-reverse" : "ml-auto"
                          }`}
                        >
                          
                          {/* Sender icon */}
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs shadow-xs ${
                            msg.role === "user" 
                              ? "bg-slate-300 text-slate-800"
                              : "bg-teal-600 text-white"
                          }`}>
                            {msg.role === "user" ? "أ ع" : <Sparkles className="w-3.5 h-3.5" />}
                          </div>

                          {/* Message box */}
                          <div className="space-y-1">
                            <div className={`p-4 rounded-2xl shadow-xs leading-relaxed text-sm ${
                              msg.role === "user"
                                ? "bg-slate-800 text-slate-100 rounded-tr-none text-right font-medium"
                                : "bg-white text-slate-800 rounded-tl-none text-right border border-slate-200"
                            }`}>
                              {parseMarkdown(msg.content)}
                            </div>
                            <span className="text-[9px] text-slate-400 font-mono block px-1 text-left">
                              {formatArabicDate(msg.timestamp)}
                            </span>
                          </div>

                        </div>
                      ))}

                      {chatLoading && (
                        <div className="flex items-start gap-3 ml-auto max-w-[85%]">
                          <div className="w-8 h-8 rounded-full bg-teal-600 text-white flex items-center justify-center shrink-0">
                            <Loader2 className="w-4 h-4 animate-spin" />
                          </div>
                          <div className="space-y-1">
                            <div className="p-4 rounded-xl rounded-tl-none bg-white text-slate-600 border border-slate-200 text-xs flex items-center gap-2">
                              <span>المساعد علي الذكي يفكر ويصوغ الاستجابة المناسبة...</span>
                            </div>
                          </div>
                        </div>
                      )}

                      <div ref={chatBottomRef} />
                    </div>

                    {/* Pre-populated Prompt Starters for quick typing */}
                    <div className="px-4 py-2 bg-slate-100 border-t border-slate-200 flex flex-wrap gap-1.5 overflow-x-auto shrink-0 select-none">
                      <span className="text-[10px] text-slate-400 font-bold self-center">مواضيع تنظيمية مبسطة:</span>
                      <button 
                        onClick={(e) => handleSendChat(e, "لخص لي أهمية تقليص الجهد البشري وأتمتة المراسلات")} 
                        className="text-[11px] bg-white border hover:bg-teal-50 hover:border-teal-200 px-2.5 py-1 rounded text-slate-700 transition duration-150 shrink-0"
                      >
                         أتمتة المراسلات الإدارية
                      </button>
                      <button 
                        onClick={(e) => handleSendChat(e, "احتاج مقترحات لحل مشكلة تأخر الردود على الخطابات الرسمية")} 
                        className="text-[11px] bg-white border hover:bg-teal-50 hover:border-teal-200 px-2.5 py-1 rounded text-slate-700 transition duration-150 shrink-0"
                      >
                         حلول تأخر المراسلات
                      </button>
                      <button 
                        onClick={(e) => handleSendChat(e, "احتاج مصفوفة لمساعدتي في ترتيب أولوياتي اليومية للأسبوع القادم")} 
                        className="text-[11px] bg-white border hover:bg-teal-50 hover:border-teal-200 px-2.5 py-1 rounded text-slate-700 transition duration-150 shrink-0"
                      >
                         ترتيب الأولويات الإدارية
                      </button>
                    </div>

                    {/* Input Field form */}
                    <nav className="bg-white p-3 border-t border-slate-200 shrink-0">
                      <form onSubmit={handleSendChat} className="flex gap-2">
                        <input
                          type="text"
                          value={chatInput}
                          onChange={(e) => setChatInput(e.target.value)}
                          placeholder="تحدث مع مساعدك، مثلاً: 'صمم لي مسودة خطاب دعوة' أو 'لخص المتطلبات'..."
                          className="flex-1 px-4 py-2.5 border rounded-xl text-xs font-medium focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 bg-slate-50 outline-none transition"
                        />
                        <button
                          type="submit"
                          disabled={chatLoading || !chatInput.trim()}
                          className="bg-teal-600 hover:bg-teal-500 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 disabled:opacity-40"
                        >
                          <span>إرسال</span>
                          <Send className="w-3.5 h-3.5 rotate-180" />
                        </button>
                      </form>
                    </nav>

                  </div>

                </div>

              </motion.div>
            )}

            {/* TAB 3: DOCUMENT & LETTER COMPOSER */}
            {activeTab === "composer" && (
              <motion.div
                key="composer-tab"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-6"
              >
                {/* Form Input parameters on the Left 5 columns */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs lg:col-span-5 space-y-4 h-fit">
                  
                  <div className="border-b pb-2">
                    <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                      <FileText className="w-4.5 h-4.5 text-teal-600" />
                      <span>صائغ ومحرر الخطابات الرسمية المبدع</span>
                    </h3>
                    <p className="text-[10px] text-slate-400">تحضير مستندات عالية الاحترافية والتحية الفائقة للأستاذ علي</p>
                  </div>

                  <form onSubmit={handleComposeDocument} className="space-y-4">
                    
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">نوع المستند</label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { id: "letter", label: "خطاب رسمي" },
                          { id: "report", label: "تقرير مفصل" },
                          { id: "memo", label: "مذكرة داخلية" },
                          { id: "proposal", label: "مقترح عمل" },
                        ].map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setDocType(t.id as any)}
                            className={`px-3 py-2 border rounded-lg text-xs font-semibold transition ${
                              docType === t.id 
                                ? "bg-teal-50 border-teal-500 text-teal-800" 
                                : "border-slate-200 hover:bg-slate-50 text-slate-600"
                            }`}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">العنوان أو موضوع الصياغة</label>
                      <input
                        type="text"
                        required
                        placeholder="مثل: خطاب اعتذار أو دعوة لحضور لقاء"
                        value={docTitle}
                        onChange={(e) => setDocTitle(e.target.value)}
                        className="w-full px-3.5 py-2 border rounded-lg text-xs text-slate-700 focus:outline-teal-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">الجهة الموجه إليها (المستلم)</label>
                      <input
                        type="text"
                        placeholder="مثال: مدير الجودة، الشركاء الاستراتيجيين"
                        value={docRecipient}
                        onChange={(e) => setDocRecipient(e.target.value)}
                        className="w-full px-3.5 py-2 border rounded-lg text-xs text-slate-700 focus:outline-teal-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">النقاط الرئيسية (جوهر الرسالة)</label>
                      <textarea
                        rows={4}
                        required
                        placeholder="اكتب الأفكار بالعامية أو كنقاط مبسطة لكي يقوم المساعد بصياغتها بلغة بالغة الأناقة والعمق..."
                        value={docCorePoints}
                        onChange={(e) => setDocCorePoints(e.target.value)}
                        className="w-full px-3.5 py-2 border rounded-lg text-xs text-slate-700 focus:outline-teal-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">نبرة وصياغة المستند</label>
                      <select
                        value={docTone}
                        onChange={(e) => setDocTone(e.target.value)}
                        className="w-full px-3.5 py-2 border rounded-lg text-xs text-slate-700 bg-white focus:outline-teal-500"
                      >
                        <option value="رسمية وقورة وبليغة وموجهة">رسمية بليغة بعبارات التقدير والاحترام</option>
                        <option value="حماسية وتشجيعية لقيادة الموظفين">تشجيعية وحصيفة للقيادة الإدارية</option>
                        <option value="توصية مختصرة مباشرة دون ديباجات">عملية موجزة ومباشرة بالنقاط</option>
                        <option value="أكاديمية مهنية تحليلية">أكاديمية رصينة للتقارير المعمقة</option>
                      </select>
                    </div>

                    <button
                      type="submit"
                      disabled={generatingDoc}
                      className="w-full bg-teal-600 hover:bg-teal-500 text-white font-bold py-2.5 rounded-lg text-xs transition duration-150 flex items-center justify-center gap-2"
                    >
                      {generatingDoc ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>جاري صياغة وتحبير المستند...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          <span>تصدير المسودة الذكية</span>
                        </>
                      )}
                    </button>

                  </form>
                </div>

                {/* Right Area 7 columns: Document Live Editor & View results */}
                <div className="lg:col-span-7 flex flex-col gap-4">
                  <div className="bg-white rounded-xl border border-slate-200 shadow-xs flex-1 flex flex-col overflow-hidden min-h-[450px]">
                    
                    <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 flex justify-between items-center shadow-xxs">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-teal-500"></span>
                        <h4 className="font-bold text-xs text-slate-700">المظهر النهائي والمسودة المكتوبة</h4>
                      </div>
                      
                      {generatedDocContent && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={saveGeneratedDocToDrafts}
                            className="text-[11px] bg-teal-500/10 hover:bg-teal-500/20 text-teal-850 border border-teal-200/50 px-2.5 py-1 rounded transition flex items-center gap-1 font-bold cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>حفظ كمسودة</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExportToWord(docTitle, generatedDocContent)}
                            className="text-[11px] bg-indigo-650 hover:bg-indigo-600 text-white px-2.5 py-1 rounded transition flex items-center gap-1 font-bold shadow-sm cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>تصدير إلى Word</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExportToPDF(docTitle, generatedDocContent)}
                            className="text-[11px] bg-rose-700 hover:bg-rose-600 text-white px-2.5 py-1 rounded transition flex items-center gap-1 font-bold shadow-sm cursor-pointer"
                          >
                            <FileDown className="w-3.5 h-3.5" />
                            <span>تصدير ومشاركة PDF</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePrintDocument("printable-doc")}
                            className="text-[11px] bg-slate-200 hover:bg-slate-300 text-slate-700 px-2.5 py-1 rounded transition flex items-center gap-1 font-bold cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>طباعة مباشرة</span>
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="p-4 md:p-6 flex-1 overflow-y-auto bg-slate-100" id="printable-doc2">
                      {generatedDocContent ? (
                        <div id="printable-doc" className="bg-white max-w-2xl mx-auto p-6 md:p-8 border border-slate-200 rounded-lg shadow-sm relative text-right flex flex-col font-sans" style={{ direction: "rtl" }}>
                          
                          {/* TOP SCHOOL LETTERHEAD HEADER */}
                          <div className="grid grid-cols-3 gap-4 border-b-2 border-teal-600 pb-4 mb-5 items-center">
                            
                            {/* RIGHT SIDE (Arabic Dept Labels) */}
                            <div className="text-right text-[10px] md:text-[11px] text-slate-800 space-y-1 font-bold leading-relaxed">
                              <div>الجمهورية اليمنية</div>
                              <div>وزارة التربية والتعليم</div>
                              <div>منطقة معين التعليمية</div>
                              <div className="text-teal-700">مدارس الرشيد الحديثة - فرع البنين</div>
                            </div>
                            
                            {/* CENTER LOGO */}
                            <div className="flex flex-col items-center text-center justify-center">
                              {/* Integrated beautiful Al-Rasheed logo SVG representation */}
                              <svg className="w-12 h-12 md:w-14 md:h-14 pointer-events-none drop-shadow-xs" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <rect width="100" height="100" rx="20" fill="#0d9488"/>
                                <path d="M50,75 L50,55" stroke="white" strokeWidth="3.5" strokeLinecap="round"/>
                                <path d="M50,55 C37,43 23,48 18,58 L18,70 C23,60 37,55 50,65 Z" fill="#e2e8f0"/>
                                <path d="M50,55 C63,43 77,48 82,58 L82,70 C77,60 63,55 50,65 Z" fill="#cbd5e1"/>
                                
                                <path d="M50,48 C41,36 29,39 24,47 C29,39 41,36 50,48 Z" fill="#c084fc"/>
                                <path d="M50,48 C59,36 71,39 76,47 Z" fill="#a855f7"/>
                                
                                <path d="M50,41 C43,31 33,33 29,40 Z" fill="#facc15"/>
                                <path d="M50,41 C57,31 67,33 71,40 Z" fill="#eab308"/>
                                
                                <path d="M50,34 Q38,20 34,26 Z" fill="white"/>
                                <path d="M50,34 Q62,20 66,26 Z" fill="#cbd5e1"/>
                              </svg>
                              <div className="text-[10px] font-extrabold mt-1 text-teal-800 font-sans">مدارس الرشيد الحديثة</div>
                              <div className="text-[8px] text-slate-400 font-sans">نساهم في بناء جيل نفخر به</div>
                            </div>
                            
                            {/* LEFT SIDE (Live Day and Date info) */}
                            <div className="text-left text-[10px] md:text-[11px] text-slate-800 space-y-1.5 leading-normal">
                              <div className="flex justify-end items-center gap-1">
                                <span className="text-slate-400 font-bold">اليوم:</span>
                                <input 
                                  type="text" 
                                  value={letterheadDay} 
                                  onChange={(e) => setLetterheadDay(e.target.value)} 
                                  className="text-right border-b border-dashed border-slate-300 focus:border-teal-500 bg-transparent text-[11px] w-20 px-1 outline-none font-bold text-slate-800 font-sans"
                                />
                              </div>
                              <div className="flex justify-end items-center gap-1">
                                <span className="text-slate-400 font-bold">التاريخ:</span>
                                <input 
                                  type="text" 
                                  value={letterheadDate} 
                                  onChange={(e) => setLetterheadDate(e.target.value)} 
                                  className="text-right border-b border-dashed border-slate-300 focus:border-teal-500 bg-transparent text-[11px] w-28 px-1 outline-none font-bold text-slate-800 font-mono"
                                />
                              </div>
                            </div>
                            
                          </div>
                          
                          {/* CENTER SUBJECT (في الوسط تحت الشعار الموضوع) */}
                          <div className="w-full text-center my-3">
                            <div className="inline-block bg-teal-50/70 border border-teal-200/60 rounded-xl px-6 py-2 shadow-xxs">
                              <div className="text-[10px] text-teal-600 font-bold mb-1">الموضوع:</div>
                              <div className="relative inline-block min-w-[200px] max-w-full">
                                {/* Hidden mirror to size the container to the exact text length */}
                                <span className="invisible whitespace-pre font-extrabold text-sm px-2 block select-none h-5 overflow-hidden">
                                  {letterheadSubject || "الموضوع المطلوب"}
                                </span>
                                <input 
                                  type="text" 
                                  value={letterheadSubject} 
                                  onChange={(e) => setLetterheadSubject(e.target.value)} 
                                  className="absolute inset-0 w-full h-full text-center font-extrabold text-slate-800 border-b-2 border-teal-600/30 focus:border-teal-600 bg-transparent text-sm px-2 outline-none font-sans"
                                />
                              </div>
                            </div>
                          </div>

                          <div className="text-slate-700 leading-relaxed font-sans mt-4 text-[13.5px] md:text-[14px] border-t border-slate-100 pt-4 min-h-[250px]">
                            {parseMarkdown(generatedDocContent)}
                          </div>

                          {/* FOOTER OF LETTERHEAD */}
                          <div className="mt-10 pt-4 border-t border-slate-150 flex justify-between items-center text-[9px] text-slate-400 font-bold font-sans">
                            <div>المدير العام لمدارس الرشيد الحديثة - فرع البنين</div>
                            <div>صفحة ١ من ١</div>
                            <div>المساعد الذكي للأستاذ علي</div>
                          </div>

                        </div>
                      ) : (
                        <div className="h-full bg-white flex flex-col justify-center items-center text-center text-slate-400 space-y-3 p-8 border border-slate-200 rounded-lg">
                          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                            <FileText className="w-6 h-6" />
                          </div>
                          <div>
                            <p className="font-bold text-slate-500 text-xs">مسودة المستند فارغة حالياً</p>
                            <p className="text-[11px] text-slate-400 mt-1">يرجى ملء النموذج الإداري على اليمين والنقر على "تصدير المسودة الذكية".</p>
                          </div>
                        </div>
                      )}
                    </div>

                  </div>
                </div>

              </motion.div>
            )}

            {/* TAB 4: DECISION STUDY HUB */}
            {activeTab === "decision" && (
              <motion.div
                key="decision-tab"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-6"
              >
                {/* Inputs for Decision Maker */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs lg:col-span-5 h-fit space-y-4">
                  <div className="border-b pb-2">
                    <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                      <BrainCircuit className="w-4.5 h-4.5 text-indigo-600" />
                      <span>حوكمة وفحص المزايا والعيوب للقرارات الإدارية</span>
                    </h3>
                    <p className="text-[10px] text-slate-400">أداة حوكمة لتثمين الخيارات ومقارنة المخرجات وصقل التوصيات</p>
                  </div>

                  <form onSubmit={handleEvaluateDecision} className="space-y-4">
                    
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">موضوع القرار الرئيسي</label>
                      <input
                        type="text"
                        required
                        placeholder="مثل: الاستعانة بشريك خارجي للإشراف على البنية التحتية"
                        value={decisionSubject}
                        onChange={(e) => setDecisionSubject(e.target.value)}
                        className="w-full px-3.5 py-2 border rounded-lg text-xs text-slate-700 focus:outline-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">الخيارات البديلة المقترحة</label>
                      <textarea
                        rows={3}
                        placeholder="توضيح البديل أ، البديل ب.. أو دع المساعد يحدد الأفضل بالأبعاد"
                        value={decisionOptions}
                        onChange={(e) => setDecisionOptions(e.target.value)}
                        className="w-full px-3.5 py-2 border rounded-lg text-xs text-slate-700 focus:outline-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">العوامل والمعايير الهامة للأستاذ علي</label>
                      <input
                        type="text"
                        placeholder="مثال: ترشيد الميزانية والإنفاق السنوي، جودة الأداء الفني"
                        value={decisionCriteria}
                        onChange={(e) => setDecisionCriteria(e.target.value)}
                        className="w-full px-3.5 py-2 border rounded-lg text-xs text-slate-700 focus:outline-indigo-500"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={analyzingDecision}
                      className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 rounded-lg text-xs transition duration-150 flex items-center justify-center gap-2"
                    >
                      {analyzingDecision ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>جاري فحص الخيارات وحوكمة البدائل...</span>
                        </>
                      ) : (
                        <>
                          <BrainCircuit className="w-4 h-4" />
                          <span>إجراء عملية فحص وحوكمة للقرار</span>
                        </>
                      )}
                    </button>

                  </form>
                </div>

                {/* Analytical output on the right 7 Columns */}
                <div className="lg:col-span-7 flex flex-col gap-4">
                  <div className="bg-white rounded-xl border border-slate-200 shadow-xs flex-1 flex flex-col overflow-hidden min-h-[450px]">
                    
                    <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 flex justify-between items-center shadow-xxs">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                        <h4 className="font-bold text-xs text-slate-700">دراسة حوكمة القرار المنجزة</h4>
                      </div>

                      {decisionResult && (
                        <button
                          onClick={createProjectFromDecision}
                          className="text-[11px] bg-teal-600 hover:bg-teal-500 text-white border border-teal-700/10 px-2.5 py-1 rounded transition flex items-center gap-1.5"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>التبني كخطة عمل بمخطط المشاريع</span>
                        </button>
                      )}
                    </div>

                    <div className="p-6 md:p-8 flex-1 overflow-y-auto">
                      {decisionResult ? (
                        <div className="bg-white p-4 border border-slate-100 rounded-md shadow-xxs">
                          {parseMarkdown(decisionResult)}
                        </div>
                      ) : (
                        <div className="h-full flex flex-col justify-center items-center text-center text-slate-400 space-y-3 p-8">
                          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                            <BrainCircuit className="w-6 h-6" />
                          </div>
                          <div>
                            <p className="font-bold text-slate-500 text-xs">شاشة العرض فارغة حالياً</p>
                            <p className="text-[11px] text-slate-400 mt-1">الرجاء إدخال تفاصيل موضوع القرار على اليمين ثم النقر على "إجراء عملية فحص وحوكمة للقرار".</p>
                          </div>
                        </div>
                      )}
                    </div>

                  </div>
                </div>

              </motion.div>
            )}

            {/* TAB 5: TIMELINE & PROJECTS WORKFLOWS */}
            {activeTab === "projects" && (
              <motion.div
                key="projects-tab"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-6"
              >
                
                {/* Upper banner info */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex justify-between items-center flex-wrap gap-4">
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                      <Folders className="w-4.5 h-4.5 text-teal-600" />
                      <span>متابعة السير والمشاريع الاستراتيجية</span>
                    </h3>
                    <p className="text-xs text-slate-450 mt-1">يتولى المساعد تتبع إنجاز مراحل المبادرات التي يعتمدها الأستاذ علي علي خط الزمن</p>
                  </div>

                  <button 
                    onClick={() => {
                      const title = prompt("يرجى إدخال عنوان المشروع الجديد للأستاذ علي:");
                      const desc = prompt("يرجى كتابة وصف موجز عن المشروع:");
                      if (title) {
                        createDbItem("projects", {
                          title,
                          description: desc || "مخطط عمل مصمم إدارياً ومبسط",
                          phases: [
                            { id: "p1", name: "المرحلة الأولى: حصر وتنظيم المتطلبات", status: "in_progress" },
                            { id: "p2", name: "المرحلة الثانية: التأسيس والصياغة الرئيسية", status: "pending" },
                            { id: "p3", name: "المرحلة الثالثة: الإطلاق والتحقق المكتبي", status: "pending" }
                          ],
                          status: "active"
                        });
                      }
                    }}
                    className="bg-teal-650 hover:bg-teal-600 text-white bg-slate-805 hover:bg-slate-900 border border-slate-800 text-xs font-semibold px-4 py-2 rounded-lg transition"
                  >
                    تدشين مشروع جديد +
                  </button>
                </div>

                {/* Projects Bento Cards list */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {projects.map((proj) => (
                    <div key={proj.id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between space-y-4">
                      
                      <div className="space-y-2">
                        <div className="flex justify-between items-start">
                          <h4 className="font-bold text-slate-800 text-xs">{proj.title}</h4>
                          <span className={`text-[10px] px-2 py-0.5 rounded font-semibold ${
                            proj.status === "active" 
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200 border" 
                              : "bg-slate-100 text-slate-600"
                          }`}>
                            {proj.status === "active" ? "نشط حالياً" : "في التخطيط"}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 leading-relaxed font-sans">{proj.description}</p>
                      </div>

                      {/* Display phases and subtasks */}
                      <div className="space-y-3 pt-3 border-t border-slate-100/80">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">مراحل التنفيذ على خط الزمن:</p>
                        
                        <div className="relative pr-3 space-y-4 border-r border-slate-200 mr-2">
                          {proj.phases.map((phase) => (
                            <div key={phase.id} className="relative flex items-center justify-between gap-2">
                              {/* circular dot on timeline */}
                              <div className={`absolute -right-[16.5px] w-2.5 h-2.5 rounded-full border border-white ${
                                phase.status === "completed" 
                                  ? "bg-teal-500" 
                                  : phase.status === "in_progress" 
                                    ? "bg-amber-500 animate-pulse" 
                                    : "bg-slate-300"
                              }`} />
                              
                              <span className={`text-xs pl-2 shrink-0 ${
                                phase.status === "completed" 
                                  ? "text-slate-400 line-through" 
                                  : phase.status === "in_progress" 
                                    ? "text-slate-800 font-bold" 
                                    : "text-slate-500"
                              }`}>
                                {phase.name}
                              </span>

                              <div className="flex gap-1.5 mr-auto">
                                <button
                                  onClick={() => {
                                    const updatedPhases = proj.phases.map(p => {
                                      if (p.id === phase.id) {
                                        const nextStatus = p.status === "pending" ? "in_progress" : p.status === "in_progress" ? "completed" : "pending";
                                        return { ...p, status: nextStatus };
                                      }
                                      return p;
                                    });
                                    updateDbItem("projects", proj.id, { phases: updatedPhases });
                                  }}
                                  className="text-[9px] bg-slate-100 hover:bg-slate-200 text-slate-600 px-2 py-0.5 rounded"
                                >
                                  تحديث الحالة
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Delete Project action */}
                      <div className="pt-2 flex justify-end">
                        <button 
                          onClick={() => deleteDbItem("projects", proj.id)}
                          className="text-red-500 hover:text-red-650 text-[11px] font-semibold flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>إلغاء أرشفة المشروع</span>
                        </button>
                      </div>

                    </div>
                  ))}
                  {projects.length === 0 && (
                    <div className="col-span-2 text-center p-12 border border-dashed rounded-xl bg-white text-slate-400 text-xs space-y-2">
                      <p className="font-bold">لا يوجد أي مشاريع قيد التتبع بالأفق حالياً.</p>
                      <p className="text-[11px] text-slate-400">انقر فوق زر "تدشين مشروع جديد +" لبدء إدارة مشاريعكم الموقرة.</p>
                    </div>
                  )}
                </div>

              </motion.div>
            )}

            {/* TAB 6: TASK AND PRIORITIES MANAGER */}
            {activeTab === "tasks" && (
              <motion.div
                key="tasks-tab"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-6"
              >
                
                {/* Form column on the left */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs lg:col-span-4 h-fit space-y-4">
                  <div className="border-b pb-2">
                    <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                      <CheckSquare className="w-4.5 h-4.5 text-teal-600" />
                      <span>إضافة وتدبير مهام الأستاذ علي</span>
                    </h3>
                    <p className="text-[10px] text-slate-400">نظام حصر وجدولة المهام لتفادي الإرهاق وتنسيق الوقت الحصيف</p>
                  </div>

                  <form onSubmit={handleAddNewTask} className="space-y-4 text-xs font-semibold">
                    
                    <div>
                      <label className="block text-slate-700 mb-1.5">عنوان المهمة</label>
                      <input
                        type="text"
                        required
                        placeholder="مثل: مكالمة السفير الحماطي أو جرد الربع الأول"
                        value={taskTitle}
                        onChange={(e) => setTaskTitle(e.target.value)}
                        className="w-full px-3.5 py-2 border rounded-lg text-slate-700 focus:outline-teal-500 font-medium"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 mb-1.5">شرح أو تفصيل موجز</label>
                      <textarea
                        rows={3}
                        placeholder="تفصيل المطلوب إنجازه بالمكتمل..."
                        value={taskDesc}
                        onChange={(e) => setTaskDesc(e.target.value)}
                        className="w-full px-3.5 py-2 border rounded-lg text-slate-700 focus:outline-teal-500 font-medium"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-700 mb-1.5">مستوى الأولوية</label>
                        <select
                          value={taskPriority}
                          onChange={(e) => setTaskPriority(e.target.value as any)}
                          className="w-full px-3 py-2 border rounded-lg text-slate-700 bg-white focus:outline-teal-500 font-medium"
                        >
                          <option value="high">🔴 عاجل وقصوى</option>
                          <option value="medium">🟡 متوسط المدى</option>
                          <option value="low">🟢 عادي / روتيني</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-700 mb-1.5">تبويب التصنيف</label>
                        <select
                          value={taskCategory}
                          onChange={(e) => setTaskCategory(e.target.value as any)}
                          className="w-full px-3 py-2 border rounded-lg text-slate-700 bg-white focus:outline-teal-500 font-medium"
                        >
                          <option value="administrative">إداري مكتبي</option>
                          <option value="projects">مشاريع كبرى</option>
                          <option value="official">علاقات حكومية</option>
                          <option value="personal">مسائل شخصية</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-700 mb-1.5">تاريخ الاستحقاق أو الموعد النهائي</label>
                      <input
                        type="date"
                        value={taskDueDate}
                        onChange={(e) => setTaskDueDate(e.target.value)}
                        className="w-full px-3 py-2 border rounded-lg text-slate-700 focus:outline-teal-500 font-mono font-medium"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-teal-600 hover:bg-teal-500 text-white font-bold py-2.5 rounded-lg transition duration-150 flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      <span>إضافة وجدولة بالجدول</span>
                    </button>

                  </form>
                </div>

                {/* Main list view of all tasks on the right */}
                <div className="lg:col-span-8 space-y-4">
                  <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
                    
                    <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                      <h4 className="font-bold text-slate-800 text-xs">سجل المتابعة اليومي الشامل للأولويات</h4>
                      <span className="text-[10px] text-slate-400 font-medium">مجموع المهام: {tasks.length} مهام</span>
                    </div>

                    <div className="space-y-3">
                      {tasks.map((task) => (
                        <div
                          key={task.id}
                          className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all ${
                            task.status === "completed"
                              ? "bg-slate-50/70 border-slate-200 text-slate-450 opacity-80"
                              : "bg-white border-slate-200 hover:border-slate-350 shadow-xxs"
                          }`}
                        >
                          {/* Left area: check and info */}
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            <button
                              onClick={() => handleToggleTaskStatus(task)}
                              className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition ${
                                task.status === "completed"
                                  ? "bg-teal-50 border-teal-500 text-teal-600"
                                  : "border-slate-300 hover:border-teal-500"
                              }`}
                            >
                              {task.status === "completed" && <Check className="w-3.5 h-3.5" />}
                            </button>

                            <div className="space-y-1 flex-1 min-w-0">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded inline-block ml-2 ${
                                task.category === "administrative"
                                  ? "bg-blue-100 text-blue-800"
                                  : task.category === "official"
                                    ? "bg-indigo-100 text-indigo-800"
                                    : task.category === "projects"
                                      ? "bg-purple-100 text-purple-800"
                                      : "bg-teal-100 text-teal-800"
                              }`}>
                                {task.category === "administrative" ? "مكتبي" : task.category === "official" ? "خطاب/رسمي" : task.category === "projects" ? "مشروع" : "خاص"}
                              </span>

                              <p className={`font-bold text-xs ${task.status === "completed" ? "line-through text-slate-400" : "text-slate-800"}`}>
                                {task.title}
                              </p>
                              
                              <p className="text-[11px] text-slate-500 leading-relaxed font-sans line-clamp-2">{task.description}</p>
                              
                              {task.dueDate && (
                                <p className="text-[10px] text-slate-400 font-mono pt-1">
                                  📅 مستحق بحلول: {task.dueDate}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Right area: badge priorities and deletes */}
                          <div className="flex items-center gap-3 shrink-0 self-end md:self-center pr-8 md:pr-0">
                            <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                              task.priority === "high"
                                ? "bg-red-100 text-red-850"
                                : task.priority === "medium"
                                  ? "bg-amber-100 text-amber-850"
                                  : "bg-teal-100 text-teal-850"
                            }`}>
                              {task.priority === "high" ? "أولوية قصوى" : task.priority === "medium" ? "متوسط الأهمية" : "أولوية اختيارية"}
                            </span>

                            <button
                              onClick={() => deleteDbItem("tasks", task.id)}
                              className="text-slate-400 hover:text-red-500 p-1.5 rounded-lg transition"
                              title="حذف المهمة نهائياً"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                        </div>
                      ))}
                      {tasks.length === 0 && (
                        <div className="text-center p-12 border border-dashed rounded-xl bg-slate-50 text-slate-400 text-xs">
                          لا يوجد أي مهام مسجلة بجدول الأستاذ علي في الوقت الراهن.
                        </div>
                      )}
                    </div>

                  </div>
                </div>

              </motion.div>
            )}

            {/* TAB 7: DEVELOPMENTS IDEAS FACTORY */}
            {activeTab === "ideas" && (
              <motion.div
                key="ideas-tab"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-6"
              >
                {/* Form column */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs lg:col-span-5 h-fit space-y-4">
                  <div className="border-b pb-2">
                    <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                      <Lightbulb className="w-4.5 h-4.5 text-indigo-600" />
                      <span>بنك الأفكار الإبداعية والتطويرية</span>
                    </h3>
                    <p className="text-[10px] text-slate-400">دون مبادرتك وأفكارك الثمينة لتأطير مسوداتها اللاحقة</p>
                  </div>

                  <form onSubmit={handleAddIdea} className="space-y-4">
                    
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">مسمى الفكرة الإبداعية</label>
                      <input
                        type="text"
                        required
                        placeholder="مثل: ترشيد الطاقة بالمبنى أو توقيع اتفاقية تدريب جديدة"
                        value={ideaTitle}
                        onChange={(e) => setIdeaTitle(e.target.value)}
                        className="w-full px-3.5 py-2 border rounded-lg text-xs text-slate-700 focus:outline-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">شرح ووصف الفكرة</label>
                      <textarea
                        rows={3}
                        required
                        placeholder="اشرح ملامح الفكرة ونطاق العمل المبدئي..."
                        value={ideaDesc}
                        onChange={(e) => setIdeaDesc(e.target.value)}
                        className="w-full px-3.5 py-2 border rounded-lg text-xs text-slate-700 focus:outline-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">العوائد والمنافع المكتسبة للاستدامة</label>
                      <textarea
                        rows={2}
                        placeholder="مثل: تقليص النفقات بنسبة 15% وتأهيل 30 موظفاً"
                        value={ideaBenefits}
                        onChange={(e) => setIdeaBenefits(e.target.value)}
                        className="w-full px-3.5 py-2 border rounded-lg text-xs text-slate-700 focus:outline-indigo-500"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 rounded-lg text-xs transition duration-150 flex items-center justify-center gap-2"
                    >
                      <Lightbulb className="w-4 h-4" />
                      <span>حفظ وتبويب الفكرة التطويرية</span>
                    </button>

                  </form>
                </div>

                {/* Ideas list display */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
                    <div className="pb-2 border-b">
                      <h4 className="font-bold text-slate-800 text-xs">مستودع المبادرات التطويرية المودعة</h4>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                      {ideas.map((idItem) => (
                        <div key={idItem.id} className="p-4 rounded-xl border border-slate-150 hover:border-slate-250 bg-slate-50/50 space-y-3">
                          <div className="flex justify-between items-center pb-2 border-b border-dashed border-slate-200">
                            <span className="font-bold text-xs text-slate-800">{idItem.title}</span>
                            <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-bold">مبادرة في طور الدرس</span>
                          </div>
                          
                          <p className="text-[11px] text-slate-600 leading-relaxed font-sans">{idItem.description}</p>
                          
                          {idItem.potentialBenefits && (
                            <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-800 border-emerald-100 border text-[11px] font-sans">
                              <strong>💡 العوائد المرتقبة:</strong> {idItem.potentialBenefits}
                            </div>
                          )}

                          <div className="flex justify-between items-center text-[10px] text-slate-400 pt-2 font-mono">
                            <span>{formatArabicDate(idItem.createdAt)}</span>
                            <button
                              onClick={() => deleteDbItem("ideas", idItem.id)}
                              className="text-red-500 hover:text-red-700 font-semibold"
                            >
                              حذف الفكرة
                            </button>
                          </div>
                        </div>
                      ))}
                      {ideas.length === 0 && (
                        <div className="text-center p-12 border border-dashed rounded-xl bg-slate-50 text-slate-400 text-xs">
                          لا يوجد أي أفكار مبوبة حالياً. دون بذور أفكارك الإبداعية من النموذج الجانبي!
                        </div>
                      )}
                    </div>

                  </div>
                </div>

              </motion.div>
            )}

          </AnimatePresence>
        </main>

      </div>

      {/* Footer copyright */}
      <footer className="bg-white border-t border-slate-250 py-5 px-6 shrink-0 text-center text-xs text-slate-400 font-sans mt-8 shadow-inner">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-2">
          <p>© {new Date().getFullYear()} مساعد علي الذكي المحترف. مخصص حصرياً للأستاذ علي الحماطي.</p>
          <p className="text-[10px] text-slate-300 font-mono">الإنتاجية والحوكمة في واجهة عمل متناغمة</p>
        </div>
      </footer>

      {/* Smart Passcode Change Modal */}
      <AnimatePresence>
        {showPinChangeModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden p-6 space-y-4 text-right"
              style={{ direction: "rtl" }}
            >
              <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-teal-600" />
                  <span>تعديل الرمز السري للمساعد</span>
                </h3>
              </div>

              <div className="space-y-4">
                <p className="text-xs text-slate-500 leading-relaxed">
                  الرجاء كتابة رمز سري جديد مكون من <strong className="text-slate-800">4 أرقام</strong> فقط لتأمين الدخول القادم.
                </p>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-400 block pb-1">الرمز السري الجديد:</label>
                  <input
                    type="password"
                    maxLength={4}
                    value={newPinInput}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[^0-9]/g, "");
                      if (val.length <= 4) setNewPinInput(val);
                    }}
                    placeholder="••••"
                    className="w-full text-center tracking-[1em] font-mono font-black text-lg p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                  />
                </div>

                {pinSuccessMsg && (
                  <p className="text-xs text-emerald-600 font-semibold bg-emerald-50 p-2 rounded-md">
                    {pinSuccessMsg}
                  </p>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (newPinInput.length !== 4) {
                      alert("الرمز السري يجب أن يتكون من 4 أرقام بالضبط.");
                      return;
                    }
                    localStorage.setItem("ali_assistant_passcode", newPinInput);
                    setSavedPasscode(newPinInput);
                    setPinSuccessMsg("تم تحديث الرمز السري بنجاح الأستاذ علي!");
                    setNewPinInput("");
                    setTimeout(() => {
                      setPinSuccessMsg("");
                      setShowPinChangeModal(false);
                    }, 1500);
                  }}
                  className="flex-1 bg-teal-600 hover:bg-teal-500 text-white py-2 rounded-lg text-xs font-bold transition cursor-pointer"
                >
                  حفظ الرمز
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowPinChangeModal(false);
                    setNewPinInput("");
                  }}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer"
                >
                  إلغاء الأمر
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
