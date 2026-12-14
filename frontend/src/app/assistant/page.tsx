"use client";

import { useEffect, useState, useRef } from "react";
import { 
  Bot, 
  Send, 
  Sparkles, 
  FileText, 
  Briefcase, 
  Loader2, 
  User as UserIcon, 
  Trash2, 
  BookOpen, 
  ChevronDown, 
  ChevronUp,
  MessageSquare
} from "lucide-react";
import { 
  assistantApi, 
  AssistantCitation,
  AssistantMode,
  resumesApi, 
  jobsApi, 
  analysisApi,
  ResumeResponse, 
  JobResponse,
  AnalysisResponse 
} from "@/lib/api";
import { toast } from "react-toastify";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: AssistantCitation[];
  suggestedFollowups?: string[];
  timestamp: string;
}

const SUGGESTED_PROMPTS = [
  "Why is my match score low?",
  "What skills am I missing?",
  "Which projects are most relevant?",
  "How can I improve my resume for this role?"
];

const GENERAL_PROMPTS = [
  "Explain REST vs GraphQL simply",
  "Help me practice a Python coding question",
  "Write a short follow-up email to a recruiter",
  "What can you help me with?"
];

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={idx} className="font-semibold text-slate-900 dark:text-white">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return <code key={idx} className="px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700/70 font-mono text-[0.85em]">{part.slice(1, -1)}</code>;
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return <em key={idx} className="italic">{part.slice(1, -1)}</em>;
    }
    return <span key={idx}>{part}</span>;
  });
}

