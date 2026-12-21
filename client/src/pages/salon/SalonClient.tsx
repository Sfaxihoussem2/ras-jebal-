import { FormEvent, ReactNode, useEffect, useRef, useState } from "react";
import { Link, useLocation, useRoute } from "wouter";
import { Baby, Bell, MapPin, Star, Trash2 } from "lucide-react";
import { ticketLabel } from "@shared/salon";
import { useLocale } from "@/components/marketplace";
import { trpc } from "@/lib/trpc";
import type { Locale } from "@/lib/i18n";
import { T3, tr } from "@/lib/verticals";
import { Avatar, LanguageSelect, Notice, STATE_LABEL, ThemeButton, brandStyle, chime, enableSound, minutes, useSalonTheme, type Theme } from "./common";

type Brand = { title: string; slug: string; address: string; accent: string; theme: Theme; logo: string | null };

function Frame({ brand, state, children }: { brand?: Brand; state?: string; children: (locale: Locale) => ReactNode }) {
  const { locale, setLocale } = useLocale();
  const { theme, toggle } = useSalonTheme(brand?.theme);
  return (
    <div className="salon" data-theme={theme} dir={locale === "ar" ? "rtl" : "ltr"} style={brandStyle(brand?.accent ?? "#004e89", theme)}>
      <main className="mx-auto grid max-w-xl gap-5 px-4 py-5">
        <div className="flex items-center justify-between gap-2"><Link href="/beaute" className="text-sm font-bold s-accent">Ras Jebel Digital</Link><div className="flex gap-2"><LanguageSelect locale={locale} setLocale={setLocale} /><ThemeButton theme={theme} toggle={toggle} locale={locale} /></div></div>
        {brand && (
          <header className="flex items-center gap-4">
            <Avatar name={brand.title} photo={brand.logo} className="h-14 w-14 text-xl" />
            <div className="min-w-0 flex-1"><h1 className="text-2xl font-black leading-tight"><bdi>{brand.title}</bdi></h1>{brand.address && <p className="flex items-center gap-1 text-sm s-muted"><MapPin size={14} className="shrink-0" /><span><bdi>{brand.address}</bdi></span></p>}</div>
            {state && <span className="shrink-0 rounded-full border border-current px-3 py-1 text-xs font-bold s-accent">{tr(STATE_LABEL[state], locale)}</span>}
          </header>
        )}
        {children(locale)}
      </main>
    </div>
  );
}

/* ------------------------------ Prendre un ticket ------------------------------ */
type Child = { key: number; name: string; serviceId: number | null };

