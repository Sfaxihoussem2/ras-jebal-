import {
  AlertTriangle,
  Building2,
  Clock,
  ExternalLink,
  HeartPulse,
  Landmark,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";
import { trpc } from "@/lib/trpc";
import { Footer, Header, useLocale } from "@/components/marketplace";
import { GoogleMapsButton } from "@/components/GoogleMapsButton";

type ServiceCategoryFilter =
  | "all"
  | "administration"
  | "health"
  | "utilities"
  | "postal"
  | "transport"
  | "emergency";

export default function ServicesPublics() {
  const { locale, setLocale, t } = useLocale();
  const [cat, setCat] = useState<ServiceCategoryFilter>("all");
  const [q, setQ] = useState("");

  const query = trpc.catalog.publicServices.useQuery();
  const items = query.data ?? [];

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items.filter((item) => {
      if (cat !== "all" && item.category !== cat) return false;
      if (!needle) return true;
      return [
        item.name.ar,
        item.name.fr,
        item.name.en,
        item.description.ar,
        item.description.fr,
        item.address.ar,
        item.address.fr,
        item.phone ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [items, cat, q]);

  const copyUi = {
    ar: {
      eyebrow: "المرافق العمومية",
      title: "الخدمات العمومية في رأس الجبل",
      subtitle: "العناوين الرسمية وأرقام الهاتف والمواقع الجغرافية للبلدية، المستشفى، البريد، الستاغ، الصوناد ووكالة النقل.",
      search: "ابحث عن مرفق عمومي أو رقم...",
      count: "مرفق عمومي",
      website: "الموقع الرسمي",
      cats: [
        { id: "all", label: "الكل" },
        { id: "administration", label: "الإدارة والبلدية" },
        { id: "health", label: "الصحة" },
        { id: "utilities", label: "الكهرباء والماء" },
        { id: "postal", label: "البريد" },
        { id: "transport", label: "النقل" },
        { id: "emergency", label: "الطوارئ" },
      ],
    },
    fr: {
      eyebrow: "Administration & Services aux citoyens",
      title: "Services publics à Ras Jebel",
      subtitle: "Coordonnées officielles, horaires et itinéraires Google Maps vers la municipalité, l'hôpital, la poste, STEG, SONEDE et urgences.",
      search: "Rechercher un service public...",
      count: "services publics",
      website: "Site officiel",
      cats: [
        { id: "all", label: "Tous" },
        { id: "administration", label: "Municipalité" },
        { id: "health", label: "Santé" },
        { id: "utilities", label: "STEG & SONEDE" },
        { id: "postal", label: "Poste" },
        { id: "transport", label: "Transport" },
        { id: "emergency", label: "Urgences" },
      ],
    },
    en: {
      eyebrow: "Public Administration & Citizen Services",
      title: "Public Services in Ras Jebel",
      subtitle: "Verified contacts, addresses, and Google Maps directions for the municipality, hospital, post office, STEG, SONEDE, and emergency numbers.",
      search: "Search public services...",
      count: "public services",
      website: "Official site",
      cats: [
        { id: "all", label: "All" },
        { id: "administration", label: "Municipality" },
        { id: "health", label: "Health" },
        { id: "utilities", label: "Utilities" },
        { id: "postal", label: "Post Office" },
        { id: "transport", label: "Transport" },
        { id: "emergency", label: "Emergency" },
      ],
    },
  }[locale];

  const iconForCat = (c: ServiceCategoryFilter) => {
    if (c === "administration") return <Landmark size={20} />;
    if (c === "health") return <HeartPulse size={20} />;
    if (c === "utilities") return <Zap size={20} />;
    if (c === "postal") return <Mail size={20} />;
    if (c === "emergency") return <AlertTriangle size={20} />;
    return <Building2 size={20} />;
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0c1514] font-['Noto_Sans_Arabic','Inter',sans-serif]">
      <Header locale={locale} setLocale={setLocale} t={t} />

      <main className="container py-10 lg:py-14 flex flex-col gap-8">
        <div className="border-b border-[#e2e8f0] pb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 mb-4 rounded-full border border-[#004e89]/25 bg-[#eef6fb] text-xs font-bold text-[#004e89]">
              <Building2 size={14} /> {copyUi.eyebrow}
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-[48px] font-extrabold tracking-tight text-[#0c1514] leading-tight">
              {copyUi.title}
            </h1>
            <p className="mt-3 text-base text-[#5e6670] leading-7">{copyUi.subtitle}</p>
          </div>
          <div className="rounded-[16px] bg-white border border-[#e2e8f0] px-5 py-3 text-sm font-bold text-[#004e89] shrink-0">
            {filtered.length} {copyUi.count}
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2" role="tablist">
            {copyUi.cats.map((c) => {
              const active = cat === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCat(c.id as ServiceCategoryFilter)}
                  className={`h-[40px] px-4 rounded-full border text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#004e89] border-[#004e89] text-white"
                      : "bg-white border-[#cbd5e1] text-[#0c1514] hover:border-[#004e89]"
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-[300px]">
            <Search size={16} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-[#64748b]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={copyUi.search}
              className="w-full h-[42px] rounded-full border border-[#cbd5e1] bg-white ps-10 pe-4 text-sm outline-none focus:border-[#004e89]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-[#e2e8f0] rounded-[20px] p-6 shadow-[0_8px_24px_rgba(13,20,20,0.04)] flex flex-col gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="size-[46px] rounded-[14px] bg-[#eef6fb] text-[#004e89] grid place-items-center shrink-0">
                  {iconForCat(item.category)}
                </span>
                {item.verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold text-emerald-700">
                    <ShieldCheck size={13} /> {t.verified}
                  </span>
                )}
              </div>

              <div>
                <h2 className="font-extrabold text-[19px] text-[#0c1514] leading-snug">
                  {item.name[locale]}
                </h2>
                <p className="mt-2 text-sm text-[#5e6670] leading-relaxed">
                  {item.description[locale]}
                </p>
              </div>

              <div className="flex flex-col gap-2 text-xs text-[#475569]">
                <div className="flex items-start gap-2">
                  <MapPin size={14} className="text-[#ff6b35] shrink-0 mt-0.5" />
                  <span>{item.address[locale]}</span>
                </div>
                <div className="flex items-start gap-2">
                  <Clock size={14} className="text-[#004e89] shrink-0 mt-0.5" />
                  <span>{item.hours[locale]}</span>
                </div>
              </div>

              <div className="mt-auto pt-3 border-t border-[#f1f5f9] flex flex-wrap items-center gap-2">
                {item.phone && (
                  <a
                    href={`tel:${item.phone.replace(/\s+/g, "")}`}
                    className="inline-flex items-center gap-1.5 h-[40px] px-4 rounded-[12px] bg-[#004e89] hover:bg-[#003d6b] transition-colors !text-white text-xs font-bold"
                  >
                    <Phone size={14} />
                    <span className="!text-white">{item.phone}</span>
                  </a>
                )}
                <GoogleMapsButton
                  lat={item.lat}
                  lng={item.lng}
                  query={item.name.fr}
                  label={t.directions}
                  variant="outline"
                  className="!h-[40px]"
                />
                {item.website && (
                  <a
                    href={item.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 h-[40px] px-3.5 rounded-[12px] border border-[#cbd5e1] bg-white hover:border-[#004e89] text-xs font-bold text-[#0c1514]"
                  >
                    <span>{copyUi.website}</span>
                    <ExternalLink size={13} />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      </main>

      <Footer t={t} locale={locale} />
    </div>
  );
}
