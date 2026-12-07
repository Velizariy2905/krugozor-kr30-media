"use client";

import { useActionState } from "react";
import { login } from "./actions";

export default function LoginForm() {
  const [state, action, pending] = useActionState(login, {});
  return (
    <form action={action} className="form">
      {state.error && <div className="alert alert-err" role="alert">{state.error}</div>}
      <div className="field">
        <label htmlFor="email">Имейл</label>
        <input id="email" name="email" type="email" className="input" required autoComplete="username" defaultValue={state.email} key={state.email ?? "e"} />
      </div>
      <div className="field">
        <label htmlFor="password">Парола</label>
        <input id="password" name="password" type="password" className="input" required autoComplete="current-password" />
      </div>
      <button className="btn btn-gold" type="submit" disabled={pending}>{pending ? "Вход…" : "Вход"}</button>
    </form>
  );
}
