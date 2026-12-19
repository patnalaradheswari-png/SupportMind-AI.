import type { SupportLanguage } from "./portal-types";

type SupportContextMessage = {
  sender: "customer" | "support";
  text: string;
};

export type SupportTopic = "payment" | "delivery" | "return" | "product" | "account";

function detectTopic(text: string): SupportTopic | null {
  if (/payment|billing|card|charge|declin|failed|failure|checkout|transaction|చెల్లింపు|పేమెంట్|డబ్బు|भुगतान|पेमेंट|पैसे|ಪಾವತಿ|ಪೇಮೆಂಟ್|கட்டணம்|பேமெண்ட்/.test(text)) {
    return "payment";
  }
  if (/order|delivery|track|package|shipping|delayed|late|parcel|ఆర్డర్|డెలివరీ|పార్సెల్|రవాణా|ऑर्डर|डिलीवरी|पार्सल|शिपिंग|ಆರ್ಡರ್|ವಿತರಣೆ|ಪಾರ್ಸೆಲ್|ಶಿಪ್ಪಿಂಗ್|ஆர்டர்|டெலிவரி|பார்சல்|ஷிப்பிங்/.test(text)) {
    return "delivery";
  }
  if (/return|refund|exchange|రిటర్న్|వాపసు|రిఫండ్|वापसी|रिटर्न|रिफंड|ಹಿಂತಿರುಗಿ|ರಿಟರ್ನ್|ಮರುಪಾವತಿ|திரும்ப|ரிட்டர்ன்|ரீஃபண்ட்/.test(text)) {
    return "return";
  }
  if (/product|setup|install|troubleshoot|speaker|device|ఉత్పత్తి|స్పీకర్|సెటప్|పరికరం|उत्पाद|सेटअप|स्पीकर|डिवाइस|ಉತ್ಪನ್ನ|ಸೆಟಪ್|ಸ್ಪೀಕರ್|ಸಾಧನ|தயாரிப்பு|அமைப்பு|ஸ்பீக்கர்|சாதனம்/.test(text)) {
    return "product";
  }
  if (/account|profile|password|sign in|login|ఖాతా|పాస్‌వర్డ్|లాగిన్|खाता|पासवर्ड|लॉगिन|ಖಾತೆ|ಪಾಸ್‌ವರ್ಡ್|ಲಾಗಿನ್|கணக்கு|கடவுச்சொல்|லாகின்/.test(text)) {
    return "account";
  }
  return null;
}

const translatedReplies: Record<
  Exclude<SupportLanguage, "en">,
  Record<SupportTopic | "unknown", string>
