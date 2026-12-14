const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

export interface User {
  id: number;
  email: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface ExperienceItem {
  company: string;
  role: string;
  dates: string;
  description: string;
  technologies: string[];
}

export interface EducationItem {
  institution: string;
  degree: string;
  field: string;
  dates: string;
}

export interface ProjectItem {
  name: string;
  description: string;
  technologies: string[];
}

export interface ResumeProfile {
  name: string;
  email: string;
  phone: string;
  location: string;
  summary: string;
  skills: string[];
  experience: ExperienceItem[];
  education: EducationItem[];
  projects: ProjectItem[];
  certifications: string[];
}

export interface ResumeResponse {
  id: number;
  user_id: number;
  filename: string;
  parsed_profile: ResumeProfile;
  raw_text: string;
  page_count: number;
  created_at: string;
  updated_at: string;
}

export interface JobRequirements {
  required_skills: string[];
  preferred_skills: string[];
  responsibilities: string[];
  experience_requirements: string;
  education_requirements: string;
  keywords: string[];
  domain_knowledge: string[];
  tools_technologies: string[];
}

export interface JobCreate {
  title: string;
  company: string;
  description: string;
  location?: string;
  job_url?: string;
}

export interface JobResponse {
  id: number;
  user_id: number;
  title: string;
  company: string;
  description: string;
  location: string;
  job_url?: string;
  parsed_requirements: JobRequirements;
  created_at: string;
  updated_at: string;
}

export interface RecommendationItem {
  title: string;
  explanation: string;
  why_it_matters: string;
  suggested_improvement: string;
  priority: "High" | "Medium" | "Low";
}

export interface AnalysisResultDetail {
  matched_skills: string[];
  missing_skills: string[];
  partial_skills: string[];
  experience_match: {
    score?: number;
    reasoning?: string;
    roles_count?: number;
    requirement_target?: string;
  };
  education_match: {
    score?: number;
    reasoning?: string;
    requirement_target?: string;
  };
  ats_analysis: {
    keyword_coverage?: number;
    title_alignment?: string;
    section_structure?: string;
    contact_info_present?: boolean;
    score?: number;
  };
  project_match: {
    score?: number;
    reasoning?: string;
    projects_count?: number;
  };
  recommendations: RecommendationItem[];
  score_label: string;
  disclaimer: string;
}

export interface AnalysisCreate {
  resume_id: number;
  job_id: number;
}

export interface AnalysisResponse {
  id: number;
  resume_id: number;
  job_id: number;
  overall_score: number;
  skill_score: number;
  experience_score: number;
  education_score: number;
  ats_score: number;
  project_score: number;
  result_json: AnalysisResultDetail;
  created_at: string;
}

export interface ChatMessageItem {
  role: "user" | "assistant" | "system";
  content: string;
}

export type AssistantMode = "auto" | "career" | "general";

export interface AssistantChatRequest {
  query: string;
  resume_id?: number;
  job_id?: number;
  messages?: ChatMessageItem[];
  mode?: AssistantMode;
}

export interface AssistantCitation {
  id: string;
  content: string;
  score: number;
  citation: string;
}

export interface AssistantChatResponse {
  answer: string;
  citations: AssistantCitation[];
  suggested_followups: string[];
}

export type ApplicationStatus = "Saved" | "Applied" | "Interview" | "Offer" | "Rejected";

export interface ApplicationCreate {
  company: string;
  title: string;
  status?: ApplicationStatus;
  job_id?: number;
  resume_id?: number;
  applied_date?: string;
  salary_range?: string;
  job_url?: string;
  notes?: string;
}

export interface ApplicationUpdate {
  company?: string;
  title?: string;
  status?: ApplicationStatus;
  job_id?: number;
  resume_id?: number;
  applied_date?: string;
  salary_range?: string;
  job_url?: string;
  notes?: string;
}

export interface ApplicationResponse {
  id: number;
  user_id: number;
  job_id?: number;
  resume_id?: number;
  company: string;
  title: string;
  status: ApplicationStatus;
  applied_date?: string;
  salary_range?: string;
  job_url?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("careermatch_token");
}

export function setStoredToken(token: string) {
  if (typeof window !== "undefined") {
    localStorage.setItem("careermatch_token", token);
  }
}

export function removeStoredToken() {
  if (typeof window !== "undefined") {
    localStorage.removeItem("careermatch_token");
  }
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const url = endpoint.startsWith("http")
    ? endpoint
    : `${API_BASE_URL}${endpoint.startsWith("/") ? "" : "/"}${endpoint}`;

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    if (
      response.status === 401 &&
      !endpoint.startsWith("/auth/login") &&
      !endpoint.startsWith("/auth/register")
    ) {
      removeStoredToken();
      if (
        typeof window !== "undefined" &&
        window.location.pathname !== "/login" &&
        window.location.pathname !== "/signup"
      ) {
        window.location.href = "/login";
      }
    }

    let errorMessage = `Request failed with status ${response.status}`;
    try {
      const errorData = await response.json();
      if (errorData.detail) {
        errorMessage = typeof errorData.detail === "string" 
          ? errorData.detail 
          : JSON.stringify(errorData.detail);
      }
    } catch {
      // Failed to parse JSON error
    }
    throw new Error(errorMessage);
  }

