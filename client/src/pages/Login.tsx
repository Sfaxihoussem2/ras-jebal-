import { useState } from "react";
import { Link, useLocation } from "wouter";

type Mode = "login" | "register";

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>(() => window.location.pathname === "/inscription" ? "register" : "login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [, setLocation] = useLocation();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (mode === "register" && password !== confirmation) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(mode === "register" ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name, email, password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Une erreur est survenue.");
      const params = new URLSearchParams(window.location.search);
      const next = params.get("next") || "/compte";
      setLocation(next.startsWith("/") && !next.startsWith("//") ? next : "/compte");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Connexion impossible. Réessayez.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7faf7] px-4 py-12 text-[#0c1514]">
      <div className="mx-auto max-w-md">
        <Link href="/" className="mb-8 inline-flex font-bold text-[#004e89]">← Ras Jebel Digital</Link>
        <section className="rounded-3xl border border-[#dee2d6] bg-white p-7 shadow-sm sm:p-9">
          <p className="text-xs font-bold uppercase tracking-[.16em] text-[#ff6b35]">RAS JEBEL DIGITAL</p>
          <h1 className="mt-3 text-3xl font-extrabold">{mode === "login" ? "Connexion" : "Créer un compte"}</h1>
          <p className="mt-2 text-sm text-slate-600">Connectez-vous avec votre adresse e-mail et votre mot de passe.</p>
          <div className="mt-6 grid grid-cols-2 rounded-full bg-slate-100 p-1 text-sm font-bold">
            <button type="button" onClick={() => { setMode("login"); setError(""); }} className={`rounded-full py-2 ${mode === "login" ? "bg-white text-[#004e89] shadow-sm" : "text-slate-500"}`}>Connexion</button>
            <button type="button" onClick={() => { setMode("register"); setError(""); }} className={`rounded-full py-2 ${mode === "register" ? "bg-white text-[#004e89] shadow-sm" : "text-slate-500"}`}>Inscription</button>
          </div>
          <form onSubmit={submit} className="mt-6 grid gap-4">
            {mode === "register" && <label className="grid gap-1.5 text-sm font-bold">Nom complet<input required minLength={2} maxLength={160} autoComplete="name" value={name} onChange={e => setName(e.target.value)} className="h-11 rounded-lg border border-[#dee2d6] px-3 font-normal outline-none focus:border-[#004e89]" /></label>}
            <label className="grid gap-1.5 text-sm font-bold">Adresse e-mail<input required type="email" maxLength={320} autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} className="h-11 rounded-lg border border-[#dee2d6] px-3 font-normal outline-none focus:border-[#004e89]" /></label>
            <label className="grid gap-1.5 text-sm font-bold">Mot de passe<input required type="password" minLength={mode === "register" ? 10 : 1} maxLength={128} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={e => setPassword(e.target.value)} className="h-11 rounded-lg border border-[#dee2d6] px-3 font-normal outline-none focus:border-[#004e89]" />{mode === "register" && <span className="text-xs font-normal text-slate-500">10 caractères minimum.</span>}</label>
            {mode === "register" && <label className="grid gap-1.5 text-sm font-bold">Confirmer le mot de passe<input required type="password" minLength={10} maxLength={128} autoComplete="new-password" value={confirmation} onChange={e => setConfirmation(e.target.value)} className="h-11 rounded-lg border border-[#dee2d6] px-3 font-normal outline-none focus:border-[#004e89]" /></label>}
            {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <button disabled={busy} className="mt-2 h-12 rounded-full bg-[#004e89] px-5 font-bold text-white disabled:opacity-60">{busy ? "Veuillez patienter…" : mode === "login" ? "Se connecter" : "Créer mon compte"}</button>
          </form>
          <p className="mt-6 text-center text-xs text-slate-500">Authentification sécurisée par Ras Jebel Digital. Aucun compte Google requis.</p>
        </section>
      </div>
    </main>
  );
}