> = {
  te: {
    payment: "డెమో సూచన: చెల్లింపు సమస్య కోసం, బిల్లింగ్ వివరాలు మీ చెల్లింపు పద్ధతితో సరిపోతున్నాయో చూడండి. గుర్తు తెలియని ఛార్జీ ఉంటే మీ బ్యాంకును సంప్రదించండి. ఈ డెమో లైవ్ చెల్లింపు వివరాలను చూడలేను.",
    delivery: "డెమో సూచన: మీ షిప్పింగ్ నిర్ధారణలోని ట్రాకింగ్ లింక్‌ను తెరిచి, తాజా క్యారియర్ అప్‌డేట్ మరియు అంచనా డెలివరీ తేదీని చూడండి. ఈ డెమో లైవ్ ఆర్డర్ లేదా షిప్‌మెంట్ వివరాలను చూడలేను.",
    return: "డెమో సూచన: విక్రేత రిటర్న్ గడువు మరియు వస్తువు నిబంధనలను చూసి, రిటర్న్ సూచనలను అనుసరించండి. రీఫండ్ స్థితిని ఈ డెమో చూడలేను.",
    product: "డెమో సూచన: ఉత్పత్తి త్వరిత ప్రారంభ మార్గదర్శిని చూడండి; అది ఛార్జ్ అయిందో లేదా సరిగ్గా కనెక్ట్ అయిందో నిర్ధారించండి. మోడల్ మరియు మీరు ప్రయత్నించిన విషయాలు చెబితే తదుపరి దశను సూచిస్తాను.",
    account: "డెమో సూచన: సైన్-ఇన్ పేజీలో ఖాతా పునరుద్ధరణ ఎంపికను ఉపయోగించండి. ఈ డెమో మీ ఖాతా వివరాలను చూడలేను లేదా మార్చలేను.",
    unknown: "ఈ డెమోలో మీ ప్రశ్నను నిర్దిష్ట అంశంతో సరిపోల్చలేకపోయాను. ఇది ఆర్డర్, చెల్లింపు, రిటర్న్, ఖాతా లేదా ఉత్పత్తి గురించి కాదో చెప్పండి.",
  },
  hi: {
    payment: "डेमो सुझाव: भुगतान समस्या के लिए जाँचें कि बिलिंग जानकारी आपके भुगतान तरीके से मेल खाती है। अनजान शुल्क दिखे तो अपने बैंक से संपर्क करें। यह डेमो लाइव भुगतान जानकारी नहीं देख सकता।",
    delivery: "डेमो सुझाव: शिपिंग पुष्टि में दिया ट्रैकिंग लिंक खोलें और वाहक का नया अपडेट तथा अनुमानित डिलीवरी तारीख देखें। यह डेमो लाइव ऑर्डर या शिपमेंट की स्थिति नहीं देख सकता।",
    return: "डेमो सुझाव: विक्रेता की वापसी अवधि और वस्तु की शर्तें देखें, फिर वापसी के निर्देशों का पालन करें। यह डेमो रिफंड की स्थिति नहीं देख सकता।",
    product: "डेमो सुझाव: उत्पाद की त्वरित शुरुआत गाइड देखें और पुष्टि करें कि वह चार्ज या सही तरीके से कनेक्ट है। मॉडल और आपके आज़माए कदम बताएँ, तो मैं अगला सुझाव दूँगा।",
    account: "डेमो सुझाव: साइन-इन पेज पर खाता पुनर्प्राप्ति विकल्प का उपयोग करें। यह डेमो आपके खाते की जानकारी नहीं देख या बदल सकता।",
    unknown: "इस डेमो में मैं आपके सवाल को किसी खास विषय से नहीं जोड़ पाया। बताएँ कि यह ऑर्डर, भुगतान, वापसी, खाता या उत्पाद के बारे में है।",
  },
  kn: {
    payment: "ಡೆಮೋ ಸಲಹೆ: ಪಾವತಿ ಸಮಸ್ಯೆಗೆ, ಬಿಲ್ಲಿಂಗ್ ವಿವರಗಳು ನಿಮ್ಮ ಪಾವತಿ ವಿಧಾನಕ್ಕೆ ಹೊಂದಿಕೆಯಾಗುತ್ತವೆಯೇ ನೋಡಿ. ಪರಿಚಯವಿಲ್ಲದ ಶುಲ್ಕ ಕಂಡರೆ ನಿಮ್ಮ ಬ್ಯಾಂಕ್ ಅನ್ನು ಸಂಪರ್ಕಿಸಿ. ಈ ಡೆಮೋ ನೈಜ ಪಾವತಿ ಮಾಹಿತಿಯನ್ನು ನೋಡಲು ಸಾಧ್ಯವಿಲ್ಲ.",
    delivery: "ಡೆಮೋ ಸಲಹೆ: ಸಾಗಣೆ ದೃಢೀಕರಣದಲ್ಲಿರುವ ಟ್ರ್ಯಾಕಿಂಗ್ ಲಿಂಕ್ ತೆರೆಯಿರಿ ಮತ್ತು ವಾಹಕದ ಇತ್ತೀಚಿನ ಮಾಹಿತಿ ಹಾಗೂ ಅಂದಾಜು ವಿತರಣಾ ದಿನಾಂಕ ನೋಡಿ. ಈ ಡೆಮೋ ನೈಜ ಆರ್ಡರ್ ಅಥವಾ ಸಾಗಣೆ ಸ್ಥಿತಿಯನ್ನು ನೋಡಲು ಸಾಧ್ಯವಿಲ್ಲ.",
    return: "ಡೆಮೋ ಸಲಹೆ: ಮಾರಾಟಗಾರರ ಹಿಂತಿರುಗಿಸುವ ಅವಧಿ ಮತ್ತು ವಸ್ತುವಿನ ಷರತ್ತುಗಳನ್ನು ಪರಿಶೀಲಿಸಿ, ನಂತರ ಅವರ ಸೂಚನೆಗಳನ್ನು ಅನುಸರಿಸಿ. ಈ ಡೆಮೋ ಮರುಪಾವತಿ ಸ್ಥಿತಿಯನ್ನು ನೋಡಲು ಸಾಧ್ಯವಿಲ್ಲ.",
    product: "ಡೆಮೋ ಸಲಹೆ: ಉತ್ಪನ್ನದ ತ್ವರಿತ ಪ್ರಾರಂಭ ಮಾರ್ಗದರ್ಶಿ ನೋಡಿ; ಅದು ಚಾರ್ಜ್ ಆಗಿದೆಯೇ ಅಥವಾ ಸರಿಯಾಗಿ ಸಂಪರ್ಕಗೊಂಡಿದೆಯೇ ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ. ಮಾದರಿ ಮತ್ತು ನೀವು ಪ್ರಯತ್ನಿಸಿದ ಕ್ರಮಗಳನ್ನು ತಿಳಿಸಿದರೆ ಮುಂದಿನ ಹಂತ ಸೂಚಿಸುತ್ತೇನೆ.",
    account: "ಡೆಮೋ ಸಲಹೆ: ಸೈನ್-ಇನ್ ಪುಟದಲ್ಲಿರುವ ಖಾತೆ ಮರುಪಡೆಯುವಿಕೆ ಆಯ್ಕೆಯನ್ನು ಬಳಸಿ. ಈ ಡೆಮೋ ನಿಮ್ಮ ಖಾತೆಯ ವಿವರಗಳನ್ನು ನೋಡಲು ಅಥವಾ ಬದಲಾಯಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ.",
    unknown: "ಈ ಡೆಮೋದಲ್ಲಿ ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ನಿರ್ದಿಷ್ಟ ವಿಷಯಕ್ಕೆ ಹೊಂದಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಇದು ಆರ್ಡರ್, ಪಾವತಿ, ಹಿಂತಿರುಗಿಸುವಿಕೆ, ಖಾತೆ ಅಥವಾ ಉತ್ಪನ್ನದ ಬಗ್ಗೆ ಎಂದು ತಿಳಿಸಿ.",
  },
  ta: {
    payment: "டெமோ வழிகாட்டல்: கட்டணச் சிக்கலுக்கு, பில்லிங் விவரங்கள் உங்கள் கட்டண முறையுடன் பொருந்துகிறதா எனச் சரிபார்க்கவும். தெரியாத கட்டணம் இருந்தால் உங்கள் வங்கியைத் தொடர்புகொள்ளவும். இந்த டெமோ நேரடி கட்டணத் தகவலைப் பார்க்க முடியாது.",
    delivery: "டெமோ வழிகாட்டல்: அனுப்புதல் உறுதிப்படுத்தலில் உள்ள கண்காணிப்பு இணைப்பைத் திறந்து, போக்குவரத்து நிறுவனத்தின் சமீபத்திய புதுப்பிப்பையும் எதிர்பார்க்கப்படும் தேதியையும் பார்க்கவும். இந்த டெமோ நேரடி ஆர்டர் அல்லது அனுப்புதல் நிலையைப் பார்க்க முடியாது.",
    return: "டெமோ வழிகாட்டல்: விற்பனையாளரின் திருப்பி அனுப்பும் காலவரம்பையும் பொருள் நிபந்தனைகளையும் பார்த்து, வழிமுறைகளைப் பின்பற்றவும். இந்த டெமோ பணத்திருப்பி நிலையைப் பார்க்க முடியாது.",
    product: "டெமோ வழிகாட்டல்: தயாரிப்பின் விரைவு தொடக்க வழிகாட்டியைப் பார்த்து, அது சார்ஜ் செய்யப்பட்டுள்ளதா அல்லது சரியாக இணைக்கப்பட்டுள்ளதா என உறுதிப்படுத்தவும். மாதிரி மற்றும் நீங்கள் முயற்சித்தவற்றைச் சொன்னால் அடுத்த படியைப் பரிந்துரைக்கிறேன்.",
    account: "டெமோ வழிகாட்டல்: உள்நுழைவு பக்கத்தில் உள்ள கணக்கு மீட்பு விருப்பத்தைப் பயன்படுத்தவும். இந்த டெமோ உங்கள் கணக்கு விவரங்களைப் பார்க்கவோ மாற்றவோ முடியாது.",
    unknown: "இந்த டெமோவில் உங்கள் கேள்வியை ஒரு குறிப்பிட்ட தலைப்புடன் பொருத்த முடியவில்லை. இது ஆர்டர், கட்டணம், திருப்பி அனுப்புதல், கணக்கு அல்லது தயாரிப்பு பற்றியதா எனச் சொல்லுங்கள்.",
  },
};

