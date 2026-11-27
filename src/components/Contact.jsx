import React, { useState } from "react";
import { ArrowDown, ArrowUpRight, Check, Copy } from "lucide-react";
import { Reveal, SplitText } from "./motion";
import { useDhakaTime } from "../lib/useDhakaTime";
import "../styles/contact.css";

const EMAIL = "rifat.lions.002@gmail.com";
const LINKS = [
  { label: "+880 1701-004480", href: "tel:+8801701004480" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/abdullah-al-rifat-fin/", out: true },
  { label: "GitHub", href: "https://github.com/rifff-fin", out: true },
  { label: "Facebook", href: "https://www.facebook.com/riff.fin.fin", out: true },
  { label: "Instagram", href: "https://www.instagram.com/coca_cola_0_0_0_0/", out: true },
];

/** The last stop: the e-mail address large, a line of other ways in, the CV, and a short form. */
export default function Contact() {
  const time = useDhakaTime();
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [status, setStatus] = useState("");
  const [copied, setCopied] = useState(false);
  const sending = status === "Sending...";

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${EMAIL}`;
    }
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (sending) return;
    setStatus("Sending...");
    const formData = new FormData(event.target);
    formData.append("access_key", "e6102dce-b54a-4724-89d8-ce255e3a1de8");
    formData.append("subject", "Portfolio: a new message");
    try {
      const response = await fetch("https://api.web3forms.com/submit", { method: "POST", body: formData });
      const result = await response.json();
      if (!result.success) throw new Error(result.message);
      setStatus("Message sent. Thank you!");
      setForm({ name: "", email: "", message: "" });
    } catch {
      setStatus("Something went wrong. Please e-mail me directly.");
    }
  };

  return (
    <div className="ct">
      <div className="ct__main">
        <SplitText text="Let's build something *together.*" className="contact-title" />

        <Reveal className="ct__mail" delay={0.1}>
          <a href={`mailto:${EMAIL}`}>
            {EMAIL} <ArrowUpRight size={26} strokeWidth={1.5} aria-hidden="true" />
          </a>
          <button type="button" onClick={copy} aria-label="Copy the e-mail address">
            {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </Reveal>

        <Reveal as="ul" className="ct__links" delay={0.16}>
          {LINKS.map((l) => (
            <li key={l.label}>
              <a href={l.href} {...(l.out ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                {l.label}
              </a>
            </li>
          ))}
          <li>
            <a href="/Abdullah-Al-Rifat-CV.pdf" download className="is-cv">
              Download CV <ArrowDown size={13} aria-hidden="true" />
            </a>
          </li>
        </Reveal>

        <Reveal as="p" className="ct__where" delay={0.2}>
          <i aria-hidden="true" /> Available full-time from January 2027 · Dhaka, {time} GMT+6
        </Reveal>
      </div>

      <Reveal className="ct__form" delay={0.12}>
        <form onSubmit={onSubmit}>
          <label>
            <span>Name</span>
            <input name="name" value={form.name} onChange={onChange} autoComplete="name" required />
          </label>
          <label>
            <span>E-mail</span>
            <input name="email" type="email" value={form.email} onChange={onChange} autoComplete="email" required />
          </label>
          <label>
            <span>Message</span>
            <textarea name="message" rows="4" value={form.message} onChange={onChange} required />
          </label>
          <div className="ct__send">
            <button type="submit" className="btn" disabled={sending}>
              {sending ? "Sending..." : "Send message"} <ArrowUpRight size={16} aria-hidden="true" />
            </button>
            <p role="status">{sending ? "" : status}</p>
          </div>
        </form>
      </Reveal>
    </div>
  );
}
