import { useState } from "react";
import { Dialog } from "./shared";
import { Send } from "lucide-react";
const responses = {
  English: [
    "I’m Nani, your offline demo guide. Ask about an appointment, reports or SOS.",
    "This app cannot send help. For a real emergency contact local emergency services immediately.",
    "Open Patient → Appointments to choose a hospital, doctor and time. Your token appears after booking.",
    "Open Patient → Medical history for lab reports and past cases. Prescriptions and invoices are in E-hospital.",
    "I can explain the app, but cannot assess symptoms. Ask a qualified professional about your health.",
  ],
  हिन्दी: [
    "नमस्ते! अपॉइंटमेंट, रिपोर्ट या SOS के बारे में पूछें।",
    "यह डेमो मदद नहीं भेज सकता। वास्तविक आपात स्थिति में तुरंत स्थानीय आपात सेवा से संपर्क करें।",
    "Patient → Appointments में अस्पताल, डॉक्टर और समय चुनें।",
    "Patient → Medical history में रिपोर्ट देखें।",
    "मैं इलाज नहीं बता सकती। स्वास्थ्य के लिए डॉक्टर से संपर्क करें।",
  ],
  मराठी: [
    "नमस्कार! भेट, अहवाल किंवा SOS विषयी विचारा.",
    "हे प्रात्यक्षिक मदत पाठवू शकत नाही. आपत्कालीन परिस्थितीत स्थानिक आपत्कालीन सेवेशी त्वरित संपर्क करा.",
    "Patient → Appointments मध्ये रुग्णालय, डॉक्टर आणि वेळ निवडा.",
    "Patient → Medical history मध्ये अहवाल पहा.",
    "मी वैद्यकीय सल्ला देऊ शकत नाही. डॉक्टरांशी संपर्क साधा.",
  ],
};
export default function Chat({
  close,
  sos,
}: {
  close: () => void;
  sos: () => void;
}) {
  const [language, set] = useState<keyof typeof responses>("English");
  const [q, ask] = useState(""),
    [log, save] = useState<{ text: string; index: number }[]>([]);
  const r = responses[language];
  function answer(text: string) {
    if (!text.trim()) return;
    const index =
      /sos|chest|stroke|breath|bleed|unconscious|emergency|heart attack|chok|seizure|burn|accident|छात|सांस|श्वास|रक्त|बेहोश|आपात|अपघात|श्वसन|स्ट्रोक|साँस|बेशुद्ध/i.test(
        text,
      )
        ? 1
        : /appoint|book|token|भेट|अपॉइंटमेंट/i.test(text)
          ? 2
          : /record|report|रिपोर्ट|अहवाल/i.test(text)
            ? 3
            : 4;
    save([{ text, index }, ...log]);
    ask("");
  }
  return (
    <Dialog title="Ask Nani" close={close}>
      <select
        aria-label="Language"
        value={language}
        onChange={(e) => set(e.target.value as keyof typeof responses)}
      >
        {Object.keys(responses).map((k) => (
          <option key={k}>{k}</option>
        ))}
      </select>
      <p>{r[0]}</p>
      <div className="actions">
        {["Booking", "Reports", "SOS"].map((q) => (
          <button key={q} onClick={() => answer(q)}>
            {q}
          </button>
        ))}
      </div>
      <form
        className="line"
        onSubmit={(e) => {
          e.preventDefault();
          answer(q);
        }}
      >
        <input
          placeholder="Ask about LifeLink…"
          aria-label="Message"
          value={q}
          onChange={(e) => ask(e.target.value)}
        />
        <button className="primary" aria-label="Send">
          <Send />
        </button>
      </form>
      {log.map(({ text, index }, i) => (
        <article key={i}>
          <b>{text}</b>
          <p>{r[index]}</p>
          {index === 1 && (
            <button className="primary" onClick={sos}>
              Open SOS simulation
            </button>
          )}
        </article>
      ))}
    </Dialog>
  );
}
