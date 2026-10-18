import React, { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Reveal, SplitText } from "./motion";
import "../styles/contact.css";

const EMAIL = "rifat.lions.002@gmail.com";
const PHONE = { display: "01701004480", href: "tel:+8801701004480" };
const SOCIALS = [
  { label: "LinkedIn", href: "https://www.linkedin.com/in/abdullah-al-rifat-fin/" },
  { label: "GitHub", href: "https://github.com/rifff-fin" },
  { label: "Facebook", href: "https://www.facebook.com/riff.fin.fin" },
  { label: "Instagram", href: "https://www.instagram.com/coca_cola_0_0_0_0/" },
];

/** Contact as the page's closing statement: a two-voice line, the email large, a quiet form. */
export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [status, setStatus] = useState("");

  const onChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (status === "Sending...") return;
    setStatus("Sending...");

    const formData = new FormData(event.target);
    formData.append("access_key", "e6102dce-b54a-4724-89d8-ce255e3a1de8");

    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        body: formData,
      });
      const result = await response.json();
      if (!result.success) throw new Error(result.message);
      setStatus("Message sent!");
      setForm({ name: "", email: "", message: "" });
    } catch {
      setStatus("Something went wrong. Please email me directly.");
    }
  };

  return (
    <div className="contact-section">
      <div className="contact-intro">
        <SplitText text="Let's build something *together.*" className="contact-title" />
        <Reveal as="p" className="contact-note" delay={0.1}>
          Send me a little note, I will get back to you.
        </Reveal>

        <Reveal className="contact-direct" delay={0.16}>
          <a className="contact-email" href={`mailto:${EMAIL}`}>
            {EMAIL} <ArrowUpRight size={22} strokeWidth={1.5} />
          </a>
          <a className="contact-phone" href={PHONE.href}>
            {PHONE.display}
          </a>
        </Reveal>

        <Reveal as="ul" className="contact-socials" delay={0.22}>
          {SOCIALS.map((s) => (
            <li key={s.label}>
              <a href={s.href} target="_blank" rel="noopener noreferrer">
                {s.label} <ArrowUpRight size={13} />
              </a>
            </li>
          ))}
        </Reveal>
      </div>

      <Reveal className="contact-form-wrap" delay={0.12}>
        <form onSubmit={onSubmit} className="contact-form">
          <label className="field">
            <span>Name</span>
            <input name="name" value={form.name} onChange={onChange} autoComplete="name" required />
          </label>
          <label className="field">
            <span>Email</span>
            <input name="email" type="email" value={form.email} onChange={onChange} autoComplete="email" required />
          </label>
          <label className="field">
            <span>Message</span>
            <textarea name="message" rows="4" value={form.message} onChange={onChange} required />
          </label>

          <div className="contact-form__foot">
            <button type="submit" className="btn send-btn" disabled={status === "Sending..."}>
              Send message <ArrowUpRight size={16} />
            </button>
            <p className="status" role="status">
              {status}
            </p>
          </div>
        </form>
      </Reveal>
    </div>
  );
}