export function SalonJoin() {
  const [, params] = useRoute<{ slug: string }>("/beaute/:slug/file");
  const slug = params?.slug ?? "";
  const [, navigate] = useLocation();
  const page = trpc.salon.page.useQuery({ slug }, { enabled: Boolean(slug), refetchInterval: 10_000 });
  const favKey = `rj-salon-fav-${slug}`; const ticketKey = `rj-salon-ticket-${slug}`;
  const [barberId, setBarberId] = useState<number | null>(() => Number(localStorage.getItem(favKey)) || null);
  const [favourite, setFavourite] = useState(() => Boolean(localStorage.getItem(favKey)));
  const [serviceId, setServiceId] = useState<number | null>(null);
  const [children, setChildren] = useState<Child[]>([]);
  const saved = localStorage.getItem(ticketKey) ?? "";
  const existing = trpc.salon.ticket.useQuery({ token: saved }, { enabled: /^[a-f0-9]{32}$/.test(saved) });
  const join = trpc.salon.join.useMutation({ onSuccess: r => { localStorage.setItem(ticketKey, r.token); navigate(`/ticket/${r.token}`); }, onError: () => page.refetch() });

  const d = page.data;
  const barber = d?.barbers.find(b => b.id === barberId) ?? null;
  const service = d?.services.find(s => s.id === serviceId) ?? d?.services[0] ?? null;
  const hasTicket = existing.data && !existing.data.expired && existing.data.tickets.some(t => ["waiting", "called", "serving"].includes(t.status));

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    if (favourite && barber) localStorage.setItem(favKey, String(barber.id)); else localStorage.removeItem(favKey);
    join.mutate({ slug, barberId: barber?.id ?? null, phone: String(f.get("phone")), people: [{ name: String(f.get("name")), serviceId: service?.id ?? null, child: false }, ...children.map(c => ({ name: c.name, serviceId: c.serviceId ?? service?.id ?? null, child: true }))] });
  };

  return (
    <Frame brand={d} state={d?.state}>
      {locale => {
        if (page.isLoading) return <div className="h-64 animate-pulse rounded-2xl bg-current opacity-10" role="status" aria-label={tr(["Chargement", "تحميل", "Loading"], locale)} />;
        if (!d) return <Notice>{page.error?.data?.code === "NOT_FOUND" ? tr(["Salon introuvable.", "الصالون غير موجود.", "Salon not found."], locale) : tr(["Connexion impossible. Nouvel essai…", "تعذّر الاتصال. إعادة المحاولة…", "Cannot connect. Retrying…"], locale)}</Notice>;
        const closedText: Record<string, T3> = {
          closed: ["Le salon est fermé. Revenez pendant les horaires d'ouverture.", "الصالون مغلق. عد خلال أوقات العمل.", "The salon is closed. Come back during opening hours."],
          paused: ["La file est en pause. Réessayez dans un moment.", "الطابور متوقف مؤقتاً. حاول بعد قليل.", "The queue is paused. Try again shortly."],
          disabled: ["Ce salon n'utilise pas encore la file d'attente en ligne.", "هذا الصالون لا يستعمل الطابور الإلكتروني بعد.", "This salon does not use the online queue yet."],
        };
        return (
          <>
            {hasTicket && <Link href={`/ticket/${saved}`} className="s-primary">{tr(["Voir mon ticket en cours", "عرض تذكرتي الحالية", "View my current ticket"], locale)}</Link>}
            {d.state !== "open" ? <><Notice>{tr(closedText[d.state], locale)}</Notice><Link href={`/beaute/${slug}`} className="s-ghost">{tr(["Voir la fiche du salon", "صفحة الصالون", "Salon page"], locale)}</Link></> : (
              <form onSubmit={submit} className="grid gap-6">
                {d.welcome && <p className="s-card p-4 text-sm"><bdi>{d.welcome}</bdi></p>}
                <fieldset className="grid gap-2" role="radiogroup" aria-labelledby="barber-title">
                  <h2 id="barber-title" className="mb-1 text-lg font-extrabold">{tr(["Choisir un barbier", "اختر الحلاق", "Choose a barber"], locale)}</h2>
                  <button type="button" role="radio" aria-checked={!barber} className="s-choice" onClick={() => setBarberId(null)}><Avatar name="★" photo={null} /><span><strong className="block">{tr(["Sans préférence", "بدون تفضيل", "No preference"], locale)}</strong><small className="s-muted">{tr(["Le plus rapide", "الأسرع", "The quickest"], locale)} · {minutes(Math.min(...d.barbers.map(b => b.waitMin)), locale)}</small></span></button>
                  {d.barbers.map(b => (
                    <button key={b.id} type="button" role="radio" aria-checked={barber?.id === b.id} className="s-choice" onClick={() => setBarberId(b.id)}>
                      <Avatar name={b.name} photo={b.photo} />
                      <span className="min-w-0 flex-1"><strong className="block"><bdi>{b.name}</bdi></strong><small className="s-muted">{b.busy ? tr(["En coupe", "يحلق الآن", "Cutting"], locale) : tr(["Libre", "متاح", "Free"], locale)} · {b.waiting} {tr(["en attente", "في الانتظار", "waiting"], locale)}</small></span>
                      <strong>{minutes(b.waitMin, locale)}</strong>
                    </button>
                  ))}
                  {barber && <label className="mt-1 flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" className="h-5 w-5" checked={favourite} onChange={e => setFavourite(e.target.checked)} />{tr(["Garder ce barbier en favori", "احفظ هذا الحلاق كمفضّل", "Keep this barber as favourite"], locale)}</label>}
                </fieldset>

                {d.services.length > 0 && (
                  <fieldset className="grid gap-2" role="radiogroup" aria-labelledby="service-title">
                    <h2 id="service-title" className="mb-1 text-lg font-extrabold">{tr(["Choisir une prestation", "اختر الخدمة", "Choose a service"], locale)}</h2>
                    <div className="grid gap-2 sm:grid-cols-2">{d.services.map(s => <button key={s.id} type="button" role="radio" aria-checked={service?.id === s.id} className="s-choice justify-between" onClick={() => setServiceId(s.id)}><span><strong className="block"><bdi>{s.name}</bdi></strong><small className="s-muted">~{minutes(s.durationMin, locale)}</small></span>{s.priceLabel && <bdi className="text-sm font-bold">{s.priceLabel}</bdi>}</button>)}</div>
                  </fieldset>
                )}

                <div className="grid gap-4">
                  <label className="grid gap-1.5 font-bold">{tr(["Votre prénom", "اسمك", "Your first name"], locale)}<input name="name" required minLength={2} maxLength={80} autoComplete="given-name" className="s-input font-normal" /></label>
                  <label className="grid gap-1.5 font-bold">{tr(["Votre téléphone", "هاتفك", "Your phone"], locale)}<input name="phone" required type="tel" minLength={8} maxLength={30} autoComplete="tel" dir="ltr" placeholder="22 123 456" className="s-input font-normal" /><small className="font-normal s-muted">{tr(["Un seul ticket en cours par numéro. Visible uniquement par le salon.", "تذكرة واحدة لكل رقم. لا يراه إلا الصالون.", "One active ticket per number. Only the salon sees it."], locale)}</small></label>
                  {children.map((c, i) => (
                    <div key={c.key} className="s-card grid gap-2 p-3">
                      <div className="flex items-center justify-between"><strong className="flex items-center gap-2"><Baby size={18} />{tr(["Enfant", "طفل", "Child"], locale)} {i + 1}</strong><button type="button" className="s-ghost" aria-label={tr(["Retirer l'enfant", "حذف الطفل", "Remove child"], locale)} onClick={() => setChildren(l => l.filter(x => x.key !== c.key))}><Trash2 size={16} /></button></div>
                      <input required minLength={2} maxLength={80} aria-label={tr(["Prénom de l'enfant", "اسم الطفل", "Child's first name"], locale)} placeholder={tr(["Prénom de l'enfant", "اسم الطفل", "Child's first name"], locale)} className="s-input" value={c.name} onChange={e => setChildren(l => l.map(x => x.key === c.key ? { ...x, name: e.target.value } : x))} />
                      {d.services.length > 1 && <select aria-label={tr(["Prestation de l'enfant", "خدمة الطفل", "Child's service"], locale)} className="s-input" value={c.serviceId ?? service?.id ?? ""} onChange={e => setChildren(l => l.map(x => x.key === c.key ? { ...x, serviceId: Number(e.target.value) } : x))}>{d.services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>}
                    </div>
                  ))}
                  {children.length < 4 && <button type="button" className="s-ghost" onClick={() => setChildren(l => [...l, { key: Date.now(), name: "", serviceId: null }])}><Baby size={18} />{tr(["Ajouter un ticket enfant", "إضافة تذكرة طفل", "Add a child ticket"], locale)}</button>}
                </div>
                {join.error && <p role="alert" className="font-bold text-red-600">{join.error.message}</p>}
                <button className="s-primary" disabled={join.isPending}>{join.isPending ? "…" : tr(["Valider mon ticket", "تأكيد تذكرتي", "Get my ticket"], locale)}</button>
              </form>
            )}
          </>
        );
      }}
    </Frame>
  );
}

