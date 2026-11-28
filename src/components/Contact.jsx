import React, { useState } from "react";
import { ArrowDown, ArrowUpRight, Check, Copy } from "lucide-react";
import { Reveal, SplitText } from "./motion";
import { useDhakaTime } from "../lib/useDhakaTime";
import "../styles/contact.css";

const EMAIL = "rifat.lions.002@gmail.com";
const LINKS = [
  { label: "LinkedIn", href: "https://www.linkedin.com/in/abdullah-al-rifat-fin/" },
  { label: "GitHub", href: "https://github.com/rifff-fin" },
  { label: "Facebook", href: "https://www.facebook.com/riff.fin.fin" },
  { label: "Instagram", href: "https://www.instagram.com/coca_cola_0_0_0_0/" },
];
// what you might want to talk about: the work (as in the Projects band), or a job
const TOPICS = ["a website", "an online store", "inventory & POS", "an automation", "a full-time role", "something else"];

/** An input that sits in the sentence and grows with what is typed. */
function Blank({ value, placeholder, ...rest }) {
  return (
    <span className="ct-blank" data-value={value || placeholder}>
      <input value={value} placeholder={placeholder} size={1} {...rest} />
    </span>
  );
}

/**
 * The last stop. The form is one sentence you complete (your name, what about, where to
 * reply, and a few words if you like); under it, the e-mail address to copy, the other ways
 * in, and the CV.
 */
export default function Contact() {
  const time = useDhakaTime();
  const [form, setForm] = useState({ name: "", email: "", topic: TOPICS[0], message: "" });
  const [status, setStatus] = useState("");
  const [copied, setCopied] = useState(false);
  const sending = status === "Sending...";

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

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
    const data = new FormData();
    data.append("access_key", "e6102dce-b54a-4724-89d8-ce255e3a1de8");
    data.append("subject", `Portfolio: ${form.name} on ${form.topic}`);
    data.append("name", form.name);
    data.append("email", form.email);
    data.append("topic", form.topic);
    data.append("message", form.message || `(${form.name} would like to talk about ${form.topic}.)`);
    try {
      const response = await fetch("https://api.web3forms.com/submit", { method: "POST", body: data });
      const result = await response.json();
      if (!result.success) throw new Error(result.message);
      setStatus("Message sent. Thank you!");
      setForm({ name: "", email: "", topic: TOPICS[0], message: "" });
    } catch {
      setStatus("Something went wrong. Please e-mail me directly.");
    }
  };

  return (
    <div className="ct">
      <div className="ct__head">
        <SplitText text="Let's build something *together*" className="contact-title" />
        <p className="ct__where">
          <span>
            <i aria-hidden="true" /> Available full-time from January 2027
          </span>
          <span>
            Dhaka · <b>{time}</b> GMT+6
          </span>
        </p>
      </div>

      <Reveal as="form" className="ct-say" onSubmit={onSubmit} delay={0.08}>
        <p className="ct-say__line">
          Hi Rifat, I’m{" "}
          <Blank value={form.name} onChange={set("name")} placeholder="your name" aria-label="Your name" name="name" autoComplete="name" required />
          , and I’d like to talk about
        </p>
        <div className="ct-say__topics" role="radiogroup" aria-label="What about">
          {TOPICS.map((t) => (
            <label key={t} className={`ct-chip ${form.topic === t ? "is-on" : ""}`}>
              <input type="radio" name="topic" value={t} checked={form.topic === t} onChange={set("topic")} />
              {t}
            </label>
          ))}
        </div>
        <p className="ct-say__line">
          You can reach me at{" "}
          <Blank value={form.email} onChange={set("email")} placeholder="your e-mail" aria-label="Your e-mail" type="email" name="email" autoComplete="email" required />.
        </p>
        <textarea
          className="ct-say__more"
          rows={2}
          value={form.message}
          onChange={set("message")}
          placeholder="A few words about it, if you like…"
          aria-label="Your message (optional)"
          name="message"
        />
        <div className="ct-say__send">
          <button type="submit" className="btn" disabled={sending}>
            {sending ? "Sending..." : "Send"} <ArrowUpRight size={16} aria-hidden="true" />
          </button>
          <p role="status">{sending ? "" : status}</p>
        </div>
      </Reveal>

      <Reveal className="ct__else" delay={0.12}>
        <span className="ct__or">Or write to me</span>
        <div className="ct__mail">
          <a href={`mailto:${EMAIL}`}>
            {EMAIL} <ArrowUpRight size={22} strokeWidth={1.5} aria-hidden="true" />
          </a>
          <button type="button" onClick={copy} aria-label="Copy the e-mail address">
            {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <ul className="ct__links">
          <li>
            <a href="tel:+8801701004480">+880 1701-004480</a>
          </li>
          {LINKS.map((l) => (
            <li key={l.label}>
              <a href={l.href} target="_blank" rel="noopener noreferrer">
                {l.label}
              </a>
            </li>
          ))}
          <li>
            <a href="/Abdullah-Al-Rifat-CV.pdf" download className="is-cv">
              Download CV <ArrowDown size={13} aria-hidden="true" />
            </a>
          </li>
        </ul>
      </Reveal>
    </div>
  );
}
