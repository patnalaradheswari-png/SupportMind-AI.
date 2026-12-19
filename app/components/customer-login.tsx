"use client";

import { useEffect, useRef, useState, type FormEvent, type ClipboardEvent, type KeyboardEvent } from "react";
import { DEMO_OTP, normalizePhone } from "./portal-storage";

type CustomerLoginProps = {
  onAuthenticated: (phone: string) => void;
  onCancel: () => void;
  storageError?: string;
};

export default function CustomerLogin({
  onAuthenticated,
  onCancel,
  storageError,
}: CustomerLoginProps) {
  const [stage, setStage] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [countdown, setCountdown] = useState(30);
  const [verifying, setVerifying] = useState(false);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (stage !== "otp" || countdown <= 0) return;
    const timer = window.setTimeout(() => setCountdown((current) => current - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown, stage]);

  function submitPhone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedPhone = normalizePhone(phone);
    if (normalizedPhone.length < 7 || normalizedPhone.length > 15) {
      setError("Enter a valid mobile number with 7–15 digits.");
      return;
    }

    setPhone(normalizedPhone);
    setDigits(["", "", "", "", "", ""]);
    setError("");
    setNotice("");
    setCountdown(30);
    setStage("otp");
    window.setTimeout(() => inputRefs.current[0]?.focus(), 0);
  }

  function updateDigit(index: number, value: string) {
    const numericValue = value.replace(/\D/g, "");
    if (!numericValue) {
      setDigits((current) => current.map((digit, position) => position === index ? "" : digit));
      setError("");
      return;
    }

    if (numericValue.length > 1) {
      const pastedDigits = numericValue.slice(0, 6).split("");
      setDigits((current) => current.map((digit, position) => pastedDigits[position] ?? digit));
      setError("");
      inputRefs.current[Math.min(pastedDigits.length, 5)]?.focus();
      return;
    }

    setDigits((current) => current.map((digit, position) => position === index ? numericValue : digit));
    setError("");
    if (index < 5) inputRefs.current[index + 1]?.focus();
  }

  function handleOtpPaste(event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    const pastedDigits = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pastedDigits) updateDigit(0, pastedDigits);
  }

  function handleOtpKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
    if (event.key === "ArrowLeft" && index > 0) inputRefs.current[index - 1]?.focus();
    if (event.key === "ArrowRight" && index < 5) inputRefs.current[index + 1]?.focus();
  }

  function submitOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = digits.join("");
    if (code.length !== 6) {
      setError("Enter all six digits to continue.");
      return;
    }
    if (code !== DEMO_OTP) {
      setError("That code didn't match. Use the demo code shown below.");
      return;
    }

    setVerifying(true);
    setError("");
    window.setTimeout(() => onAuthenticated(phone), 350);
  }

  function resendOtp() {
    setCountdown(30);
    setDigits(["", "", "", "", "", ""]);
    setNotice("Demo code reset. No text message was sent.");
    setError("");
    inputRefs.current[0]?.focus();
  }

  return (
    <main className="min-h-[calc(100vh-72px)] bg-[#f3f7fb] px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto grid min-h-[620px] max-w-[1050px] overflow-hidden rounded-[28px] border border-[#e4ebf2] bg-white shadow-[0_24px_70px_rgba(27,62,91,0.08)] lg:grid-cols-[0.95fr_1.05fr]">
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#123b70] p-10 text-white lg:flex">
          <div className="pointer-events-none absolute -right-36 -top-32 size-[440px] rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-12 -top-8 size-[310px] rounded-full border border-white/10" />
          <div className="relative">
            <span className="inline-flex size-12 items-center justify-center rounded-[16px] bg-white/10 text-[#a6e3dc]">
              <SupportMindMark />
            </span>
            <p className="mt-9 text-[11px] font-semibold tracking-[0.18em] text-[#9bd6d1]">SUPPORTMIND AI · DEMO</p>
            <h1 className="mt-4 max-w-[360px] text-[38px] font-semibold leading-[1.13] tracking-[-0.05em]">
              A better way to get the help you need.
            </h1>
            <p className="mt-4 max-w-[360px] text-[14px] leading-6 text-blue-100/75">
              Pick up where you left off. Your demo support history and preferences stay together on this device.
            </p>
          </div>
          <div className="relative rounded-[18px] border border-white/10 bg-white/[0.08] p-5">
            <p className="text-[11px] font-medium text-[#c5e1e2]">RETURNING CUSTOMER DEMO</p>
            <p className="mt-2 text-[14px] font-semibold">555-010-1000</p>
            <p className="mt-1 text-[11px] text-blue-100/70">Sign in with this number to preview saved tickets and memory.</p>
          </div>
        </aside>

        <section className="flex flex-col justify-center px-6 py-8 sm:px-10 lg:px-[68px]">
          <button
            className="mb-9 inline-flex w-fit items-center gap-2 text-[11px] font-medium text-[#65768a] transition hover:text-[#173f72]"
            onClick={onCancel}
            type="button"
          >
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" className="size-4" aria-hidden="true">
              <path d="M12.5 4 6.5 10l6 6" />
            </svg>
            Back to help center
          </button>

          <div className="mb-7 flex size-12 items-center justify-center rounded-[16px] bg-[#e8f3fb] text-[#1d5e9d] lg:hidden">
            <SupportMindMark />
          </div>

          {stage === "phone" ? (
            <>
              <p className="text-[10px] font-semibold tracking-[0.16em] text-[#358c91]">CUSTOMER SIGN IN</p>
              <h2 className="mt-2 text-[30px] font-semibold tracking-[-0.05em] text-[#183650]">Welcome back</h2>
              <p className="mt-2 max-w-[360px] text-[13px] leading-5 text-[#718397]">
                Sign in with your mobile number to see your past support cases and continue a conversation.
              </p>
              <form className="mt-7" onSubmit={submitPhone}>
                <label className="text-[11px] font-semibold text-[#3b5064]" htmlFor="portal-phone">Mobile number</label>
                <div className="mt-2 flex h-[50px] overflow-hidden rounded-[11px] border border-[#dce5ed] transition focus-within:border-[#4c98a2] focus-within:ring-4 focus-within:ring-[#e5f3f4]">
                  <span className="flex items-center border-r border-[#e5ebf0] bg-[#f8fafc] px-3 text-[12px] font-medium text-[#65778a]">+ /</span>
                  <input
                    autoComplete="tel"
                    className="min-w-0 flex-1 px-3 text-[13px] text-[#183650] outline-none placeholder:text-[#a0adba]"
                    id="portal-phone"
                    inputMode="tel"
                    onChange={(event) => {
                      setPhone(event.target.value);
                      setError("");
                    }}
                    placeholder="Enter your number"
                    required
                    type="tel"
                    value={phone}
                  />
                </div>
                {error && <p className="mt-2 text-[11px] text-[#b54550]" role="alert">{error}</p>}
                {storageError && (
                  <p className="mt-3 rounded-[10px] border border-[#f1d0ca] bg-[#fff7f5] px-3 py-2 text-[10px] leading-4 text-[#9d4c43]" role="alert">
                    Saved demo history could not be loaded: {storageError} Existing browser data was not replaced.
                  </p>
                )}
                <button className="mt-5 h-12 w-full rounded-[11px] bg-[#176ba0] text-[12px] font-semibold text-white shadow-[0_8px_18px_rgba(23,107,160,0.18)] transition hover:bg-[#135d8c]" type="submit">
                  Continue with phone
                </button>
              </form>
              <div className="mt-5 flex items-start gap-2 rounded-[10px] bg-[#f1f7fa] px-3.5 py-3 text-[10px] leading-[1.6] text-[#6e8292]">
                <InfoMark />
                <span>Demo sign-in only. No SMS is sent, and your number stays in this browser.</span>
              </div>
            </>
          ) : (
            <>
              <p className="text-[10px] font-semibold tracking-[0.16em] text-[#358c91]">MOBILE VERIFICATION</p>
              <h2 className="mt-2 text-[30px] font-semibold tracking-[-0.05em] text-[#183650]">Check your phone</h2>
              <p className="mt-2 text-[13px] leading-5 text-[#718397]">
                Enter the six-digit demo code for <span className="font-semibold text-[#425c73]">{phone}</span>.
              </p>

              <form className="mt-7" onSubmit={submitOtp}>
                <label className="sr-only" htmlFor="otp-digit-0">Six-digit verification code</label>
                <div className="flex justify-between gap-2 sm:gap-3" onPaste={handleOtpPaste}>
                  {digits.map((digit, index) => (
                    <input
                      aria-label={`OTP digit ${index + 1}`}
                      autoComplete={index === 0 ? "one-time-code" : "off"}
                      className="h-[54px] min-w-0 flex-1 rounded-[11px] border border-[#dce5ed] bg-white text-center font-mono text-[20px] font-semibold text-[#173c5b] outline-none transition focus:border-[#4c98a2] focus:ring-4 focus:ring-[#e5f3f4]"
                      id={`otp-digit-${index}`}
                      inputMode="numeric"
                      key={index}
                      maxLength={1}
                      onChange={(event) => updateDigit(index, event.target.value)}
                      onKeyDown={(event) => handleOtpKeyDown(index, event)}
                      ref={(element) => { inputRefs.current[index] = element; }}
                      value={digit}
                    />
                  ))}
                </div>

                <div className="mt-4 flex min-h-5 items-center justify-between gap-2 text-[10px]">
                  <span className="text-[#8291a0]">Didn&apos;t get a code?</span>
                  {countdown > 0 ? (
                    <span className="font-medium text-[#718397]">Resend in 00:{String(countdown).padStart(2, "0")}</span>
                  ) : (
                    <button className="font-semibold text-[#267893] hover:text-[#165d75]" onClick={resendOtp} type="button">
                      Resend demo code
                    </button>
                  )}
                </div>

                <div className="mt-4 rounded-[11px] border border-dashed border-[#b9dbe0] bg-[#f0f8f8] px-4 py-3 text-center">
                  <span className="block text-[9px] font-semibold tracking-[0.14em] text-[#6c8c91]">DEMO OTP · NOT SENT BY SMS</span>
                  <span className="mt-1 block font-mono text-[19px] font-semibold tracking-[0.28em] text-[#176d7a]">{DEMO_OTP}</span>
                </div>

                {notice && <p className="mt-3 text-[10px] text-[#267b66]" role="status">{notice}</p>}
                {error && <p className="mt-3 text-[11px] text-[#b54550]" role="alert">{error}</p>}
                <button
                  className="mt-5 h-12 w-full rounded-[11px] bg-[#176ba0] text-[12px] font-semibold text-white transition hover:bg-[#135d8c] disabled:cursor-wait disabled:opacity-70"
                  disabled={verifying}
                  type="submit"
                >
                  {verifying ? "Verifying demo code…" : "Verify and continue"}
                </button>
              </form>

              <button
                className="mt-4 w-full text-center text-[11px] font-medium text-[#698093] hover:text-[#286f91]"
                onClick={() => {
                  setStage("phone");
                  setDigits(["", "", "", "", "", ""]);
                  setError("");
                  setNotice("");
                }}
                type="button"
              >
                Change mobile number
              </button>
            </>
          )}
        </section>
      </div>
    </main>
  );
}

function SupportMindMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="size-6" aria-hidden="true">
      <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5 8 8 0 0 1-3.4-.8L4 20l1.8-4.2a8 8 0 0 1-.8-3.4A7.5 7.5 0 1 1 20 11.5Z" />
      <path d="M9 11.5h6" />
    </svg>
  );
}

function InfoMark() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="mt-0.5 size-3.5 shrink-0" aria-hidden="true">
      <circle cx="10" cy="10" r="7" />
      <path d="M10 9v4m0-7h.01" />
    </svg>
  );
}
