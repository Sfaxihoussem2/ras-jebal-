import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  DEFAULT_ZONES,
  SERVICE_KEYS,
  defaultTables,
  type BusinessServiceConfig,
  type BusinessServiceKey,
  type BusinessTable,
} from "@shared/businessServices";
import type { Locale } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { T3, tr } from "@/lib/verticals";

const LABELS: Record<BusinessServiceKey, { title: T3; desc: T3 }> = {
  reservation: {
    title: ["Réservation (tables / espaces)", "الحجز (طاولات / فضاءات)", "Reservation (tables / spaces)"],
    desc: ["Permet aux clients de réserver une table, un chalet ou un espace.", "يسمح للزبائن بحجز طاولة أو شاليه أو فضاء.", "Let customers book a table, chalet, or space."],
  },
  delivery: {
    title: ["Livraison à domicile", "التوصيل للمنزل", "Home delivery"],
    desc: ["Commandes livrées à l'adresse du client.", "توصيل الطلبات إلى عنوان الزبون.", "Orders delivered to the customer's address."],
  },
  dine_in: {
    title: ["Sur place (menu / carte)", "على عين المكان (القائمة)", "Dine-in (menu)"],
    desc: ["Affiche la carte complète pour consommer sur place.", "عرض القائمة الكاملة للأكل في المحل.", "Shows the full menu for on-site dining."],
  },
  takeaway: {
    title: ["À emporter (retrait)", "لأخذه معك (الاستلام)", "Takeaway (pickup)"],
    desc: ["Commande en ligne avec choix de l'heure de retrait.", "طلب عبر الإنترنت مع تحديد وقت الاستلام.", "Online ordering with pickup time selection."],
  },
};

export function BusinessServicesManager({ businessId, locale }: { businessId: number; locale: Locale }) {
  const utils = trpc.useUtils();
  const query = trpc.businessServices.get.useQuery({ businessId });
  const [config, setConfig] = useState<BusinessServiceConfig | null>(null);
  const t = (x: T3) => tr(x, locale);

  useEffect(() => {
    if (query.data?.config) setConfig(query.data.config);
  }, [query.data]);

  const save = trpc.businessServices.save.useMutation({
    onSuccess: () => {
      void utils.businessServices.get.invalidate({ businessId });
      void utils.businessServices.bookedTables.invalidate();
      toast.success(t(["Configuration des services enregistrée.", "تم حفظ إعدادات الخدمات.", "Service settings saved."]));
    },
    onError: err => toast.error(err.message),
  });

  if (query.isLoading || !config) {
    return <div className="h-32 animate-pulse rounded-xl bg-[var(--nd-line)]" />;
  }

  const toggleService = (key: BusinessServiceKey) => {
    setConfig(prev => {
      if (!prev) return prev;
      const has = prev.enabledServices.includes(key);
      return {
        ...prev,
        enabledServices: has
          ? prev.enabledServices.filter(k => k !== key)
          : [...prev.enabledServices, key],
      };
    });
  };

  const updateTable = (idx: number, patch: Partial<BusinessTable>) => {
    setConfig(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        tables: prev.tables.map((tb, i) => (i === idx ? { ...tb, ...patch } : tb)),
      };
    });
  };

  const addTable = () => {
    setConfig(prev => {
      if (!prev) return prev;
      const n = prev.tables.length + 1;
      return {
        ...prev,
        tables: [...prev.tables, { id: `T${n}`, label: `T${n}`, seats: 4, zone: DEFAULT_ZONES[0] }],
      };
    });
  };

  const removeTable = (idx: number) => {
    setConfig(prev => {
      if (!prev) return prev;
      return { ...prev, tables: prev.tables.filter((_, i) => i !== idx) };
    });
  };

  const resetFiveTables = () => {
    setConfig(prev => (prev ? { ...prev, tables: defaultTables(5) } : prev));
  };

  const hasReservation = config.enabledServices.includes("reservation");

  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-[var(--nd-line)] bg-white p-5">
      <div>
        <h3 className="text-[18px] font-extrabold text-[#0f2942]">{t(["Services activés", "الخدمات المفعّلة", "Enabled services"])}</h3>
        <p className="text-[13px] text-[var(--nd-muted)]">{t(["Activez uniquement les services proposés par cet établissement.", "فعّل فقط الخدمات التي يقدّمها هذا المحل.", "Enable only the services offered by this business."])}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {SERVICE_KEYS.map(key => {
          const on = config.enabledServices.includes(key);
          return (
            <label
              key={key}
              className={`flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-3.5 transition ${
                on ? "border-[#0f2942] bg-[var(--nd-bg)]" : "border-[var(--nd-line)] bg-white"
              }`}
            >
              <span>
                <strong className="block text-[14.5px]">{t(LABELS[key].title)}</strong>
                <span className="mt-0.5 block text-[12.5px] text-[var(--nd-muted)]">{t(LABELS[key].desc)}</span>
              </span>
              <input
                type="checkbox"
                role="switch"
                className="nd-switch mt-0.5"
                checked={on}
                onChange={() => toggleService(key)}
              />
            </label>
          );
        })}
      </div>

      {hasReservation && (
        <div className="border-t border-[var(--nd-line-soft)] pt-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-[15.5px] font-bold">{t(["Tables / espaces disponibles", "الطاولات / الفضاءات المتاحة", "Available tables / spaces"])}</h4>
              <p className="text-[12.5px] text-[var(--nd-muted)]">{t([`${config.tables.length} table(s) configurée(s).`, `${config.tables.length} طاولات مهيّأة.`, `${config.tables.length} table(s) configured.`])}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={resetFiveTables} className="nd-btn nd-btn--m nd-btn--soft !h-9">
                {t(["5 tables", "5 طاولات", "5 tables"])}
              </button>
              <button type="button" onClick={addTable} className="nd-btn nd-btn--m nd-btn--outline !h-9">
                <Plus size={15} /> {t(["Ajouter", "إضافة", "Add"])}
              </button>
            </div>
          </div>

          <div className="grid gap-2">
            {config.tables.map((tb, idx) => (
              <div key={`${tb.id}-${idx}`} className="grid grid-cols-[1fr_80px_1.4fr_auto] items-center gap-2 rounded-xl bg-[var(--nd-bg)] p-2">
                <input
                  value={tb.label}
                  onChange={e => updateTable(idx, { label: e.target.value, id: e.target.value.trim() || tb.id })}
                  aria-label="Table label"
                  className="nd-input !h-9"
                />
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={tb.seats}
                  onChange={e => updateTable(idx, { seats: Math.max(1, Number(e.target.value) || 2) })}
                  aria-label="Seats"
                  className="nd-input !h-9 text-center"
                />
                <select
                  value={tb.zone}
                  onChange={e => updateTable(idx, { zone: e.target.value })}
                  aria-label="Zone"
                  className="nd-input !h-9"
                >
                  {DEFAULT_ZONES.map(z => <option key={z} value={z}>{z}</option>)}
                </select>
                <button
                  type="button"
                  onClick={() => removeTable(idx)}
                  aria-label={t(["Supprimer", "حذف", "Remove"])}
                  className="grid size-9 place-items-center rounded-lg text-[var(--nd-danger)] hover:bg-white"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        disabled={save.isPending}
        onClick={() => save.mutate({ businessId, config })}
        className="nd-btn self-start !bg-[#0f2942] !border-[#0f2942]"
      >
        {save.isPending ? "…" : t(["Enregistrer les services", "حفظ الخدمات", "Save services"])}
      </button>
    </div>
  );
}