/* --------------------------------- Mon ticket --------------------------------- */
async function systemNotice(title: string, body: string) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  const registration = await navigator.serviceWorker?.getRegistration();
  await registration?.showNotification(title, { body, tag: "salon-ticket", icon: "/rj-digital-icon.svg", data: { url: location.pathname } });
}

export function SalonTicket() {
  const [, params] = useRoute<{ token: string }>("/ticket/:token");
  const token = params?.token ?? "";
  const valid = /^[a-f0-9]{32}$/.test(token);
  const query = trpc.salon.ticket.useQuery({ token }, { enabled: valid, refetchInterval: q => (q.state.data && (q.state.data.expired || q.state.data.tickets.every(t => ["done", "cancelled"].includes(t.status))) ? false : 6_000), refetchIntervalInBackground: true });
  const cancel = trpc.salon.cancel.useMutation({ onSettled: () => query.refetch() });
  const [alerts, setAlerts] = useState(false);
  const [reviewClosed, setReviewClosed] = useState(false);
  const seen = useRef<Map<number, string> | null>(null);
  const { locale: lang } = useLocale();
  const d = query.data;

  // Sonne à chaque nouvel appel (ou rappel) et quand le client devient le prochain.
  useEffect(() => {
    if (!d) return;
    const next = new Map(d.tickets.map(t => [t.id, t.status === "called" ? `called-${t.calledAt}` : t.status === "waiting" && t.ahead === 0 ? "next" : t.status]));
    const before = seen.current; seen.current = next;
    if (!before) return;
    for (const t of d.tickets) {
      const state = next.get(t.id)!;
      if (state === before.get(t.id) || !(state.startsWith("called") || state === "next")) continue;
      chime(); navigator.vibrate?.([300, 150, 300]);
      void systemNotice(d.title, state === "next" ? tr(["Vous êtes le prochain. Approchez-vous du salon.", "أنت التالي. اقترب من الصالون.", "You are next. Head to the salon."], lang) : tr([`C'est à ${t.name} ! ${t.barber} vous attend.`, `حان دور ${t.name}! ${t.barber} في انتظارك.`, `${t.name}, it's your turn! ${t.barber} is waiting.`], lang)).catch(() => undefined);
    }
  }, [d, lang]);

  const turnOn = async () => { await enableSound(); chime(); if (typeof Notification !== "undefined" && Notification.permission === "default") await Notification.requestPermission(); setAlerts(true); };
  const finished = d?.tickets.some(t => t.status === "done") && d.tickets.every(t => ["done", "no_show", "cancelled"].includes(t.status));

  return (
    <Frame brand={d ?? undefined}>
      {locale => {
        if (valid && query.isLoading) return <div className="h-64 animate-pulse rounded-2xl bg-current opacity-10" role="status" aria-label={tr(["Chargement", "تحميل", "Loading"], locale)} />;
        if (!d) return <Notice>{query.error ? tr(["Connexion perdue. Nouvel essai…", "انقطع الاتصال. إعادة المحاولة…", "Connection lost. Retrying…"], locale) : tr(["Ticket introuvable.", "التذكرة غير موجودة.", "Ticket not found."], locale)}</Notice>;
        const active = !d.expired && d.tickets.some(t => ["waiting", "called"].includes(t.status));
        return (
          <>
            {query.isRefetchError && <p role="alert" className="text-center text-sm font-bold text-red-600">{tr(["Connexion perdue : les informations peuvent être anciennes.", "انقطع الاتصال: قد تكون المعلومات قديمة.", "Connection lost: this may be out of date."], locale)}</p>}
            {active && !alerts && <button type="button" className="s-primary" onClick={() => void turnOn()}><Bell size={18} />{tr(["Me prévenir quand c'est mon tour", "نبّهني عندما يحين دوري", "Alert me when it's my turn"], locale)}</button>}
            {active && alerts && <p className="text-center text-sm s-muted" role="status">{tr(["Alerte activée. Gardez cette page ouverte.", "التنبيه مفعّل. اترك هذه الصفحة مفتوحة.", "Alert on. Keep this page open."], locale)}</p>}
            {d.tickets.map(t => {
              const called = t.status === "called" && !d.expired;
              const status: Record<string, T3> = {
                called: ["C'est votre tour !", "حان دورك!", "It's your turn!"], serving: ["En cours", "جارٍ الآن", "In progress"], done: ["Terminé, merci !", "انتهى، شكراً!", "All done, thank you!"],
                no_show: ["Vous avez été marqué absent. Adressez-vous au salon.", "سُجّلت غائباً. توجّه إلى الصالون.", "You were marked absent. Please ask the salon."], cancelled: ["Ticket annulé", "أُلغيت التذكرة", "Ticket cancelled"],
              };
              return (
                <article key={t.id} className="s-card overflow-hidden text-center" aria-live="polite">
                  <div className="grid gap-1 p-6" style={called ? { background: "var(--s-brand)", color: "var(--s-on-brand)" } : undefined}>
                    <p className="font-bold" dir="auto">{t.name}{t.child ? ` · ${tr(["enfant", "طفل", "child"], locale)}` : ""}</p>
                    <p className="text-7xl font-black" dir="ltr">N°{ticketLabel(t.number)}</p>
                    {d.expired ? <p className="font-bold">{tr(["Ce ticket n'est plus valable.", "انتهت صلاحية هذه التذكرة.", "This ticket has expired."], locale)}</p>
                      : t.status === "waiting" ? <><p className="text-3xl font-black s-accent">≈ {minutes(t.waitMin, locale)}</p><p>{t.ahead === 0 ? tr(["Vous êtes le prochain", "أنت التالي", "You are next"], locale) : tr([`${t.ahead} avant vous`, `${t.ahead} قبلك`, `${t.ahead} ahead of you`], locale)}</p></>
                      : <p className="text-xl font-extrabold">{tr(status[t.status], locale)}</p>}
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t p-4 text-start" style={{ borderColor: "var(--s-line)" }}>
                    <span className="flex items-center gap-3"><Avatar name={t.barber} photo={t.photo} /><span><strong className="block"><bdi>{t.barber}</bdi></strong><small className="s-muted"><bdi>{t.serviceName}</bdi></small></span></span>
                    {!d.expired && ["waiting", "called"].includes(t.status) && <button type="button" className="s-ghost" disabled={cancel.isPending} onClick={() => { if (confirm(tr(["Annuler ce ticket ?", "إلغاء هذه التذكرة؟", "Cancel this ticket?"], locale))) cancel.mutate({ token, id: t.id }); }}>{tr(["Annuler", "إلغاء", "Cancel"], locale)}</button>}
                  </div>
                </article>
              );
            })}
            {cancel.error && <p role="alert" className="font-bold text-red-600">{cancel.error.message}</p>}
            {finished && d.reviewUrl && !reviewClosed && (
              <section className="s-card grid gap-3 p-5 text-center"><h2 className="text-lg font-extrabold">{tr(["Satisfait de votre passage ?", "هل أعجبتك الخدمة؟", "Happy with your visit?"], locale)}</h2><a href={d.reviewUrl} target="_blank" rel="noreferrer" className="s-primary"><Star size={18} />{tr(["Laisser un avis Google", "اترك تقييماً على Google", "Leave a Google review"], locale)}</a><button type="button" className="text-sm font-bold s-muted" onClick={() => setReviewClosed(true)}>{tr(["Plus tard", "لاحقاً", "Later"], locale)}</button></section>
            )}
            {!active && <Link href={`/beaute/${d.slug}/file`} className="s-ghost">{tr(["Reprendre un ticket", "أخذ تذكرة جديدة", "Get another ticket"], locale)}</Link>}
          </>
        );
      }}
    </Frame>
  );
}