const topicLabels: Record<SupportLanguage, Record<SupportTopic | "general", string>> = {
  en: { payment: "payment", delivery: "order or delivery", return: "return or refund", product: "product", account: "account", general: "general support" },
  te: { payment: "చెల్లింపు", delivery: "ఆర్డర్ లేదా డెలివరీ", return: "రిటర్న్ లేదా రీఫండ్", product: "ఉత్పత్తి", account: "ఖాతా", general: "సాధారణ సహాయం" },
  hi: { payment: "भुगतान", delivery: "ऑर्डर या डिलीवरी", return: "वापसी या रिफंड", product: "उत्पाद", account: "खाता", general: "सामान्य सहायता" },
  kn: { payment: "ಪಾವತಿ", delivery: "ಆರ್ಡರ್ ಅಥವಾ ವಿತರಣೆ", return: "ಹಿಂತಿರುಗಿಸುವಿಕೆ ಅಥವಾ ಮರುಪಾವತಿ", product: "ಉತ್ಪನ್ನ", account: "ಖಾತೆ", general: "ಸಾಮಾನ್ಯ ಸಹಾಯ" },
  ta: { payment: "கட்டணம்", delivery: "ஆர்டர் அல்லது டெலிவரி", return: "திருப்பி அனுப்புதல் அல்லது பணத்திருப்பி", product: "தயாரிப்பு", account: "கணக்கு", general: "பொதுவான உதவி" },
};

