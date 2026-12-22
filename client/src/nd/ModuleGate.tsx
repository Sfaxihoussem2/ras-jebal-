import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { isStaffRole } from "@shared/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { useSiteSettings } from "@/lib/siteSettings";
import { tr } from "@/lib/verticals";
import { NdShell } from "./Layout";

/** Rubrique fermée dans les réglages : les visiteurs voient une explication, l'équipe voit toujours la page. */
export function ModuleGate({ children }: { children: ReactNode }) {
  const [location] = useLocation(); const { isClosed } = useSiteSettings(); const auth = useAuth();
  if (!isClosed(location) || isStaffRole(auth.user?.role)) return <>{children}</>;
  return <NdShell>{({ locale }) => <div className="nd-container py-16"><section className="nd-card mx-auto flex max-w-lg flex-col items-center gap-4 p-10 text-center"><h1 className="text-[26px] font-extrabold">{tr(["Cette rubrique est fermée pour le moment", "هذا القسم مغلق حاليًا", "This section is closed for now"], locale)}</h1><p className="text-[var(--nd-muted)]">{tr(["Le reste du site est disponible.", "بقية الموقع متاحة.", "The rest of the site is available."], locale)}</p><Link href="/" className="nd-btn">{tr(["Retour à l'accueil", "العودة إلى الرئيسية", "Back to home"], locale)}</Link></section></div>}</NdShell>;
}
