"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { submitInquiry, type InquiryState } from "@/app/(site)/contact/actions";
import { ArrowRight } from "../icons";

export default function ContactForm({ services, preselect }: { services: string[]; preselect?: string }) {
  const [state, action, pending] = useActionState<InquiryState, FormData>(submitInquiry, { status: "idle" });
  const [t, setT] = useState("");
  const alertRef = useRef<HTMLDivElement>(null);
  useEffect(() => setT(String(Date.now())), []);
  useEffect(() => { if (state.status !== "idle") alertRef.current?.focus(); }, [state]);

  if (state.status === "ok") {
    return (
      <div className="alert alert-ok" role="status" tabIndex={-1} ref={alertRef}>
        {state.message}
      </div>
    );
  }
  const v = state.values || {};
  const e = state.errors || {};
  const err = (k: string) => (e[k] ? { "aria-invalid": true as const, "aria-describedby": `${k}-err` } : {});
  const options = [...services, "Друго"];

  return (
    <form action={action} className="form" noValidate key={state.ts ?? 0}>
      {state.status === "error" && (
        <div className="alert alert-err" role="alert" tabIndex={-1} ref={alertRef}>{state.message}</div>
      )}
      <input type="hidden" name="t" value={t} />
      <div className="hp" aria-hidden="true">
        <label>Уебсайт<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div className="form-row">
        <div className="field">
          <label htmlFor="name">Име <span className="req">*</span></label>
          <input id="name" name="name" className="input" required maxLength={120} autoComplete="name" defaultValue={v.name} {...err("name")} />
          {e.name && <span id="name-err" className="field-error">{e.name}</span>}
        </div>
        <div className="field">
          <label htmlFor="email">Имейл <span className="req">*</span></label>
          <input id="email" name="email" type="email" className="input" required maxLength={200} autoComplete="email" defaultValue={v.email} {...err("email")} />
          {e.email && <span id="email-err" className="field-error">{e.email}</span>}
        </div>
      </div>
      <div className="form-row">
        <div className="field">
          <label htmlFor="phone">Телефон <span className="muted">(по избор)</span></label>
          <input id="phone" name="phone" type="tel" className="input" maxLength={40} autoComplete="tel" defaultValue={v.phone} {...err("phone")} />
          {e.phone && <span id="phone-err" className="field-error">{e.phone}</span>}
        </div>
        <div className="field">
          <label htmlFor="serviceType">Вид услуга <span className="req">*</span></label>
          <select id="serviceType" name="serviceType" className="select" required defaultValue={v.serviceType || preselect || ""} {...err("serviceType")}>
            <option value="" disabled>Изберете…</option>
            {options.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          {e.serviceType && <span id="serviceType-err" className="field-error">{e.serviceType}</span>}
        </div>
      </div>
      <div className="form-row">
        <div className="field">
          <label htmlFor="preferredDate">Предпочитана дата <span className="muted">(по избор)</span></label>
          <input id="preferredDate" name="preferredDate" type="date" className="input" defaultValue={v.preferredDate} />
        </div>
        <div className="field">
          <label htmlFor="location">Местоположение <span className="muted">(по избор)</span></label>
          <input id="location" name="location" className="input" maxLength={160} defaultValue={v.location} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="budget">Ориентировъчен бюджет <span className="muted">(по избор)</span></label>
        <input id="budget" name="budget" className="input" maxLength={80} defaultValue={v.budget} />
      </div>
      <div className="field">
        <label htmlFor="message">Съобщение <span className="req">*</span></label>
        <textarea id="message" name="message" className="textarea" required maxLength={5000} defaultValue={v.message} {...err("message")} />
        {e.message && <span id="message-err" className="field-error">{e.message}</span>}
      </div>
      <div className="field">
        <label className="checkbox">
          <input type="checkbox" name="privacy" required defaultChecked={v.privacy === "on"} {...err("privacy")} />
          <span>Запознат/а съм с <Link href="/privacy" target="_blank">политиката за поверителност</Link> и съм съгласен/на данните ми да бъдат използвани, за да получа отговор на запитването. <span className="req">*</span></span>
        </label>
        {e.privacy && <span id="privacy-err" className="field-error">{e.privacy}</span>}
      </div>
      <div>
        <button type="submit" className="btn btn-gold" disabled={pending || !t}>
          {pending ? "Изпращане…" : "Изпрати запитване"} <ArrowRight />
        </button>
      </div>
    </form>
  );
}
