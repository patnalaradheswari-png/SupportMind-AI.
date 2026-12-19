"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  createCustomerConversation,
  createCustomerHistory,
  createHandoffSummary,
  createHistoryMessage,
  loadCustomerHistory,
  normalizeCustomerPhone,
  saveCustomerHistory,
  summarizeConversation,
  type CustomerConversation,
  type CustomerHistory,
  type HistoryMessage,
} from "./customer-history";
import {
  isSupportLanguage,
  SUPPORT_LANGUAGES,
  type SupportLanguage,
} from "./portal-types";
import { getDemoWelcome } from "./support-replies";

const DEMO_OTP = "123456";

const categories = [
  {
    number: "01",
    title: "Orders & delivery",
    description: "Track a package, change an order, or check delivery details.",
    icon: (
      <>
        <path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Z" />
        <path d="m3.3 7.7 8.7 4.4 8.7-4.4M12 21v-8.9M7.5 5.2l9 4.6" />
      </>
    ),
  },
  {
    number: "02",
    title: "Returns & refunds",
    description: "Start a return or find out when your refund will arrive.",
    icon: (
      <>
        <path d="M9 14 4 9l5-5" />
        <path d="M4 9h10a6 6 0 0 1 0 12h-2" />
        <path d="M16 4h.01" />
      </>
    ),
  },
  {
    number: "03",
    title: "Account & payments",
    description: "Update your details, payment method, or account settings.",
    icon: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3 10h18M7 15h3" />
      </>
    ),
  },
  {
    number: "04",
    title: "Product support",
    description: "Get setup tips, troubleshooting, and product advice.",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M9.6 9a2.5 2.5 0 1 1 4.2 1.8c-1.1 1-1.8 1.2-1.8 2.7M12 17h.01" />
      </>
    ),
  },
];

const articles = [
  ["How can I track my order?", "Most orders ship within 1–2 business days."],
  ["What is your return policy?", "You have 30 days to return an item."],
  ["When will my refund arrive?", "Refunds are usually processed in 5–7 days."],
];

type SupportReplyResult = {
  answer: string;
  provider: "demo" | "groq";
  memory: "local" | "off" | "hindsight" | "unavailable";
};

async function requestSupportReply(
  phone: string,
  question: string,
  language: SupportLanguage,
  messages: readonly HistoryMessage[],
): Promise<SupportReplyResult> {
  const response = await fetch("/api/support/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      phone,
      question,
      language,
      messages: messages.slice(-10).map((message) => ({
        sender: message.sender,
        text: message.text,
      })),
    }),
  });
  const result: unknown = await response.json();
  if (!result || typeof result !== "object") {
    throw new Error("The support service returned an invalid response.");
  }
  const payload = result as {
    answer?: unknown;
    provider?: unknown;
    memory?: unknown;
    error?: unknown;
  };
  if (!response.ok) {
    throw new Error(
      typeof payload.error === "string"
        ? payload.error
        : "The support service could not answer. Please try again.",
    );
  }
  if (typeof payload.answer !== "string") {
    throw new Error("The support service returned an invalid response.");
  }
  return {
    answer: payload.answer,
    provider: payload.provider === "groq" ? "groq" : "demo",
    memory:
      payload.memory === "unavailable" ||
      payload.memory === "hindsight" ||
      payload.memory === "off"
        ? payload.memory
        : "local",
  };
}

