import { useEffect, useState } from "react";
import { Link } from "wouter";
import { BellRing } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { tr } from "@/lib/verticals";
import { Empty, Hero, LoginPrompt, Shell, btnGhost, btnPrimary, card, formatDate } from "./directory/shared";

const toBytes = (value: string) => {
  const base64 = (value + "=".repeat((4 - (value.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  return Uint8Array.from(raw, c => c.charCodeAt(0));
};

export function NotificationsPage() {
  const auth = useAuth();
  const utils = trpc.useUtils();
  const inbox = trpc.account.inbox.useQuery(undefined, { enabled: auth.isAuthenticated, refetchInterval: 30_000 });
  const key = trpc.catalog.prayerPushPublicKey.useQuery();
  const markRead = trpc.account.markRead.useMutation({ onSuccess: () => { utils.account.inbox.invalidate(); utils.account.unreadCount.invalidate(); } });
  const register = trpc.account.registerPush.useMutation({ onError: e => toast.error(e.message) });
  const unregister = trpc.account.unregisterPush.useMutation();
  const [pushOn, setPushOn] = useState(false);
  const supported = typeof window !== "undefined" && "Notification" in window && "serviceWorker" in navigator && "PushManager" in window;

  useEffect(() => {
    if (!supported) return;
    navigator.serviceWorker.ready.then(r => r.pushManager.getSubscription()).then(s => setPushOn(Boolean(s) && Notification.permission === "granted")).catch(() => undefined);
  }, [supported]);

  const enable = async () => {
    try {
      if (await Notification.requestPermission() !== "granted") { toast.error("Autorisation refusée par le navigateur."); return; }
      if (!key.data?.configured || !key.data.publicKey) { toast.error("Les notifications push ne sont pas encore configurées sur le serveur."); return; }
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(key.data.publicKey) });
      const json = subscription.toJSON();
      if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) throw new Error("Abonnement push incomplet");
      await register.mutateAsync({ endpoint: json.endpoint, p256dh: json.keys.p256dh, auth: json.keys.auth });
      setPushOn(true); toast.success("Notifications activées sur cet appareil.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Activation impossible"); }
  };
  const disable = async () => {
    const subscription = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
    if (subscription) { await unregister.mutateAsync({ endpoint: subscription.endpoint }).catch(() => undefined); await subscription.unsubscribe(); }
    setPushOn(false);
  };

  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={tr(["Notifications", "الإشعارات", "Notifications"], locale)} intro={tr(["Demandes reçues, validations, alertes emploi, louage et offres.", "الطلبات الواردة والمراجعات وتنبيهات الشغل واللواج والعروض.", "Requests received, approvals, job, louage and offer alerts."], locale)} back={{ href: "/compte", label: tr(["Mon compte", "حسابي", "My account"], locale) }} />
          {!auth.isAuthenticated && !auth.loading ? <LoginPrompt locale={locale} /> : (
            <>
              <section className={`${card} mt-8 flex flex-wrap items-center justify-between gap-3`}>
                <p className="flex items-center gap-2 font-bold"><BellRing size={18} />{tr(["Notifications sur cet appareil", "إشعارات هذا الجهاز", "Notifications on this device"], locale)}</p>
                {!supported ? <span className="text-sm text-slate-500">{tr(["Non pris en charge par ce navigateur.", "غير مدعوم في هذا المتصفح.", "Not supported by this browser."], locale)}</span>
                  : key.data && !key.data.configured ? <span className="text-sm text-slate-500">{tr(["Push non configuré sur le serveur : les notifications restent visibles ici.", "الإشعارات الفورية غير مفعّلة على الخادم: تبقى هنا.", "Push is not configured on the server: notifications stay here."], locale)}</span>
                  : pushOn ? <button className={btnGhost} onClick={disable}>{tr(["Désactiver", "إيقاف", "Turn off"], locale)}</button>
                  : <button className={btnPrimary} onClick={enable}>{tr(["Activer", "تفعيل", "Turn on"], locale)}</button>}
              </section>
              <div className="mt-6 flex items-center justify-between"><h2 className="text-xl font-extrabold">{inbox.data?.unread ? `${inbox.data.unread} ${tr(["non lue(s)", "غير مقروءة", "unread"], locale)}` : tr(["Tout est lu", "الكل مقروء", "All read"], locale)}</h2>{!!inbox.data?.unread && <button className={btnGhost} onClick={() => markRead.mutate(undefined)}>{tr(["Tout marquer comme lu", "تحديد الكل كمقروء", "Mark all as read"], locale)}</button>}</div>
              <section className="mt-4 grid gap-3">
                {inbox.data?.items.map((n: any) => {
                  const body = <><strong>{n.title}</strong><span className="block text-sm text-slate-600">{n.message}</span><span className="text-xs text-slate-400">{formatDate(n.createdAt, locale)}</span></>;
                  return <div key={n.id} className={`${card} ${n.readAt ? "opacity-70" : "border-[#004e89]"}`}>{n.url ? <Link href={n.url} onClick={() => !n.readAt && markRead.mutate({ ids: [n.id] })} className="block">{body}</Link> : <div onClick={() => !n.readAt && markRead.mutate({ ids: [n.id] })}>{body}</div>}</div>;
                })}
              </section>
              {inbox.data?.available && !inbox.data.items.length && <Empty text={tr(["Aucune notification pour le moment.", "لا توجد إشعارات.", "No notifications yet."], locale)} />}
            </>
          )}
        </>
      )}
    </Shell>
  );
}

function TokenAction({ action }: { action: "confirm" | "unsubscribe" }) {
  const token = new URLSearchParams(window.location.search).get("token") ?? "";
  const confirm = trpc.account.confirmAlert.useMutation();
  const unsub = trpc.account.unsubscribe.useMutation();
  const mutation = action === "confirm" ? confirm : unsub;
  useEffect(() => { if (/^[a-f0-9]{48}$/.test(token)) mutation.mutate({ token }); }, [token]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Shell tone="green">
      {({ locale }) => (
        <>
          <Hero title={action === "confirm" ? tr(["Confirmation de l'alerte", "تأكيد التنبيه", "Alert confirmation"], locale) : tr(["Désabonnement", "إلغاء الاشتراك", "Unsubscribe"], locale)} />
          <div className={`${card} mx-auto mt-8 max-w-xl text-center`} role="status">
            {!/^[a-f0-9]{48}$/.test(token) || mutation.data?.ok === false ? <p className="font-bold text-rose-700">{tr(["Lien invalide ou déjà utilisé.", "الرابط غير صالح أو مستعمل.", "Invalid or already used link."], locale)}</p>
              : mutation.isPending || !mutation.data ? <p>…</p>
              : <p className="font-bold text-emerald-800">{action === "confirm" ? tr(["Alerte confirmée. Merci !", "تم تأكيد التنبيه. شكراً!", "Alert confirmed. Thank you!"], locale) : tr(["Vous êtes désabonné de cette alerte.", "تم إلغاء اشتراكك.", "You are unsubscribed."], locale)}</p>}
            <Link href="/" className={`${btnPrimary} mt-5`}>{tr(["Retour à l'accueil", "العودة للرئيسية", "Back home"], locale)}</Link>
          </div>
        </>
      )}
    </Shell>
  );
}
export const AlertConfirmPage = () => <TokenAction action="confirm" />;
export const AlertUnsubscribePage = () => <TokenAction action="unsubscribe" />;