function FormattedMessage({ content }: { content: string }) {
  const segments = content.split(/(```[\s\S]*?```)/g);
  return (
    <div className="space-y-2 leading-relaxed">
      {segments.map((segment, segIdx) => {
        if (segment.startsWith("```") && segment.endsWith("```")) {
          const lines = segment.slice(3, -3).split("\n");
          const codeBody = lines.length > 1 && /^[a-zA-Z0-9_-]+$/.test(lines[0].trim())
            ? lines.slice(1).join("\n")
            : lines.join("\n");
          return (
            <pre key={segIdx} className="p-3 rounded-xl bg-slate-900 text-slate-100 text-xs font-mono overflow-x-auto">
              <code>{codeBody.trim()}</code>
            </pre>
          );
        }

        const lines = segment.split("\n");
        return (
          <div key={segIdx} className="space-y-1.5">
            {lines.map((line, lineIdx) => {
              const trimmed = line.trim();
              if (!trimmed) return <div key={lineIdx} className="h-1" />;
              if (trimmed.startsWith("#### ")) {
                return <h4 key={lineIdx} className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white pt-1">{renderInlineMarkdown(trimmed.slice(5))}</h4>;
              }
              if (trimmed.startsWith("### ")) {
                return <h3 key={lineIdx} className="font-bold text-sm sm:text-base text-slate-900 dark:text-white pt-1">{renderInlineMarkdown(trimmed.slice(4))}</h3>;
              }
              if (trimmed.startsWith("## ")) {
                return <h2 key={lineIdx} className="font-bold text-base text-slate-900 dark:text-white pt-1">{renderInlineMarkdown(trimmed.slice(3))}</h2>;
              }
              if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
                return (
                  <div key={lineIdx} className="flex gap-2 pl-1">
                    <span className="text-purple-500 font-bold">•</span>
                    <div className="flex-1">{renderInlineMarkdown(trimmed.slice(2))}</div>
                  </div>
                );
              }
              const numbered = trimmed.match(/^(\d+\.)\s+(.*)$/);
              if (numbered) {
                return (
                  <div key={lineIdx} className="flex gap-2 pl-1">
                    <span className="text-purple-600 dark:text-purple-400 font-semibold">{numbered[1]}</span>
                    <div className="flex-1">{renderInlineMarkdown(numbered[2])}</div>
                  </div>
                );
              }
              if (trimmed.startsWith("> ")) {
                return (
                  <blockquote key={lineIdx} className="border-l-2 border-purple-400 pl-3 italic text-slate-600 dark:text-slate-300">
                    {renderInlineMarkdown(trimmed.slice(2))}
                  </blockquote>
                );
              }
              return <p key={lineIdx}>{renderInlineMarkdown(line)}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
}

let idCounter = 0;
function getNextId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${idCounter}`;
}

export default function AssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: `Hi! I'm your CareerMatch AI Assistant. Ask me anything like a normal AI chatbot, or select a resume and target job above for evidence-grounded career coaching.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  const [inputQuery, setInputQuery] = useState("");
  const [chatMode, setChatMode] = useState<AssistantMode>("auto");
  const [resumes, setResumes] = useState<ResumeResponse[]>([]);
  const [jobs, setJobs] = useState<JobResponse[]>([]);
  const [analyses, setAnalyses] = useState<AnalysisResponse[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<string>("");
  const [selectedJobId, setSelectedJobId] = useState<string>("");

  const [isLoading, setIsLoading] = useState(false);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  const [expandedCitationId, setExpandedCitationId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading, streamingMessageId]);

  useEffect(() => {
    let isMounted = true;

    async function loadContextData() {
      try {
        const [resData, jobData, analData, historyData] = await Promise.all([
          resumesApi.list().catch(() => []),
          jobsApi.list().catch(() => []),
          analysisApi.list().catch(() => []),
          assistantApi.getHistory().catch(() => [])
        ]);

        if (!isMounted) return;

        setResumes(resData);
        setJobs(jobData);
        setAnalyses(analData);

        if (resData.length > 0) setSelectedResumeId(resData[0].id.toString());
        if (jobData.length > 0) setSelectedJobId(jobData[0].id.toString());

        if (historyData && historyData.length > 0) {
          setMessages(historyData);
        }
      } catch {
        // Fallback
      }
    }

    loadContextData();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSendMessage = async (queryText?: string) => {
    const textToSend = queryText || inputQuery;
    if (!textToSend.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: getNextId("user"),
      role: "user",
      content: textToSend.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMessage]);
    if (!queryText) setInputQuery("");
    setIsLoading(true);

    const botMsgId = getNextId("assistant");
    const botMessage: ChatMessage = {
      id: botMsgId,
      role: "assistant",
      content: "",
      citations: [],
      suggestedFollowups: [],
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    try {
      setMessages((prev) => [...prev, botMessage]);
      setStreamingMessageId(botMsgId);

      await assistantApi.chatStream(
        {
          query: textToSend.trim(),
          resume_id: selectedResumeId ? parseInt(selectedResumeId, 10) : undefined,
          job_id: selectedJobId ? parseInt(selectedJobId, 10) : undefined,
          messages: messages
            .filter((m) => m.id !== "welcome" && !m.id.startsWith("error"))
            .map((m) => ({ role: m.role, content: m.content })),
          mode: chatMode
        },
        {
          onCitations: (citations) => {
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === botMsgId ? { ...msg, citations } : msg
              )
            );
          },
          onChunk: (chunk) => {
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === botMsgId ? { ...msg, content: msg.content + chunk } : msg
              )
            );
          },
          onFollowups: (suggestedFollowups) => {
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === botMsgId ? { ...msg, suggestedFollowups } : msg
              )
            );
          },
          onDone: () => {
            setStreamingMessageId(null);
          }
        }
      );

    } catch (err: unknown) {
      setStreamingMessageId(null);
      const errorMsg = err instanceof Error ? err.message : "Failed to generate AI response.";
      toast.error(errorMsg);
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === botMsgId && !msg.content
            ? { ...msg, content: `Something went wrong: ${errorMsg}` }
            : msg
        )
      );
    } finally {
      setIsLoading(false);
      setStreamingMessageId(null);
    }
  };

  const handleClearHistory = async () => {
    try {
      await assistantApi.clearHistory();
    } catch {
      // Fallback
    }
    setMessages([
      {
        id: getNextId("welcome"),
        role: "assistant",
        content: "Chat history cleared. How can I help with your career?",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  // Derive active context
  const currentResume = resumes.find((r) => r.id.toString() === selectedResumeId);
  const currentJob = jobs.find((j) => j.id.toString() === selectedJobId);
  const matchingAnalysis = analyses.find(
    (a) => a.resume_id.toString() === selectedResumeId && a.job_id.toString() === selectedJobId
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto flex flex-col h-[calc(100vh-7rem)]">
      {/* Header & Active Context Selector Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4 shrink-0">
        <div>
          <div className="flex items-center gap-2">
            <Bot className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              AI Career Assistant
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Grounded in your resume vector chunks and target job requirements.
          </p>
        </div>

        {/* Grounding Context & Mode Selector Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200 dark:border-slate-700/60 text-xs">
            {(
              [
                { id: "auto", label: "Auto" },
                { id: "career", label: "Career Coach" },
                { id: "general", label: "General Chat" }
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setChatMode(opt.id)}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-colors flex items-center gap-1 ${
                  chatMode === opt.id
                    ? "bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-300 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
              >
                {opt.id === "general" && <MessageSquare className="w-3 h-3" />}
                {opt.id === "career" && <Sparkles className="w-3 h-3" />}
                <span>{opt.label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 p-1.5 rounded-xl border border-slate-200 dark:border-slate-700/60 text-xs">
            <FileText className="w-3.5 h-3.5 text-purple-600 ml-1 shrink-0" />
            <select
              value={selectedResumeId}
              onChange={(e) => setSelectedResumeId(e.target.value)}
              className="bg-transparent text-slate-800 dark:text-slate-200 font-semibold focus:outline-none max-w-[160px] truncate"
            >
              <option value="">No Resume Selected</option>
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.filename}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 p-1.5 rounded-xl border border-slate-200 dark:border-slate-700/60 text-xs">
            <Briefcase className="w-3.5 h-3.5 text-indigo-600 ml-1 shrink-0" />
            <select
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              className="bg-transparent text-slate-800 dark:text-slate-200 font-semibold focus:outline-none max-w-[160px] truncate"
            >
              <option value="">No Job Selected</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title} at {j.company}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleClearHistory}
            title="Clear Chat History"
            className="p-2 rounded-xl text-slate-400 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Grid: Chat Feed Left + Context Panel Right */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0 overflow-hidden">
        {/* Chat Center Panel (8 cols on lg) */}
        <div className="lg:col-span-8 flex flex-col h-full min-h-0 space-y-4">
          {/* Chat Feed */}
          <div className="flex-1 overflow-y-auto pr-2 space-y-4 rounded-2xl bg-white dark:bg-slate-900 p-4 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-sm">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 max-w-3xl ${isUser ? "ml-auto flex-row-reverse" : ""}`}
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-sm text-xs font-bold ${
                      isUser
                        ? "bg-purple-600 text-white"
                        : "bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-300"
                    }`}
                  >
                    {isUser ? <UserIcon className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                  </div>

                  <div className="space-y-2 max-w-xl">
                    <div
                      className={`p-4 rounded-2xl text-xs sm:text-sm space-y-2 ${
                        isUser
                          ? "bg-purple-600 text-white font-medium rounded-tr-none"
                          : "bg-slate-50 dark:bg-slate-800/60 text-slate-800 dark:text-slate-100 border border-slate-100 dark:border-slate-800 rounded-tl-none"
                      }`}
                    >
                      <div className="leading-relaxed">
                        {isUser ? (
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                        ) : (
                          <FormattedMessage content={msg.content} />
                        )}
                        {streamingMessageId === msg.id && (
                          <span className="inline-block w-2 h-4 ml-1 bg-purple-600 dark:bg-purple-400 rounded-sm animate-pulse align-middle shadow-sm" />
                        )}
                      </div>
                      <div className={`text-[10px] text-right mt-1 ${isUser ? "text-purple-200" : "text-slate-400"}`}>
                        {msg.timestamp}
                      </div>
                    </div>

                    {/* Citations below response */}
                    {!isUser && msg.citations && msg.citations.length > 0 && (
                      <div className="p-3 rounded-xl border border-purple-100 dark:border-purple-900/30 bg-purple-50/30 dark:bg-purple-950/20 text-xs space-y-1.5">
                        <button
                          onClick={() => setExpandedCitationId(expandedCitationId === msg.id ? null : msg.id)}
                          className="flex items-center justify-between w-full font-semibold text-purple-700 dark:text-purple-300 text-[11px]"
                        >
                          <span className="flex items-center gap-1.5">
                            <BookOpen className="w-3.5 h-3.5 text-purple-600" />
                            <span>Citations ({msg.citations.length} RAG Chunks)</span>
                          </span>
                          {expandedCitationId === msg.id ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>

                        {expandedCitationId === msg.id && (
                          <div className="pt-2 border-t border-purple-200/50 dark:border-purple-900/40 space-y-1.5">
                            {msg.citations.map((cit, cIdx) => (
                              <div key={cIdx} className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-purple-100 dark:border-slate-800 text-[11px] space-y-0.5">
                                <span className="font-bold text-purple-600">{cit.citation}</span>
                                <p className="text-slate-600 dark:text-slate-300 italic">{cit.content}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    {/* Suggested Follow-ups on latest assistant message */}
                    {!isUser &&
                      msg.id === messages[messages.length - 1]?.id &&
                      msg.suggestedFollowups &&
                      msg.suggestedFollowups.length > 0 &&
                      streamingMessageId !== msg.id && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {msg.suggestedFollowups.map((followup, fIdx) => (
                            <button
                              key={fIdx}
                              onClick={() => handleSendMessage(followup)}
                              disabled={isLoading}
                              className="px-2.5 py-1 rounded-lg border border-purple-200/70 dark:border-purple-800/50 bg-purple-50/40 dark:bg-purple-950/20 hover:bg-purple-100/60 dark:hover:bg-purple-900/30 text-purple-700 dark:text-purple-300 text-[11px] font-medium transition-colors text-left"
                            >
                              {followup}
                            </button>
                          ))}
                        </div>
                      )}
                  </div>
                </div>
              );
            })}

            {isLoading && (
              <div className="flex gap-3 max-w-xl">
                <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-950/60 text-purple-600 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4 animate-spin" />
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 text-xs font-semibold text-slate-500 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
                  Thinking and retrieving grounded context...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompt Suggestion Chips */}
          <div className="flex overflow-x-auto gap-2 py-1 no-scrollbar shrink-0">
            {(chatMode === "general" ? GENERAL_PROMPTS : SUGGESTED_PROMPTS).map((prompt, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(prompt)}
                disabled={isLoading}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold whitespace-nowrap transition-colors shadow-sm disabled:opacity-50 shrink-0"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="relative shrink-0"
          >
            <input
              type="text"
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder={
                chatMode === "general"
                  ? "Ask any general question, coding help, writing, or casual chat..."
                  : chatMode === "career"
                    ? "Ask about your resume, job fit, skill gaps, cover letters, or interviews..."
                    : "Ask anything — normal chatbot questions or resume & career coaching..."
              }
              disabled={isLoading}
              className="w-full pl-4 pr-12 py-3.5 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 shadow-sm disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!inputQuery.trim() || isLoading}
              className="absolute right-2 top-2 p-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white transition-colors disabled:opacity-40 shadow-sm"
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </form>
        </div>

        {/* Right Context Panel (4 cols on lg) */}
        <div className="hidden lg:block lg:col-span-4 space-y-4 overflow-y-auto">
          <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4 text-xs">
            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-600" />
              Active Context Panel
            </h3>

            {/* Current Resume Card */}
            <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Current Resume</span>
              <p className="font-bold text-slate-900 dark:text-white truncate">
                {currentResume ? currentResume.filename : "None selected"}
              </p>
              {currentResume && (
                <p className="text-[11px] text-slate-500">
                  {currentResume.parsed_profile.skills.length} extracted skills
                </p>
              )}
            </div>

            {/* Current Job Card */}
            <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Current Target Job</span>
              <p className="font-bold text-slate-900 dark:text-white truncate">
                {currentJob ? `${currentJob.title} at ${currentJob.company}` : "None selected"}
              </p>
              {currentJob && (
                <p className="text-[11px] text-slate-500">
                  {currentJob.parsed_requirements.required_skills.length} required skills
                </p>
              )}
            </div>

            {/* Match Score */}
            <div className="p-3.5 rounded-xl border border-purple-100 dark:border-purple-900/30 bg-purple-50/40 dark:bg-purple-950/20 space-y-1">
              <span className="text-[10px] font-bold text-purple-600 uppercase tracking-wider">Match Score</span>
              <p className="text-xl font-extrabold text-purple-700 dark:text-purple-300">
                {matchingAnalysis ? `${matchingAnalysis.overall_score}%` : "—"}
              </p>
              <p className="text-[11px] text-slate-500">
                {matchingAnalysis ? matchingAnalysis.result_json.score_label || "Strong Match" : "Run analysis to view score"}
              </p>
            </div>

            {/* Missing Skills */}
            {matchingAnalysis && matchingAnalysis.result_json.missing_skills.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Missing Skills to Target</span>
                <div className="flex flex-wrap gap-1">
                  {matchingAnalysis.result_json.missing_skills.map((skill, idx) => (
                    <span key={idx} className="px-2 py-0.5 rounded bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-300 font-semibold text-[10px]">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
