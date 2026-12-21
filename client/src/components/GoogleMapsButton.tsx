import { Navigation } from "lucide-react";
import { buildGoogleMapsDirectionsUrl } from "@shared/maps";

interface GoogleMapsButtonProps {
  lat?: number | null;
  lng?: number | null;
  query?: string | null;
  label?: string;
  variant?: "primary" | "outline" | "compact";
  className?: string;
}

export function GoogleMapsButton({
  lat,
  lng,
  query,
  label = "Google Maps",
  variant = "outline",
  className = "",
}: GoogleMapsButtonProps) {
  const href = buildGoogleMapsDirectionsUrl({ lat, lng, query });

  const baseStyle =
    variant === "primary"
      ? "h-[42px] px-4 rounded-[12px] bg-[#004e89] hover:bg-[#003d6b] !text-white font-bold text-xs sm:text-sm"
      : variant === "compact"
        ? "h-[34px] px-3 rounded-full border border-[#dee2d6] bg-[#f3f8f2] hover:border-[#004e89] hover:bg-white text-[#0c1514] font-bold text-xs"
        : "h-[42px] px-4 rounded-[12px] border border-[#dee2d6] bg-[#f3f8f2] hover:border-[#004e89] hover:bg-white text-[#0c1514] font-bold text-xs sm:text-sm";

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={`inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${baseStyle} ${className}`}
      title={label}
    >
      <Navigation size={14} className={variant === "primary" ? "text-[#fcb07e]" : "text-[#ff6b35]"} />
      <span>{label}</span>
    </a>
  );
}