const agentContextTemplates: Record<SupportLanguage, (topic: string) => string> = {
  en: (topic) => `Customer needs help with ${topic}. This is a demo summary; review the original messages below.`,
  te: (topic) => `కస్టమర్‌కు ${topic} విషయంలో సహాయం కావాలి. ఇది డెమో సారాంశం; అసలు సందేశాలను క్రింద పరిశీలించండి.`,
  hi: (topic) => `ग्राहक को ${topic} के बारे में सहायता चाहिए। यह डेमो सारांश है; मूल संदेश नीचे देखें।`,
  kn: (topic) => `ಗ್ರಾಹಕರಿಗೆ ${topic} ಕುರಿತು ಸಹಾಯ ಬೇಕಾಗಿದೆ. ಇದು ಡೆಮೋ ಸಾರಾಂಶ; ಮೂಲ ಸಂದೇಶಗಳನ್ನು ಕೆಳಗೆ ನೋಡಿ.`,
  ta: (topic) => `வாடிக்கையாளருக்கு ${topic} தொடர்பாக உதவி தேவை. இது டெமோ சுருக்கம்; அசல் செய்திகளை கீழே பார்க்கவும்.`,
};

export function getDemoWelcome(language: SupportLanguage) {
  const greetings: Record<SupportLanguage, string> = {
    en: "Hi! You're connected with SupportMind. What can I help you with today?",
    te: "హాయ్! మీరు SupportMind‌తో కనెక్ట్ అయ్యారు. ఈ రోజు మీకు ఎలా సహాయం చేయగలను?",
    hi: "नमस्ते! आप SupportMind से जुड़ गए हैं। आज मैं आपकी कैसे मदद कर सकता हूँ?",
    kn: "ನಮಸ್ಕಾರ! ನೀವು SupportMind ಜೊತೆ ಸಂಪರ್ಕಗೊಂಡಿದ್ದೀರಿ. ಇಂದು ನಾನು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?",
    ta: "வணக்கம்! நீங்கள் SupportMind உடன் இணைக்கப்பட்டுள்ளீர்கள். இன்று நான் உங்களுக்கு எப்படி உதவலாம்?",
  };
  return greetings[language];
}

