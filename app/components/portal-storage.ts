import type {
  CustomerRecord,
  PortalMessage,
  PortalStore,
  SupportCase,
} from "./portal-types";

export const PORTAL_STORE_KEY = "supportmind-ai-demo:v1";
export const ACTIVE_CUSTOMER_KEY = "supportmind-ai-demo:active-customer";
export const DEMO_OTP = "123456";
export const RETURNING_DEMO_PHONE = "5550101000";

export function normalizePhone(phone: string) {
  return phone.replace(/\D/g, "");
}

export function createId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createMessage(
  role: PortalMessage["role"],
  content: string,
): PortalMessage {
  return {
    id: createId("msg"),
    role,
    content,
    createdAt: new Date().toISOString(),
  };
}

function createDemoCase(
  id: string,
  title: string,
  status: SupportCase["status"],
  summary: string,
  messages: PortalMessage[],
  aiAttempts: string[],
  resolution?: string,
): SupportCase {
  const updatedAt = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();
  return {
    id,
    title,
    status,
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt,
    messages,
    summary,
    aiAttempts,
    resolution,
    resolutionVerified: status === "resolved",
    knowledgeApproved: false,
  };
}

export function createDemoStore(): PortalStore {
  const deliveryCase = createDemoCase(
    "SM-2408",
    "Delivery address update",
    "pending_human",
    "Customer's parcel is in transit and they need to update the delivery address. The carrier portal may not accept an address change after dispatch.",
    [
      createMessage("customer", "My order is on its way, but I need to update the delivery address."),
      createMessage(
        "assistant",
        "You can sometimes update delivery details through the carrier's tracking page. Since your parcel is already in transit, the carrier may need to help directly.",
      ),
      createMessage(
        "customer",
        "The carrier page won't let me change it. Can someone help?",
      ),
    ],
    [
      "Suggested using the carrier tracking page to request a delivery change.",
      "Explained that the carrier may need to update an address once a parcel is in transit.",
    ],
  );
  const setupCase = createDemoCase(
    "SM-2334",
    "Wireless speaker setup",
    "resolved",
    "Customer asked how to connect their wireless speaker to a phone.",
    [
      createMessage("customer", "How do I pair the speaker with my phone?"),
      createMessage(
        "assistant",
        "Turn on pairing mode by holding the Bluetooth button until its light flashes, then select the speaker from your phone's Bluetooth settings.",
      ),
      createMessage("customer", "That worked, thank you!"),
    ],
    ["Shared the Bluetooth pairing steps from the product's quick-start guide."],
    "Held the Bluetooth button until the pairing light flashed, then selected the speaker in phone settings.",
  );

  const demoCustomer: CustomerRecord = {
    phone: RETURNING_DEMO_PHONE,
    name: "Alex Morgan",
    memory: {
      summary: "Returning demo customer. Has asked about delivery and product setup.",
      preferences: ["Prefers text updates", "Usually shops from a mobile device"],
      updatedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    },
    cases: [deliveryCase, setupCase],
  };

  return {
    customers: {
      [RETURNING_DEMO_PHONE]: demoCustomer,
    },
    approvedKnowledge: [],
  };
}

function isCustomerRecord(value: unknown): value is CustomerRecord {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<CustomerRecord>;
  return (
    typeof candidate.phone === "string" &&
    typeof candidate.name === "string" &&
    !!candidate.memory &&
    Array.isArray(candidate.cases)
  );
}

export function parsePortalStore(raw: string): PortalStore {
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object") {
    throw new Error("Saved demo data has an invalid format.");
  }

  const candidate = parsed as Partial<PortalStore>;
  if (
    !candidate.customers ||
    typeof candidate.customers !== "object" ||
    Array.isArray(candidate.customers) ||
    !Object.values(candidate.customers).every(isCustomerRecord) ||
    !Array.isArray(candidate.approvedKnowledge)
  ) {
    throw new Error("Saved demo data is incomplete or invalid.");
  }

  return candidate as PortalStore;
}

export function createCustomer(phone: string, name = "Customer"): CustomerRecord {
  return {
    phone,
    name,
    memory: {
      summary: "No saved support history yet. Demo memory will appear as you use support.",
      preferences: [],
      updatedAt: new Date().toISOString(),
    },
    cases: [],
  };
}

export function summarizeCase(supportCase: SupportCase) {
  const customerMessages = supportCase.messages
    .filter((message) => message.role === "customer")
    .map((message) => message.content);

  return customerMessages.length
    ? customerMessages.slice(-3).join(" ")
    : supportCase.summary;
}