  return response.json();
}

// Auth API endpoints
export const authApi = {
  register: (data: { email: string; name: string; password: string }) =>
    apiRequest<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  login: (data: { email: string; password: string }) =>
    apiRequest<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  logout: () =>
    apiRequest<{ message: string }>("/auth/logout", {
      method: "POST",
    }),

  getMe: () => apiRequest<User>("/auth/me"),
};

// Resumes API endpoints
export const resumesApi = {
  upload: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return apiRequest<ResumeResponse>("/resumes/upload", {
      method: "POST",
      body: formData,
    });
  },

  list: () => apiRequest<ResumeResponse[]>("/resumes"),

  get: (id: number) => apiRequest<ResumeResponse>(`/resumes/${id}`),

  search: (id: number, query: string) => 
    apiRequest<Array<{ id: string; content: string; metadata: Record<string, unknown>; score: number; citation: string }>>(
      `/resumes/${id}/search?query=${encodeURIComponent(query)}`, 
      { method: "POST" }
    ),

  delete: (id: number) => apiRequest<{ message: string }>(`/resumes/${id}`, {
    method: "DELETE",
  }),
};

// Jobs API endpoints
export const jobsApi = {
  create: (data: JobCreate) =>
    apiRequest<JobResponse>("/jobs", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  list: () => apiRequest<JobResponse[]>("/jobs"),

  get: (id: number) => apiRequest<JobResponse>(`/jobs/${id}`),

  delete: (id: number) => apiRequest<{ message: string }>(`/jobs/${id}`, {
    method: "DELETE",
  }),
};

// Analysis API endpoints
export const analysisApi = {
  create: (data: AnalysisCreate) =>
    apiRequest<AnalysisResponse>("/analysis", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  list: () => apiRequest<AnalysisResponse[]>("/analysis"),

  get: (id: number) => apiRequest<AnalysisResponse>(`/analysis/${id}`),

  delete: (id: number) =>
    apiRequest<{ message: string }>(`/analysis/${id}`, {
      method: "DELETE",
    }),
};

// Assistant API endpoints
export const assistantApi = {
  chat: (data: AssistantChatRequest) =>
    apiRequest<AssistantChatResponse>("/assistant/chat", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  chatStream: async (
    data: AssistantChatRequest,
    handlers: {
      onCitations?: (citations: AssistantCitation[]) => void;
      onChunk?: (text: string) => void;
      onFollowups?: (followups: string[]) => void;
      onDone?: () => void;
    }
  ): Promise<void> => {
    const token = getStoredToken();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/assistant/chat/stream`, {
      method: "POST",
      headers,
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      if (response.status === 401) {
        removeStoredToken();
        if (
          typeof window !== "undefined" &&
          window.location.pathname !== "/login" &&
          window.location.pathname !== "/signup"
        ) {
          window.location.href = "/login";
        }
      }
      let errorMessage = `Request failed with status ${response.status}`;
      try {
        const errorData = await response.json();
        if (errorData.detail) {
          errorMessage = typeof errorData.detail === "string"
            ? errorData.detail
            : JSON.stringify(errorData.detail);
        }
      } catch {
        // Ignore JSON parse errors
      }
      throw new Error(errorMessage);
    }

    if (!response.body) {
      throw new Error("Streaming response body is unavailable.");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split("\n\n");
      buffer = blocks.pop() || "";

      for (const block of blocks) {
        if (!block.trim()) continue;
        let eventName = "message";
        let dataLine = "";

        for (const line of block.split("\n")) {
          if (line.startsWith("event:")) {
            eventName = line.slice(6).trim();
          } else if (line.startsWith("data:")) {
            dataLine = line.slice(5).trim();
          }
        }

        if (!dataLine) continue;

        if (eventName === "citations") {
          handlers.onCitations?.(JSON.parse(dataLine));
        } else if (eventName === "message") {
          const parsed = JSON.parse(dataLine);
          if (parsed.text) {
            handlers.onChunk?.(parsed.text);
          }
        } else if (eventName === "followups") {
          handlers.onFollowups?.(JSON.parse(dataLine));
        } else if (eventName === "done") {
          handlers.onDone?.();
        }
      }
    }
  },

  getHistory: () => apiRequest<Array<{
    id: string;
    role: "user" | "assistant";
    content: string;
    citations?: AssistantCitation[];
    suggestedFollowups?: string[];
    timestamp: string;
  }>>("/assistant/history"),

  clearHistory: () => apiRequest<{ status: string }>("/assistant/history", {
    method: "DELETE"
  }),
};

// Applications API endpoints
export const applicationsApi = {
  create: (data: ApplicationCreate) =>
    apiRequest<ApplicationResponse>("/applications", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  list: (statusFilter?: string) =>
    apiRequest<ApplicationResponse[]>(
      `/applications${statusFilter ? `?status_filter=${encodeURIComponent(statusFilter)}` : ""}`
    ),

  get: (id: number) => apiRequest<ApplicationResponse>(`/applications/${id}`),

  update: (id: number, data: ApplicationUpdate) =>
    apiRequest<ApplicationResponse>(`/applications/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  delete: (id: number) =>
    apiRequest<{ message: string }>(`/applications/${id}`, {
      method: "DELETE",
    }),
};


