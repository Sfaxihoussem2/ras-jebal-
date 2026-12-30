import { FormEvent, useState } from "react";
import { Link, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { tr } from "@/lib/verticals";
import { NdShell } from "@/nd/Layout";

/* Commande à emporter : panier depuis la carte, heure de retrait, envoyée au commerce comme demande. */
const field = "mt-1 w-full rounded-lg border border-[var(--nd-line)] px-3 py-2 text-[14px]";

export default function Takeaway() {
  const [, params] = useRoute<{ slug: string }>("/commerces/:slug/emporter"); const slug = params?.slug ?? "";
  const page = trpc.tables.page.useQuery({ slug }, { enabled: Boolean(slug), retry: false });
  const store = trpc.delivery.store.useQuery({ slug: page.data?.storeSlug ?? "" }, { enabled: Boolean(page.data?.storeSlug) });
  const [cart, setCart] = useState<Record<number, number>>({}); const [slot, setSlot] = useState(""); const [done, setDone] = useState("");
  const create = trpc.requests.create.useMutation({ onSuccess: r => setDone(r.reference) });
  const items = store.data?.items ?? []; const lines = items.filter(i => cart[i.id]);
  const total = lines.reduce((n, i) => n + Number(i.price) * cart[i.id], 0);
  const add = (id: number, n: number) => setCart(c => ({ ...c, [id]: Math.max(0, Math.min(20, (c[id] ?? 0) + n)) }));

  return (
    <NdShell>
      {({ locale }) => {
        const data = page.data;
        if (page.isLoading) return <div className="nd-container py-16"><div className="h-64 animate-pulse rounded-2xl bg-black/5" /></div>;
        if (!data?.config.takeaway) return <div className="nd-container py-16 text-center">{tr(["La commande à emporter n’est pas disponible.", "الطلب للأخذ غير متاح.", "Takeaway is not available."], locale)}</div>;
        const submit = (e: FormEvent<HTMLFormElement>) => {
          e.preventDefault(); const f = new FormData(e.currentTarget);
          const order = [...lines.map(i => `${cart[i.id]} × ${i.name}`), String(f.get("note") ?? "").trim()].filter(Boolean).join("\n");
          create.mutate({ kind: "takeaway", businessId: data.business.id, name: String(f.get("name")), phone: String(f.get("phone")), preferredDate: slot, message: order });
        };
        return (
          <div className="nd-container grid max-w-4xl gap-6 py-8 lg:grid-cols-[1fr_340px]">
            <div>
              <Link href={`/commerces/${slug}`} className="nd-link">← <bdi>{data.business.name}</bdi></Link>
              <h1 className="mb-4 mt-2 text-[28px] font-extrabold">{tr(["À emporter", "للأخذ", "Takeaway"], locale)}</h1>
              {items.map(i => <div key={i.id} className="nd-card mb-2 flex items-center justify-between gap-3 p-4"><div><strong><bdi>{i.name}</bdi></strong><p className="text-[13px] text-[#64748b]"><bdi dir="ltr">{Number(i.price).toFixed(3)} DT</bdi></p></div><span className="flex items-center gap-3"><button type="button" aria-label="-" onClick={() => add(i.id, -1)} className="size-8 rounded-full bg-[#f1f3f5] font-bold">−</button><b>{cart[i.id] ?? 0}</b><button type="button" aria-label="+" disabled={!i.available} onClick={() => add(i.id, 1)} className="size-8 rounded-full bg-[#0e5e6f] font-bold text-white disabled:opacity-40">+</button></span></div>)}
              {!items.length && <p className="text-[14px] text-[#64748b]">{tr(["Pas encore de carte en ligne : écrivez votre commande.", "لا توجد قائمة بعد: اكتب طلبك.", "No online menu yet: write your order."], locale)}</p>}
            </div>
            {done ? <div className="nd-card h-fit p-5" role="status"><strong>{tr(["Commande envoyée. Le commerce vous contacte pour confirmer.", "تمّ إرسال الطلب. المحل باش يتّصل بيك للتأكيد.", "Order sent. The business will contact you to confirm."], locale)}</strong><p><bdi dir="ltr">{done}</bdi></p></div> : (
              <form onSubmit={submit} className="nd-card grid h-fit gap-3 p-5">
                <p className="text-[13px] font-bold">{tr(["Heure de retrait", "وقت الاستلام", "Pickup time"], locale)}</p>
                <div className="flex flex-wrap gap-2">{data.config.pickupSlots.split(",").map(t => <button key={t} type="button" aria-pressed={slot === t} onClick={() => setSlot(t)} className="rounded-lg border border-[var(--nd-line)] px-3 py-1.5 text-[13px] font-bold aria-pressed:bg-[#0e5e6f] aria-pressed:text-white">{t === "ASAP" ? tr(["Dès que possible", "في أقرب وقت", "ASAP"], locale) : t}</button>)}</div>
                <label className="text-[13px] font-bold">{tr(["Nom", "الاسم", "Name"], locale)}<input name="name" required minLength={2} className={field} /></label>
                <label className="text-[13px] font-bold">{tr(["Téléphone", "الهاتف", "Phone"], locale)}<input name="phone" type="tel" required minLength={8} className={field} /></label>
                <label className="text-[13px] font-bold">{items.length ? tr(["Remarque", "ملاحظة", "Note"], locale) : tr(["Votre commande", "طلبك", "Your order"], locale)}<textarea name="note" required={!items.length} maxLength={500} className={field} /></label>
                {items.length > 0 && <p className="flex justify-between font-extrabold"><span>{tr(["Total", "المجموع", "Total"], locale)}</span><bdi dir="ltr">{total.toFixed(3)} DT</bdi></p>}
                {create.error && <p role="alert" className="text-[13px] font-bold text-red-600">{create.error.message}</p>}
                <button disabled={!slot || (items.length > 0 && !lines.length) || create.isPending} className="nd-btn nd-btn--neon nd-btn--m justify-center disabled:opacity-50">{tr(["Envoyer la commande", "أرسل الطلب", "Send order"], locale)}</button>
              </form>
            )}
          </div>
        );
      }}
    </NdShell>
  );
}