export function getDemoSupportReply(
  question: string,
  previousMessages: readonly SupportContextMessage[] = [],
  language: SupportLanguage = "en",
) {
  const normalizedQuestion = question.toLowerCase();
  const priorCustomerMessages = previousMessages
    .filter((message) => message.sender === "customer")
    .map((message) => message.text.toLowerCase());
  const topic =
    detectTopic(normalizedQuestion) ??
    [...priorCustomerMessages].reverse().map(detectTopic).find(Boolean);

  if (language !== "en") {
    return translatedReplies[language][topic ?? "unknown"];
  }

  if (topic === "payment") {
    if (/fail|declin|error|unsuccess|pending/.test(normalizedQuestion)) {
      return "Demo guidance for a failed payment: check that your billing details match your payment method and contact your bank or card provider to see whether they declined the attempt. If a charge is pending but no order was confirmed, avoid repeated checkout attempts and contact the seller with the transaction reference. This demo cannot check your payment status. Never share your full card number or security code here.";
    }
    return "Demo guidance for a payment question: review the payment method and billing details used at checkout. If you see a charge you do not recognize, contact your bank or card provider using the number on your card. This demo cannot access billing records, and you should not share full card details here.";
  }

  if (topic === "delivery") {
    if (/delay|late|overdue|not arrived|where is/.test(normalizedQuestion)) {
      return "Demo guidance for a delayed order: open the tracking link from your shipping confirmation and check the carrier's latest scan and estimated delivery date. If that date has passed, contact the seller or carrier with your order number. This demo cannot look up live shipment status.";
    }
    return "Demo guidance for an order: use the tracking link in your shipping confirmation to check the latest carrier scan and estimated delivery date. If tracking has not updated or the parcel is overdue, contact the seller or carrier with your order number. This demo cannot access live order records.";
  }

  if (topic === "return") {
    return "Demo guidance for a return or refund: check the seller's return window and condition requirements, then follow its return instructions and keep the tracking receipt. Refund timing depends on the seller and payment provider; this demo cannot view your order or refund status.";
  }

  if (topic === "product") {
    return "Demo guidance for product support: check the product's quick-start guide and confirm it is charged or connected as instructed. Tell me the product model and what you have already tried so I can narrow down the next troubleshooting step.";
  }

  if (topic === "account") {
    return "Demo guidance for account access: use the account recovery option on the sign-in screen and make sure you are using the email or mobile number registered to the account. This demo cannot access or change account details.";
  }

  return "I couldn't match that to a specific support topic in this demo. Tell me whether this is about an order, payment, return, account, or product, and I can show the relevant demo guidance.";
}

export function getDemoAgentContext(
  messages: readonly SupportContextMessage[],
  language: SupportLanguage,
) {
  const topic = [...messages]
    .reverse()
    .filter((message) => message.sender === "customer")
    .map((message) => detectTopic(message.text.toLowerCase()))
    .find((candidate) => candidate !== null);
  return agentContextTemplates[language](topicLabels[language][topic ?? "general"]);
}
