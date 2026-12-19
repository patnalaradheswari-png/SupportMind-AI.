export type PortalRoute = "help" | "login" | "customer" | "request" | "agent";

export type CaseStatus =
  | "open"
  | "pending_human"
  | "awaiting_customer"
  | "resolved";

export type ChatRole = "customer" | "assistant" | "agent";

export type PortalMessage = {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: string;
};

export type SupportCase = {
  id: string;
  title: string;
  status: CaseStatus;
  createdAt: string;
  updatedAt: string;
  messages: PortalMessage[];
  summary: string;
  aiAttempts: string[];
  aiFeedback?: "resolved" | "unresolved";
  feedbackPending?: boolean;
  resolution?: string;
  resolutionVerified?: boolean;
  knowledgeApproved?: boolean;
};

export type CustomerMemory = {
  summary: string;
  preferences: string[];
  updatedAt: string;
};

export const SUPPORT_LANGUAGES = [
  { code: "en", label: "English" },
  { code: "te", label: "తెలుగు" },
  { code: "hi", label: "हिन्दी" },
  { code: "kn", label: "ಕನ್ನಡ" },
  { code: "ta", label: "தமிழ்" },
] as const;

export type SupportLanguage = (typeof SUPPORT_LANGUAGES)[number]["code"];

export function isSupportLanguage(value: string): value is SupportLanguage {
  return SUPPORT_LANGUAGES.some((language) => language.code === value);
}

export type CustomerRecord = {
  phone: string;
  name: string;
  memory: CustomerMemory;
  cases: SupportCase[];
};

export type ApprovedKnowledge = {
  id: string;
  title: string;
  solution: string;
  verifiedBy: string;
  verifiedAt: string;
};

export type PortalStore = {
  customers: Record<string, CustomerRecord>;
  approvedKnowledge: ApprovedKnowledge[];
};

export type LanguageOption = {
  code: SupportLanguage;
  label: string;
};
