"use client";

import { ArrowUpRight, MapPin } from "@phosphor-icons/react";
import { parseLocation } from "@/lib/location";

export function LocationLink({
  rawLocation,
  showIcon = true,
  className = "",
  fallback = "Lokasi belum diisi",
}: {
  rawLocation?: string | null;
  showIcon?: boolean;
  className?: string;
  fallback?: string;
}) {
  const { label, mapUrl } = parseLocation(rawLocation);
  const text = label || fallback;

  if (mapUrl) {
    return (
      <a
        href={mapUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        title={`Buka lokasi "${text}" di Google Maps`}
        className={`inline-flex items-center gap-1 font-medium text-maroon underline decoration-maroon/35 underline-offset-2 transition-colors hover:decoration-maroon ${className}`}
      >
        {showIcon ? <MapPin size={14} className="shrink-0" /> : null}
        <span>{text}</span>
        <ArrowUpRight size={12} weight="bold" className="shrink-0" />
      </a>
    );
  }

  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      {showIcon ? <MapPin size={14} className="shrink-0" /> : null}
      <span>{text}</span>
    </span>
  );
}
