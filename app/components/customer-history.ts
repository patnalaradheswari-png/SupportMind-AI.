import {
  isSupportLanguage,
  SUPPORT_LANGUAGES,
  type SupportLanguage,
} from "./portal-types";
import { getDemoAgentContext } from "./support-replies";

export const CUSTOMER_HISTORY_KEY = "supportmind-customer-history-demo:v1";

export type HistoryMessage = {
  id: string;
  sender: "customer" | "support";
  text: string;
  createdAt: string;
  provider?: "demo" | "groq";
};

export type CustomerConversation = {
  id: string;
  startedAt: string;
  updatedAt: string;
  messages: HistoryMessage[];
  language?: SupportLanguage;
  aiAttempts: string[];
  status: "active" | "human_requested" | "resolved";
  pendingFeedback: boolean;
  humanRecommended?: boolean;
};

export type CustomerHistory = {
  phone: string;
  firstSeenAt: string;
  lastSeenAt: string;
  visits: number;
  lastConversationId?: string;
  conversations: CustomerConversation[];
};

type CustomerHistoryStore = Record<string, CustomerHistory>;

function isHistoryMessage(value: unknown): value is HistoryMessage {
  if (!value || typeof value !== "object") return false;
  const message = value as Partial<HistoryMessage>;
  return (
    typeof message.id === "string" &&
    (message.sender === "customer" || message.sender === "support") &&
    typeof message.text === "string" &&
    typeof message.createdAt === "string" &&
    (message.provider === undefined ||
      message.provider === "demo" ||
      message.provider === "groq")
  );
}

function isConversation(value: unknown): value is CustomerConversation {
  if (!value || typeof value !== "object") return false;
  const conversation = value as Partial<CustomerConversation>;
  return (
    typeof conversation.id === "string" &&
    typeof conversation.startedAt === "string" &&
    typeof conversation.updatedAt === "string" &&
    Array.isArray(conversation.messages) &&
    conversation.messages.every(isHistoryMessage) &&
    (conversation.language === undefined ||
      isSupportLanguage(conversation.language)) &&
    Array.isArray(conversation.aiAttempts) &&
    conversation.aiAttempts.every((attempt) => typeof attempt === "string") &&
    (conversation.status === "active" ||
      conversation.status === "human_requested" ||
      conversation.status === "resolved") &&
    typeof conversation.pendingFeedback === "boolean" &&
    (conversation.humanRecommended === undefined ||
      typeof conversation.humanRecommended === "boolean")
  );
}

function isCustomerHistory(value: unknown): value is CustomerHistory {
  if (!value || typeof value !== "object") return false;
  const history = value as Partial<CustomerHistory>;
  return (
    typeof history.phone === "string" &&
    typeof history.firstSeenAt === "string" &&
    typeof history.lastSeenAt === "string" &&
    typeof history.visits === "number" &&
    (history.lastConversationId === undefined ||
      typeof history.lastConversationId === "string") &&
    Array.isArray(history.conversations) &&
    history.conversations.every(isConversation)
  );
}

function readStore(): CustomerHistoryStore {
  const raw = window.localStorage.getItem(CUSTOMER_HISTORY_KEY);
  if (!raw) return {};

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Saved customer history is unreadable. It was left unchanged.");
  }

  if (
    !parsed ||
    typeof parsed !== "object" ||
    Array.isArray(parsed) ||
    !Object.values(parsed).every(isCustomerHistory)
  ) {
    throw new Error("Saved customer history is invalid. It was left unchanged.");
  }

  return parsed as CustomerHistoryStore;
}

export function normalizeCustomerPhone(phone: string) {
  return phone.replace(/\D/g, "");
}

export function loadCustomerHistory(phone: string) {
  const key = normalizeCustomerPhone(phone);
  if (!key) throw new Error("A valid mobile number is required to look up customer history.");
  return readStore()[key] ?? null;
}

export function saveCustomerHistory(history: CustomerHistory) {
  const key = normalizeCustomerPhone(history.phone);
  if (!key) throw new Error("A valid mobile number is required to save customer history.");

  const existing = readStore();
  existing[key] = { ...history, phone: key };
  window.localStorage.setItem(CUSTOMER_HISTORY_KEY, JSON.stringify(existing));
}

export function createCustomerHistory(phone: string): CustomerHistory {
  const now = new Date().toISOString();
  return {
    phone: normalizeCustomerPhone(phone),
    firstSeenAt: now,
    lastSeenAt: now,
    visits: 1,
    conversations: [],
  };
}

export function createHistoryMessage(
  sender: HistoryMessage["sender"],
  text: string,
  provider?: HistoryMessage["provider"],
): HistoryMessage {
  return {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    sender,
    text,
    createdAt: new Date().toISOString(),
    ...(provider ? { provider } : {}),
  };
}

export function createCustomerConversation(
  messages: HistoryMessage[] = [],
): CustomerConversation {
  const now = new Date().toISOString();
  return {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    startedAt: now,
    updatedAt: now,
    messages,
    aiAttempts: [],
    status: "active",
    pendingFeedback: false,
    humanRecommended: false,
  };
}

export function summarizeConversation(conversation: CustomerConversation) {
  const latestQuestion = [...conversation.messages]
    .reverse()
    .find((message) => message.sender === "customer");
  return latestQuestion?.text ?? "New support conversation";
}

export function createHandoffSummary(
  customer: CustomerHistory,
  conversation: CustomerConversation,
) {
  const language = conversation.language ?? "en";
  const previousConversations = customer.conversations.filter(
    (entry) => entry.id !== conversation.id,
  );
  const relevantMessages = conversation.messages.slice(-6);
  const transcript = relevantMessages.map((message) => {
    const speaker = message.sender === "customer" ? "Customer" : "AI support";
    return `${speaker}: ${message.text}`;
  });
  const previousIssues = previousConversations.map((entry, index) => {
    const status = entry.status === "human_requested"
      ? "human requested"
      : entry.status === "resolved"
        ? "resolved by customer"
        : "in progress";
    const lastSupportReply = [...entry.messages]
      .reverse()
      .find((message) => message.sender === "support");
    const previousAiNote = lastSupportReply
      ? ` Last AI reply: ${lastSupportReply.text}`
      : "";
    return `Previous issue ${index + 1} (${status}): ${summarizeConversation(entry)}.${previousAiNote}`;
  });

  return [
    `Customer mobile: ${customer.phone}`,
    `Conversation ID: ${conversation.id}`,
    `Selected customer language: ${SUPPORT_LANGUAGES.find((option) => option.code === language)?.label ?? "English"}`,
    `Agent context (demo translation): ${getDemoAgentContext(conversation.messages, language)}`,
    "Original conversation messages are preserved below. Live message translation is unavailable (demo only).",
    `Issue: ${summarizeConversation(conversation)}`,
    `Total conversations for this mobile number: ${customer.conversations.length}`,
    ...(previousIssues.length ? ["Previous customer issues:", ...previousIssues] : []),
    `AI responses already tried: ${conversation.aiAttempts.length}`,
    ...conversation.aiAttempts.map((attempt, index) => `AI attempt ${index + 1}: ${attempt}`),
    "Recent conversation:",
    ...transcript,
  ].join("\n");
}