export default function HelpCenter() {
  const [supportOpen, setSupportOpen] = useState(false);
  const [supportStage, setSupportStage] = useState<"phone" | "otp" | "chat" | "handoff">("phone");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [storageError, setStorageError] = useState("");
  const [pendingQuestion, setPendingQuestion] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<HistoryMessage[]>([]);
  const [customerHistory, setCustomerHistory] = useState<CustomerHistory | null>(null);
  const [conversationId, setConversationId] = useState("");
  const [pendingFeedback, setPendingFeedback] = useState(false);
  const [humanRecommended, setHumanRecommended] = useState(false);
  const [aiTyping, setAiTyping] = useState(false);
  const [handoffSubmitted, setHandoffSubmitted] = useState(false);
  const [chatError, setChatError] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState<SupportLanguage>("en");
  const aiReplyTimer = useRef<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const customerHistoryRef = useRef<CustomerHistory | null>(null);
  const selectedLanguageRef = useRef<SupportLanguage>("en");

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => () => {
    if (aiReplyTimer.current !== null) window.clearTimeout(aiReplyTimer.current);
  }, []);

  function cancelPendingAiReply() {
    if (aiReplyTimer.current !== null) {
      window.clearTimeout(aiReplyTimer.current);
      aiReplyTimer.current = null;
    }
    setAiTyping(false);
  }

  function createMessage(
    sender: HistoryMessage["sender"],
    text: string,
    provider?: HistoryMessage["provider"],
  ): HistoryMessage {
    return createHistoryMessage(sender, text, provider);
  }

  function openSupport(question = "") {
    cancelPendingAiReply();
    setPhoneNumber("");
    setOtp("");
    setErrorMessage("");
    setStorageError("");
    setPendingQuestion(question);
    setMessages([]);
    setCustomerHistory(null);
    customerHistoryRef.current = null;
    setConversationId("");
    setPendingFeedback(false);
    setHumanRecommended(false);
    setAiTyping(false);
    setHandoffSubmitted(false);
    setChatError("");
    setSupportStage("phone");
    setSupportOpen(true);
  }

  function closeSupport() {
    cancelPendingAiReply();
    setSupportOpen(false);
  }

  function handlePhoneSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const digits = normalizeCustomerPhone(phoneNumber);

    if (digits.length < 7 || digits.length > 15) {
      setErrorMessage("Enter a valid phone number with 7–15 digits.");
      return;
    }

    setPhoneNumber(digits);
    setErrorMessage("");
    setSupportStage("otp");
  }

  function persistConversation(
    history: CustomerHistory,
    currentConversationId: string,
    nextMessages: HistoryMessage[],
    updates: Partial<Pick<CustomerConversation, "language" | "status" | "pendingFeedback" | "humanRecommended" | "aiAttempts">> = {},
  ) {
    const now = new Date().toISOString();
    const nextHistory: CustomerHistory = {
      ...history,
      lastSeenAt: now,
      lastConversationId: currentConversationId,
      conversations: history.conversations.map((conversation) =>
        conversation.id === currentConversationId
          ? {
              ...conversation,
              ...updates,
              messages: nextMessages,
              updatedAt: now,
            }
          : conversation,
      ),
    };

    setMessages(nextMessages);
    setCustomerHistory(nextHistory);
    customerHistoryRef.current = nextHistory;
    const updatedConversation = nextHistory.conversations.find(
      (conversation) => conversation.id === currentConversationId,
    );
    setPendingFeedback(updatedConversation?.pendingFeedback ?? false);
    setHumanRecommended(updatedConversation?.humanRecommended ?? false);

    try {
      saveCustomerHistory(nextHistory);
      setStorageError("");
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : "Customer history could not be saved.");
    }
  }

  function openConversation(history: CustomerHistory, conversation: CustomerConversation) {
    cancelPendingAiReply();
    const nextHistory = {
      ...history,
      lastSeenAt: new Date().toISOString(),
      lastConversationId: conversation.id,
    };
    setCustomerHistory(nextHistory);
    customerHistoryRef.current = nextHistory;
    setConversationId(conversation.id);
    setMessages(conversation.messages);
    const language = conversation.language ?? "en";
    setSelectedLanguage(language);
    selectedLanguageRef.current = language;
    setPendingFeedback(conversation.pendingFeedback);
    setHumanRecommended(conversation.humanRecommended ?? false);
    setHandoffSubmitted(conversation.status === "human_requested");
    setChatError("");
    setChatInput("");
    setSupportStage("chat");
    try {
      saveCustomerHistory(nextHistory);
      setStorageError("");
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : "Customer history could not be saved.");
    }
  }

  function changeLanguage(value: string) {
    if (!isSupportLanguage(value)) return;
    selectedLanguageRef.current = value;
    setSelectedLanguage(value);
    if (customerHistory && conversationId) {
      persistConversation(customerHistory, conversationId, messages, {
        language: value,
      });
    }
  }

  function startConversation(history: CustomerHistory, question = "") {
    cancelPendingAiReply();
    setChatError("");
    const welcome = createHistoryMessage(
      "support",
      getDemoWelcome(selectedLanguage),
    );
    const initialMessages = [welcome];
    const aiAttempts: string[] = [];

    if (question.trim()) {
      const customerMessage = createHistoryMessage("customer", question.trim());
      initialMessages.push(customerMessage);
    }

    const conversation = createCustomerConversation(initialMessages);
    conversation.language = selectedLanguage;
    conversation.aiAttempts = aiAttempts;
    conversation.pendingFeedback = false;
    const nextHistory = {
      ...history,
      lastSeenAt: new Date().toISOString(),
      lastConversationId: conversation.id,
      conversations: [conversation, ...history.conversations],
    };

    setCustomerHistory(nextHistory);
    customerHistoryRef.current = nextHistory;
    setConversationId(conversation.id);
    setMessages(initialMessages);
    setPendingFeedback(conversation.pendingFeedback);
    setAiTyping(Boolean(question.trim()));
    setHumanRecommended(false);
    setHandoffSubmitted(false);
    setChatInput("");
    setSupportStage("chat");

    try {
      saveCustomerHistory(nextHistory);
      setStorageError("");
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : "Customer history could not be saved.");
    }

    if (question.trim()) {
      scheduleAssistantReply(
        nextHistory,
        conversation.id,
        history.phone,
        question.trim(),
        initialMessages.slice(0, -1),
      );
    }
  }

  function scheduleAssistantReply(
    history: CustomerHistory,
    currentConversationId: string,
    phone: string,
    question: string,
    contextMessages: readonly HistoryMessage[],
  ) {
    aiReplyTimer.current = window.setTimeout(async () => {
      try {
        const result = await requestSupportReply(
          phone,
          question,
          selectedLanguageRef.current,
          contextMessages,
        );
        if (result.memory === "unavailable") {
          setChatError("Hindsight memory could not be accessed or saved for this turn. Your browser chat history remains saved.");
        }
        const currentHistory = customerHistoryRef.current ?? history;
        const currentConversation = currentHistory.conversations.find(
          (entry) => entry.id === currentConversationId,
        );
        if (!currentConversation) return;

        const assistantMessage = createMessage("support", result.answer, result.provider);
        persistConversation(
          currentHistory,
          currentConversationId,
          [...currentConversation.messages, assistantMessage],
          {
            status: "active",
            pendingFeedback: true,
            humanRecommended: false,
            aiAttempts: [...currentConversation.aiAttempts, result.answer],
          },
        );
      } catch (error) {
        setChatError(error instanceof Error ? error.message : "The support service could not answer. Please try again.");
      } finally {
        setAiTyping(false);
        aiReplyTimer.current = null;
      }
    }, 300);
  }

  function handleOtpSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (otp !== DEMO_OTP) {
      setErrorMessage("That code didn't match. Use the demo OTP shown above.");
      return;
    }

    let history: CustomerHistory;
    try {
      const existing = loadCustomerHistory(phoneNumber);
      const now = new Date().toISOString();
      history = existing
        ? { ...existing, lastSeenAt: now, visits: existing.visits + 1 }
        : createCustomerHistory(phoneNumber);
      setStorageError("");
    } catch (error) {
      history = createCustomerHistory(phoneNumber);
      setStorageError(error instanceof Error ? error.message : "Saved customer history could not be loaded.");
    }

    setErrorMessage("");
    setCustomerHistory(history);
    customerHistoryRef.current = history;

    if (pendingQuestion.trim()) {
      startConversation(history, pendingQuestion);
      return;
    }

    const previouslySelectedConversation = history.lastConversationId
      ? history.conversations.find(
          (conversation) => conversation.id === history.lastConversationId,
        )
      : undefined;
    const continuingConversation =
      previouslySelectedConversation ??
      [...history.conversations]
        .filter((conversation) => conversation.status !== "resolved")
        .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))[0];
    if (continuingConversation) {
      openConversation(history, continuingConversation);
      return;
    }

    startConversation(history);
  }

  function sendCustomerMessage(question: string) {
    if (!customerHistory || !conversationId || aiTyping || !question.trim()) return;

    const conversation = customerHistory.conversations.find(
      (entry) => entry.id === conversationId,
    );
    if (!conversation) return;

    const contextMessages = conversation.messages;
    const userMessage = createMessage("customer", question.trim());
    const nextMessages = [...messages, userMessage];
    persistConversation(customerHistory, conversationId, nextMessages, {
      pendingFeedback: false,
      humanRecommended: false,
    });
    setAiTyping(true);
    setChatError("");
    setChatInput("");
    scheduleAssistantReply(
      customerHistoryRef.current ?? customerHistory,
      conversationId,
      customerHistory.phone,
      question.trim(),
      contextMessages,
    );
  }

  function handleChatSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    sendCustomerMessage(chatInput);
  }

  function handleSatisfaction(resolved: boolean) {
    if (!customerHistory || !conversationId) return;
    const conversation = customerHistory.conversations.find(
      (entry) => entry.id === conversationId,
    );
    if (!conversation) return;

    persistConversation(customerHistory, conversationId, messages, {
      status: resolved ? "resolved" : "active",
      pendingFeedback: false,
      humanRecommended: !resolved,
    });
  }

  function openHumanHandoff() {
    if (!customerHistory || !conversationId) return;
    const conversation = customerHistory.conversations.find(
      (entry) => entry.id === conversationId,
    );
    setHandoffSubmitted(conversation?.status === "human_requested");
    setSupportStage("handoff");
  }

  function submitHumanHandoff() {
    if (!customerHistory || !conversationId) return;
    const conversation = customerHistory.conversations.find(
      (entry) => entry.id === conversationId,
    );
    if (!conversation) return;

    persistConversation(customerHistory, conversationId, messages, {
      status: "human_requested",
      pendingFeedback: false,
      humanRecommended: false,
    });
    setHandoffSubmitted(true);
  }

  function resumeNewConversation() {
    if (!customerHistory) return;
    startConversation(customerHistory);
  }

  const activeConversation = customerHistory?.conversations.find(
    (conversation) => conversation.id === conversationId,
  );
  const previousConversations = customerHistory?.conversations.filter(
    (conversation) => conversation.id !== conversationId,
  ) ?? [];
  const handoffSummary = customerHistory && activeConversation
    ? createHandoffSummary(customerHistory, activeConversation)
    : "";

  return (
    <main className="min-h-screen bg-[#f7f8f6] text-[#1c2b28]">
      <header className="border-b border-[#e9ece8] bg-white">
        <div className="mx-auto flex h-[76px] max-w-[1180px] items-center justify-between px-5 sm:px-8">
          <a className="flex items-center gap-3" href="#" aria-label="SupportMind home">
            <span className="flex size-10 items-center justify-center rounded-[14px] bg-[#dff2e9] text-[#1d735b]">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-5" aria-hidden="true">
                <path d="M20.8 8.5c0 5.3-8.8 11-8.8 11s-8.8-5.7-8.8-11a4.5 4.5 0 0 1 8.8-1.2 4.5 4.5 0 0 1 8.8 1.2Z" />
              </svg>
            </span>
            <span className="text-[19px] font-semibold tracking-[-0.06em]">SupportMind</span>
          </a>

          <nav className="hidden items-center gap-9 text-[13px] font-medium text-[#687672] md:flex" aria-label="Main navigation">
            <a className="transition-colors hover:text-[#1c2b28]" href="#help-topics">Help topics</a>
            <a className="transition-colors hover:text-[#1c2b28]" href="#popular-questions">Popular questions</a>
            <a className="transition-colors hover:text-[#1c2b28]" href="#contact">Contact us</a>
          </nav>

          <button className="inline-flex h-10 items-center gap-2 rounded-full border border-[#e4e9e5] px-4 text-[13px] font-medium text-[#34443f] transition-colors hover:border-[#2d8a6c] hover:text-[#24785e]" onClick={() => openSupport()} type="button">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="size-4" aria-hidden="true">
              <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5 8 8 0 0 1-3.4-.8L4 20l1.8-4.2a8 8 0 0 1-.8-3.4A7.5 7.5 0 1 1 20 11.5Z" />
              <path d="M9 11.5h6" />
            </svg>
            <span className="hidden sm:inline">Start support chat</span>
            <span className="sm:hidden">Contact</span>
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-[1180px] px-5 pb-12 pt-7 sm:px-8 sm:pt-10">
        <div className="mb-5 flex items-center gap-2 text-[12px] font-medium text-[#8a9691]">
          <span>Home</span>
          <span className="text-[#c2cbc6]">/</span>
          <span className="text-[#56645f]">Help center</span>
        </div>

        <section className="relative isolate overflow-hidden rounded-[26px] bg-[#153f37] px-6 py-10 text-white sm:px-10 sm:py-12 lg:px-[58px] lg:py-[54px]">
          <div className="pointer-events-none absolute -right-20 -top-32 -z-10 size-[390px] rounded-full border border-white/[0.08]" />
          <div className="pointer-events-none absolute -right-4 -top-16 -z-10 size-[260px] rounded-full border border-white/[0.1]" />
          <div className="pointer-events-none absolute -bottom-36 right-[21%] -z-10 size-[270px] rounded-full bg-[#63ad83]/10 blur-2xl" />

          <div className="grid items-center gap-10 lg:grid-cols-[1.12fr_0.88fr]">
            <div className="max-w-[590px]">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 text-[11px] font-medium tracking-[0.12em] text-[#c8e5d7]">
                <span className="size-1.5 rounded-full bg-[#8cdbad]" />
                SUPPORTMIND CUSTOMER CARE
              </div>
              <h1 className="max-w-[540px] text-[38px] font-medium leading-[1.08] tracking-[-0.055em] sm:text-[50px]">
                A little help goes
                <br className="hidden sm:block" /> a long way<span className="text-[#9bd9b5]">.</span>
              </h1>
              <p className="mt-4 max-w-[420px] text-[14px] leading-6 text-[#c5d8d0] sm:text-[15px]">
                Find answers, get advice, and get back to the good stuff. We&apos;re here whenever you need us.
              </p>

              <form
                className="mt-7 flex h-[58px] max-w-[530px] items-center gap-3 rounded-[14px] bg-white p-1.5 pl-4 shadow-[0_12px_36px_rgba(7,28,23,0.18)]"
                onSubmit={(event) => {
                  event.preventDefault();
                  openSupport(searchQuery);
                }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-5 shrink-0 text-[#7d8b85]" aria-hidden="true">
                  <circle cx="10.8" cy="10.8" r="6.8" />
                  <path d="m16 16 4.5 4.5" />
                </svg>
                <input
                  aria-label="Search help articles"
                  className="min-w-0 flex-1 bg-transparent text-[13px] text-[#253630] outline-none placeholder:text-[#97a19d]"
                  placeholder="Search for answers..."
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                />
                <button className="h-[44px] shrink-0 rounded-[10px] bg-[#2c8567] px-5 text-[13px] font-medium text-white transition-colors hover:bg-[#226f56]" type="submit">
                  Search
                </button>
              </form>

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-[#c5d8d0]">
                <span className="font-medium text-white/90">Popular:</span>
                <button className="underline decoration-white/30 underline-offset-4 hover:text-white" onClick={() => openSupport("How can I track my order?")} type="button">Track my order</button>
                <button className="underline decoration-white/30 underline-offset-4 hover:text-white" onClick={() => openSupport("How do I start a return?")} type="button">Start a return</button>
                <button className="underline decoration-white/30 underline-offset-4 hover:text-white" onClick={() => openSupport("What are the shipping details?")} type="button">Shipping info</button>
              </div>
            </div>

            <div className="relative mx-auto hidden h-[250px] w-full max-w-[390px] lg:block" aria-hidden="true">
              <div className="absolute left-[13%] top-[20%] flex size-[184px] items-center justify-center rounded-full bg-[#28574c]">
                <div className="flex size-[138px] items-center justify-center rounded-full bg-[#397660]">
                  <svg viewBox="0 0 96 96" fill="none" className="size-[102px]">
                    <path d="M48 13c-17 0-30.5 11.8-30.5 27 0 8.1 4.1 14.5 10.1 19.2L25 72l15.3-6.1c2.4.7 5 .9 7.7.9 17 0 30.5-11.8 30.5-26S65 13 48 13Z" fill="#D9F0E2" />
                    <path d="M36 40h.1M48 40h.1M60 40h.1" stroke="#28664E" strokeWidth="5" strokeLinecap="round" />
                    <path d="M35 51c3.4 3.8 7.8 5.7 13 5.7s9.6-1.9 13-5.7" stroke="#28664E" strokeWidth="2.6" strokeLinecap="round" />
                    <path d="M73 63c5.1 0 9.2 3.7 9.2 8.2 0 2.5-1.2 4.6-3 6.1l.8 4.1-4.6-1.8c-.8.2-1.5.3-2.4.3-5.1 0-9.2-3.7-9.2-8.3s4.1-8.6 9.2-8.6Z" fill="#A2D8B8" />
                  </svg>
                </div>
              </div>
              <div className="absolute right-[1%] top-[8%] rounded-2xl border border-white/10 bg-white/[0.11] px-4 py-3.5 shadow-xl backdrop-blur-sm">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-8 items-center justify-center rounded-full bg-[#b9e3cb] text-[#25664e]">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-4">
                      <path d="M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                    </svg>
                  </span>
                  <span>
                    <span className="block text-[10px] text-[#c5d8d0]">Human handoff</span>
                    <span className="mt-0.5 block text-[13px] font-medium">Context included</span>
                  </span>
                </div>
              </div>
              <div className="absolute bottom-[8%] right-[8%] flex items-center gap-3 rounded-2xl bg-white px-4 py-3 text-[#263b33] shadow-[0_18px_40px_rgba(5,25,20,0.22)]">
                <div className="flex -space-x-2">
                  <span className="flex size-8 items-center justify-center rounded-full border-2 border-white bg-[#e6bd9f] text-[9px] font-semibold text-[#6b4937]">JM</span>
                  <span className="flex size-8 items-center justify-center rounded-full border-2 border-white bg-[#c4d7b8] text-[9px] font-semibold text-[#426047]">AL</span>
                  <span className="flex size-8 items-center justify-center rounded-full border-2 border-white bg-[#e6c6d3] text-[9px] font-semibold text-[#755061]">SK</span>
                </div>
                <span className="text-[11px] font-medium">Human handoff preview</span>
              </div>
              <span className="absolute right-[31%] top-[53%] size-2 rounded-full bg-[#a5dabb]" />
              <span className="absolute left-[9%] top-[13%] size-1.5 rounded-full bg-[#a5dabb]/70" />
            </div>
          </div>
        </section>

        <section className="pt-11 sm:pt-[52px]" id="help-topics">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="mb-1.5 text-[10px] font-semibold tracking-[0.16em] text-[#3d9071]">HERE TO HELP</p>
              <h2 className="text-[23px] font-semibold tracking-[-0.045em] sm:text-[26px]">What can we help with?</h2>
            </div>
            <a className="mb-1 inline-flex items-center gap-1.5 text-[12px] font-medium text-[#3b8067] hover:text-[#1f624c]" href="#popular-questions">
              Browse all topics
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" className="size-4" aria-hidden="true">
                <path d="M4 10h12m-5-5 5 5-5 5" />
              </svg>
            </a>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category) => (
              <button
                className="group rounded-[17px] border border-[#e9ede9] bg-white p-5 text-left transition-all hover:-translate-y-0.5 hover:border-[#bed9ca] hover:shadow-[0_12px_28px_rgba(29,63,48,0.06)]"
                onClick={() => openSupport(`I need help with ${category.title.toLowerCase()}.`)}
                key={category.number}
                type="button"
              >
                <div className="mb-5 flex items-center justify-between">
                  <span className="flex size-10 items-center justify-center rounded-[13px] bg-[#edf6f0] text-[#388363] transition-colors group-hover:bg-[#dff0e5]">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-[19px]" aria-hidden="true">
                      {category.icon}
                    </svg>
                  </span>
                  <span className="text-[10px] font-medium tracking-[0.1em] text-[#b3bdb7]">{category.number}</span>
                </div>
                <h3 className="text-[14px] font-semibold tracking-[-0.02em]">{category.title}</h3>
                <p className="mt-2 text-[11px] leading-[1.65] text-[#7b8982]">{category.description}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-[11px] font-medium text-[#3c8268]">
                  Explore
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true">
                    <path d="M4 10h12m-5-5 5 5-5 5" />
                  </svg>
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="mt-11 grid gap-5 lg:mt-[52px] lg:grid-cols-[1.25fr_0.75fr]" id="popular-questions">
          <div className="rounded-[19px] border border-[#e9ede9] bg-white px-5 py-5 sm:px-7 sm:py-6">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="mb-1 text-[10px] font-semibold tracking-[0.15em] text-[#3d9071]">QUICK ANSWERS</p>
                <h2 className="text-[18px] font-semibold tracking-[-0.04em]">Popular questions</h2>
              </div>
              <a className="text-[11px] font-medium text-[#3c8268] hover:text-[#1f624c]" href="#help-topics">View all</a>
            </div>
            <div className="divide-y divide-[#edf0ed]">
              {articles.map(([question, answer]) => (
                <button className="group flex w-full items-center justify-between gap-4 py-4 text-left" key={question} onClick={() => openSupport(question)} type="button">
                  <span>
                    <span className="block text-[12px] font-medium text-[#31413b] group-hover:text-[#287456]">{question}</span>
                    <span className="mt-1 block text-[10px] text-[#8b9691]">{answer}</span>
                  </span>
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-4 shrink-0 text-[#9ba7a0] transition-transform group-hover:translate-x-0.5 group-hover:text-[#3c8268]" aria-hidden="true">
                    <path d="M4 10h12m-5-5 5 5-5 5" />
                  </svg>
                </button>
              ))}
            </div>
          </div>

          <aside className="relative isolate overflow-hidden rounded-[19px] bg-[#e8f2eb] p-6 sm:p-7" id="contact">
            <div className="pointer-events-none absolute -bottom-16 -right-12 -z-10 size-48 rounded-full border border-[#c6decd]" />
            <div className="pointer-events-none absolute -bottom-10 -right-6 -z-10 size-32 rounded-full border border-[#c6decd]" />
            <span className="flex size-10 items-center justify-center rounded-[13px] bg-white text-[#398364] shadow-sm">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-5" aria-hidden="true">
                <path d="M4 5h16v12H9l-5 3V5Z" />
                <path d="M8 9h8M8 13h5" />
              </svg>
            </span>
            <p className="mt-5 text-[10px] font-semibold tracking-[0.15em] text-[#418568]">HUMAN HANDOFF</p>
            <h2 className="mt-2 max-w-[260px] text-[21px] font-semibold leading-[1.2] tracking-[-0.04em]">Still have a question?</h2>
            <p className="mt-2 max-w-[290px] text-[11px] leading-[1.7] text-[#687e71]">
              If the AI can&apos;t resolve your issue, prepare a handoff with your mobile number and chat summary included.
            </p>
            <button className="mt-5 inline-flex h-10 items-center gap-2 rounded-[10px] bg-[#2e8062] px-4 text-[11px] font-medium text-white transition-colors hover:bg-[#246a51]" onClick={() => openSupport()} type="button">
              Prepare handoff
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" className="size-3.5" aria-hidden="true">
                <path d="M4 10h12m-5-5 5 5-5 5" />
              </svg>
            </button>
            <div className="mt-6 border-t border-[#d4e4d8] pt-4 text-[10px] text-[#789083]">
              Demo only · No live agent is connected
            </div>
          </aside>
        </section>

        <footer className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[#e6eae6] pt-5 text-[10px] text-[#8a9690] sm:flex-row">
          <span>© 2025 SupportMind. Here for you, always.</span>
          <div className="flex items-center gap-5">
            <a className="hover:text-[#426e5b]" href="#contact">Privacy</a>
            <a className="hover:text-[#426e5b]" href="#contact">Terms</a>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-[#59aa7b]" />
              Demo UI · History saved in browser
            </span>
          </div>
        </footer>
      </div>

      {supportOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#102720]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-5">
          <section
            aria-labelledby="support-dialog-title"
            aria-modal="true"
            className="flex max-h-[min(760px,100dvh)] w-full max-w-[470px] flex-col overflow-hidden rounded-t-[24px] bg-white shadow-[0_24px_80px_rgba(8,31,23,0.25)] sm:max-h-[min(760px,calc(100dvh-40px))] sm:rounded-[24px]"
            role="dialog"
          >
            <div className="flex items-center justify-between border-b border-[#edf0ed] px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-[13px] bg-[#e6f3eb] text-[#2c8061]">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="size-5" aria-hidden="true">
                    <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5 8 8 0 0 1-3.4-.8L4 20l1.8-4.2a8 8 0 0 1-.8-3.4A7.5 7.5 0 1 1 20 11.5Z" />
                    <path d="M9 11.5h6" />
                  </svg>
                </span>
                <div>
                  <h2 className="text-[14px] font-semibold tracking-[-0.02em]" id="support-dialog-title">
                    {supportStage === "chat"
                      ? "SupportMind chat"
                      : supportStage === "handoff"
                        ? "Human handoff summary"
                        : "Talk to customer care"}
                  </h2>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[10px] text-[#829089]">
                    {supportStage === "chat" ? (
                      <>
                        <span className={`size-1.5 rounded-full ${activeConversation?.status === "human_requested" ? "bg-[#d19b42]" : "bg-[#56aa79]"}`} />
                        {activeConversation?.status === "human_requested"
                          ? "Human handoff · demo only"
                          : messages.some((message) => message.provider === "groq")
                            ? "Groq AI · live replies"
                            : "AI support · demo until configured"}
                      </>
                    ) : supportStage === "handoff" ? (
                      "Prepared from your saved conversation"
                    ) : (
                      "Secure mobile verification"
                    )}
                  </p>
                </div>
              </div>
              <button
                aria-label="Close support chat"
                className="flex size-9 items-center justify-center rounded-full text-[#76837c] transition-colors hover:bg-[#f1f4f1] hover:text-[#30433a]"
                onClick={closeSupport}
                type="button"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-4" aria-hidden="true">
                  <path d="m6 6 12 12M18 6 6 18" />
                </svg>
              </button>
            </div>

            {supportStage === "phone" && (
              <form className="px-6 py-7 sm:px-8 sm:py-9" onSubmit={handlePhoneSubmit}>
                <span className="flex size-12 items-center justify-center rounded-[15px] bg-[#eaf4ed] text-[#338261]">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="size-5" aria-hidden="true">
                    <path d="M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
                    <path d="M10 18h4" />
                  </svg>
                </span>
                <h3 className="mt-5 text-[23px] font-semibold tracking-[-0.05em]">Let&apos;s get you connected</h3>
                <p className="mt-2 text-[12px] leading-5 text-[#77857e]">
                  Enter your mobile number. We use it to find your saved support history on this browser.
                </p>
                <label className="mt-6 block text-[11px] font-medium text-[#46564e]" htmlFor="support-phone">
                  Mobile number
                </label>
                <input
                  autoComplete="tel"
                  className="mt-2 h-12 w-full rounded-[11px] border border-[#dfe6e1] px-4 text-[13px] text-[#253630] outline-none transition focus:border-[#65a987] focus:ring-4 focus:ring-[#e5f2e9]"
                  id="support-phone"
                  inputMode="tel"
                  onChange={(event) => {
                    setPhoneNumber(event.target.value);
                    setErrorMessage("");
                  }}
                  placeholder="Enter your phone number"
                  required
                  type="tel"
                  value={phoneNumber}
                />
                {errorMessage && <p className="mt-2 text-[11px] text-[#b44545]" role="alert">{errorMessage}</p>}
                <button className="mt-5 h-12 w-full rounded-[11px] bg-[#2e8062] text-[12px] font-semibold text-white transition-colors hover:bg-[#246a51]" type="submit">
                  Get verification code
                </button>
                <p className="mt-4 text-center text-[10px] leading-4 text-[#89958f]">
                  Demo only: no SMS is sent. Your number and chat history are saved locally in this browser.
                </p>
              </form>
            )}

            {supportStage === "otp" && (
              <form className="px-6 py-7 sm:px-8 sm:py-9" onSubmit={handleOtpSubmit}>
                <span className="flex size-12 items-center justify-center rounded-[15px] bg-[#eaf4ed] text-[#338261]">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="size-5" aria-hidden="true">
                    <rect x="4" y="10" width="16" height="11" rx="2" />
                    <path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2" />
                  </svg>
                </span>
                <h3 className="mt-5 text-[23px] font-semibold tracking-[-0.05em]">Verify your number</h3>
                <p className="mt-2 text-[12px] leading-5 text-[#77857e]">
                  Enter the six-digit code to continue. Your verified mobile number is used to restore previous support conversations.
                </p>
                <div className="mt-5 rounded-[11px] border border-dashed border-[#b8d7c3] bg-[#f2f8f3] px-4 py-3 text-center">
                  <span className="block text-[9px] font-semibold tracking-[0.12em] text-[#678575]">YOUR DEMO OTP</span>
                  <span className="mt-1 block font-mono text-[22px] font-semibold tracking-[0.28em] text-[#287352]">{DEMO_OTP}</span>
                </div>
                <label className="mt-5 block text-[11px] font-medium text-[#46564e]" htmlFor="support-otp">
                  Verification code
                </label>
                <input
                  autoComplete="one-time-code"
                  className="mt-2 h-12 w-full rounded-[11px] border border-[#dfe6e1] px-4 text-center font-mono text-[18px] tracking-[0.35em] text-[#253630] outline-none transition focus:border-[#65a987] focus:ring-4 focus:ring-[#e5f2e9]"
                  id="support-otp"
                  inputMode="numeric"
                  maxLength={6}
                  onChange={(event) => {
                    setOtp(event.target.value.replace(/\D/g, "").slice(0, 6));
                    setErrorMessage("");
                  }}
                  pattern="[0-9]{6}"
                  placeholder="••••••"
                  required
                  type="text"
                  value={otp}
                />
                {errorMessage && <p className="mt-2 text-[11px] text-[#b44545]" role="alert">{errorMessage}</p>}
                <button className="mt-5 h-12 w-full rounded-[11px] bg-[#2e8062] text-[12px] font-semibold text-white transition-colors hover:bg-[#246a51]" type="submit">
                  Verify and open chat
                </button>
                <button
                  className="mt-4 block w-full text-center text-[11px] font-medium text-[#54836c] hover:text-[#28644a]"
                  onClick={() => {
                    setSupportStage("phone");
                    setOtp("");
                    setErrorMessage("");
                  }}
                  type="button"
                >
                  Change mobile number
                </button>
              </form>
            )}

            {supportStage === "chat" && (
              <>
                {customerHistory && (
                  <div className="border-b border-[#e8efeb] bg-[#f5faf7] px-4 py-3 sm:px-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-semibold text-[#305847]">
                          {customerHistory.visits > 1 ? "Welcome back" : "Customer profile saved"}
                        </p>
                        <p className="mt-0.5 text-[10px] text-[#71847a]">
                          Mobile ending in {customerHistory.phone.slice(-4)} · {customerHistory.conversations.length} saved conversation{customerHistory.conversations.length === 1 ? "" : "s"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="sr-only" htmlFor="chat-language">Chat language</label>
                        <select
                          className="h-8 max-w-[105px] rounded-full border border-[#d6e5db] bg-white px-2 text-[10px] font-medium text-[#47765c] outline-none focus:border-[#94bea2] focus:ring-2 focus:ring-[#e5f2e9]"
                          id="chat-language"
                          onChange={(event) => changeLanguage(event.target.value)}
                          value={selectedLanguage}
                        >
                          {SUPPORT_LANGUAGES.map((language) => (
                            <option key={language.code} value={language.code}>{language.label}</option>
                          ))}
                        </select>
                        <button
                          className="rounded-full border border-[#d6e5db] bg-white px-3 py-1.5 text-[10px] font-medium text-[#47765c] transition-colors hover:border-[#94bea2]"
                          onClick={resumeNewConversation}
                          type="button"
                        >
                          Start new chat
                        </button>
                      </div>
                    </div>
                    {previousConversations.length > 0 && (
                      <details className="mt-2.5">
                        <summary className="w-fit cursor-pointer text-[10px] font-medium text-[#54806a]">
                          Continue a previous conversation
                        </summary>
                        <div className="mt-2 grid gap-1.5">
                          {previousConversations.map((conversation) => (
                            <button
                              className="flex items-center justify-between gap-2 rounded-[9px] border border-[#e5eee8] bg-white px-3 py-2 text-left transition-colors hover:border-[#b8d5c1]"
                              key={conversation.id}
                              onClick={() => openConversation(customerHistory, conversation)}
                              type="button"
                            >
                              <span className="min-w-0 truncate text-[10px] text-[#45594e]">
                                {summarizeConversation(conversation)}
                              </span>
                              <span className="shrink-0 text-[9px] font-medium text-[#7d8e84]">
                                {conversation.status === "human_requested"
                                  ? "Human requested"
                                  : conversation.status === "resolved"
                                    ? "Resolved by customer"
                                    : "In progress"}
                              </span>
                            </button>
                          ))}
                        </div>
                      </details>
                    )}
                  </div>
                )}
                {storageError && (
                  <p className="border-b border-[#f1d0ca] bg-[#fff7f5] px-4 py-2 text-[10px] text-[#9d4c43]" role="alert">
                    History storage issue: {storageError}
                  </p>
                )}
                {chatError && (
                  <p className="border-b border-[#f1d0ca] bg-[#fff7f5] px-4 py-2 text-[10px] leading-4 text-[#9d4c43]" role="alert">
                    {chatError}
                  </p>
                )}
                <div aria-live="polite" className="flex min-h-[260px] flex-1 flex-col gap-3 overflow-y-auto bg-[#f8faf8] px-4 py-5 sm:px-5">
                  {messages.map((message) => (
                    <div className={`flex max-w-[88%] flex-col ${
                      message.sender === "customer" ? "self-end items-end" : "self-start items-start"
                    }`} key={message.id}>
                      {message.sender === "support" && (
                        <span className="mb-1 px-1 text-[8px] font-semibold tracking-[0.12em] text-[#54826b]">
                          {message.provider === "groq" ? "GROQ AI · LIVE" : "DEMO RESPONSE"}
                        </span>
                      )}
                      <div className={`rounded-[15px] px-3.5 py-3 text-[11px] leading-[1.65] ${
                        message.sender === "customer"
                          ? "rounded-br-[5px] bg-[#2e8062] text-white"
                          : "rounded-bl-[5px] border border-[#e9eeea] bg-white text-[#43534b]"
                      }`}>
                        {message.text}
                      </div>
                      <time className="mt-1 px-1 text-[9px] text-[#99a49e]" dateTime={message.createdAt}>
                        {new Date(message.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                      </time>
                    </div>
                  ))}
                  {aiTyping && (
                    <div aria-label="AI is preparing a reply" className="flex items-center gap-1 self-start rounded-[14px] border border-[#e9eeea] bg-white px-3.5 py-3" role="status">
                      <span className="size-1.5 animate-pulse rounded-full bg-[#5c9b7c]" />
                      <span className="size-1.5 animate-pulse rounded-full bg-[#5c9b7c] [animation-delay:150ms]" />
                      <span className="size-1.5 animate-pulse rounded-full bg-[#5c9b7c] [animation-delay:300ms]" />
                    </div>
                  )}
                  {messages.length === 1 && !aiTyping && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {["Track my order", "Start a return", "Product setup"].map((suggestion) => (
                        <button
                          className="rounded-full border border-[#dce7df] bg-white px-3 py-2 text-[10px] font-medium text-[#47765c] transition-colors hover:border-[#94bea2] hover:bg-[#f1f8f2]"
                          key={suggestion}
                          onClick={() => sendCustomerMessage(suggestion)}
                          type="button"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
                {pendingFeedback && !aiTyping && messages[messages.length - 1]?.sender === "support" && (
                  <div className="border-t border-[#edf0ed] bg-white px-4 py-3 sm:px-5">
                    <p className="mb-2 text-[10px] font-medium text-[#53665b]">Did this answer solve your issue?</p>
                    <div className="flex flex-wrap gap-2">
                      <button className="rounded-full bg-[#eaf5ee] px-3 py-1.5 text-[10px] font-semibold text-[#34714f] hover:bg-[#dcefe3]" onClick={() => handleSatisfaction(true)} type="button">Yes, resolved</button>
                      <button className="rounded-full border border-[#e2e9e3] px-3 py-1.5 text-[10px] font-medium text-[#697a70] hover:bg-[#f7f9f7]" onClick={() => handleSatisfaction(false)} type="button">No, still need help</button>
                      <button className="rounded-full border border-[#cbdce8] px-3 py-1.5 text-[10px] font-medium text-[#286b91] hover:bg-[#f1f7fa]" onClick={openHumanHandoff} type="button">Talk to a human</button>
                    </div>
                  </div>
                )}
                {humanRecommended && activeConversation?.status !== "human_requested" && (
                  <div className="border-t border-[#f0e2c7] bg-[#fffbf3] px-4 py-3 sm:px-5">
                    <p className="text-[10px] font-medium leading-4 text-[#7d6339]">
                      Sorry this didn&apos;t resolve it. A human support specialist can review your chat and AI attempts, so you won&apos;t need to repeat the details.
                    </p>
                    <button className="mt-2 rounded-[9px] bg-[#236f93] px-3 py-2 text-[10px] font-semibold text-white hover:bg-[#1b5b79]" onClick={openHumanHandoff} type="button">
                      Prepare human handoff
                    </button>
                  </div>
                )}
                {activeConversation?.status === "human_requested" ? (
                  <div className="border-t border-[#f0e2c7] bg-[#fffbf3] px-4 py-3 sm:px-5">
                    <p className="text-[10px] font-semibold text-[#795e34]">Human handoff prepared</p>
                    <p className="mt-1 text-[10px] leading-4 text-[#8d7651]">Your mobile number, issue, previous AI attempts, and recent messages are included. Demo only — no live agent has been contacted.</p>
                    <button className="mt-2 text-[10px] font-semibold text-[#286b91] underline underline-offset-2" onClick={openHumanHandoff} type="button">Review handoff summary</button>
                  </div>
                ) : (
                  <form className="flex items-center gap-2 border-t border-[#edf0ed] bg-white p-3 sm:p-4" onSubmit={handleChatSubmit}>
                    <label className="sr-only" htmlFor="support-chat-message">Your message</label>
                    <input
                      className="h-11 min-w-0 flex-1 rounded-[11px] bg-[#f3f6f3] px-4 text-[11px] text-[#304139] outline-none placeholder:text-[#97a19b] focus:ring-2 focus:ring-[#dceee2] disabled:opacity-60"
                      disabled={aiTyping}
                      id="support-chat-message"
                      onChange={(event) => setChatInput(event.target.value)}
                      placeholder="Type your question..."
                      value={chatInput}
                    />
                    <button
                      aria-label="Send message"
                      className="flex size-11 shrink-0 items-center justify-center rounded-[11px] bg-[#2e8062] text-white transition-colors hover:bg-[#246a51] disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={!chatInput.trim() || aiTyping}
                      type="submit"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden="true">
                        <path d="m21 3-7.5 18-3.2-7.3L3 10.5 21 3Z" />
                        <path d="M10.3 13.7 21 3" />
                      </svg>
                    </button>
                  </form>
                )}
                <p className="border-t border-[#f1f3f1] px-4 py-2 text-center text-[9px] text-[#9aa49e]">
                  Optional live Groq/Hindsight mode sends chat content to those services · Demo replies otherwise · Translation and human chat are demo-only · Browser history remains saved
                </p>
              </>
            )}

            {supportStage === "handoff" && (
              <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-[#f8faf8] px-5 py-5 sm:px-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#e2eae4] bg-white px-3 py-2.5">
                  <div>
                    <p className="text-[10px] font-semibold text-[#465b4e]">Conversation language</p>
                    <p className="mt-0.5 text-[9px] text-[#829089]">Agent translation is demo-only</p>
                  </div>
                  <label className="sr-only" htmlFor="handoff-language">Conversation language</label>
                  <select
                    className="h-8 rounded-full border border-[#d6e5db] bg-white px-3 text-[10px] font-medium text-[#47765c] outline-none focus:border-[#94bea2] focus:ring-2 focus:ring-[#e5f2e9]"
                    id="handoff-language"
                    onChange={(event) => changeLanguage(event.target.value)}
                    value={selectedLanguage}
                  >
                    {SUPPORT_LANGUAGES.map((language) => (
                      <option key={language.code} value={language.code}>{language.label}</option>
                    ))}
                  </select>
                </div>
                {handoffSubmitted ? (
                  <div className="my-auto rounded-[17px] border border-[#d8eadc] bg-white p-6 text-center">
                    <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#e8f5ec] text-[#388363]">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-6" aria-hidden="true">
                        <path d="m5 12 4 4L19 6" />
                      </svg>
                    </span>
                    <h3 className="mt-4 text-[17px] font-semibold text-[#2c493a]">Handoff packet prepared</h3>
                    <p className="mt-2 text-[11px] leading-5 text-[#718278]">
                      The demo saved your phone number, issue, conversation, and AI attempts together. A live support team is not connected in this demo.
                    </p>
                    <details className="mt-4 rounded-[11px] border border-[#e2eae4] bg-[#f9fbf9] p-3 text-left">
                      <summary className="cursor-pointer text-[10px] font-semibold text-[#486153]">View the saved handoff summary</summary>
                      <pre className="mt-2 max-h-[190px] overflow-y-auto whitespace-pre-wrap break-words font-sans text-[9px] leading-[1.65] text-[#64736a]">{handoffSummary}</pre>
                    </details>
                    <button className="mt-5 rounded-[10px] bg-[#2e8062] px-4 py-2.5 text-[11px] font-semibold text-white hover:bg-[#246a51]" onClick={() => setSupportStage("chat")} type="button">
                      Return to conversation
                    </button>
                  </div>
                ) : (
                  <>
                    <p className="text-[10px] font-semibold tracking-[0.14em] text-[#367d91]">READY FOR A HUMAN SPECIALIST</p>
                    <h3 className="mt-1.5 text-[20px] font-semibold tracking-[-0.04em] text-[#263e35]">No need to explain it twice.</h3>
                    <p className="mt-2 text-[11px] leading-[1.65] text-[#728078]">
                      This handoff includes your mobile number, what you asked, the AI&apos;s previous attempts, and the recent conversation.
                    </p>
                    <div className="mt-4 rounded-[13px] border border-[#e2eae4] bg-white p-4">
                      <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#edf1ee] pb-3">
                        <span className="text-[10px] font-semibold text-[#465b4e]">CUSTOMER HANDOFF SUMMARY</span>
                        <span className="rounded-full bg-[#eef5f7] px-2 py-1 text-[9px] font-medium text-[#48758a]">DEMO</span>
                      </div>
                      <pre className="max-h-[270px] overflow-y-auto whitespace-pre-wrap break-words font-sans text-[10px] leading-[1.7] text-[#55655c]">{handoffSummary}</pre>
                    </div>
                    <p className="mt-3 text-[9px] leading-4 text-[#8a9690]">
                      The request is stored locally for this prototype. It does not contact a real agent.
                    </p>
                    <div className="mt-auto flex gap-2 pt-5">
                      <button className="h-10 flex-1 rounded-[10px] border border-[#dfe8e1] bg-white text-[10px] font-medium text-[#607168] hover:bg-[#f3f7f4]" onClick={() => setSupportStage("chat")} type="button">
                        Back to chat
                      </button>
                      <button className="h-10 flex-1 rounded-[10px] bg-[#236f93] text-[10px] font-semibold text-white hover:bg-[#1b5b79]" onClick={submitHumanHandoff} type="button">
                        Prepare demo handoff
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
