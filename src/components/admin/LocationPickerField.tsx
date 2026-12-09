"use client";

import { useState } from "react";
import { ArrowSquareOut, Link as LinkIcon, MapPin } from "@phosphor-icons/react";
import {
  buildGoogleMapsSearchUrl,
  extractPlaceFromMapsUrl,
  GENERAL_LOCATIONS,
  isOnlineLocation,
  isPresetLocation,
  isShortMapsUrl,
  joinLocationRaw,
  sanitizeMapsUrl,
  splitLocationRaw,
} from "@/lib/location";
import { MUNCANG_DUSUN, MUNCANG_KAMPUNG } from "@/lib/seed-data";

export function LocationPickerField({
  label,
  value,
  onChange,
  placeholder = "Contoh: Kampus 1 Unsil, Kopi Sarasa Tasikmalaya, atau Rapat Online",
}: {
  label: string;
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
}) {
  const parsed = splitLocationRaw(value);
  const validMapHref = sanitizeMapsUrl(parsed.mapUrl);
  const [resolving, setResolving] = useState(false);
  const [detectedPlace, setDetectedPlace] = useState("");

  const selectValue = isPresetLocation(parsed.label)
    ? parsed.label.trim()
    : "__custom__";

  function updateParts(nextLabel: string, nextMapUrl: string) {
    onChange(joinLocationRaw(nextLabel, nextMapUrl));
  }

  async function handleMapUrlChange(rawUrl: string) {
    setDetectedPlace("");
    updateParts(parsed.label, rawUrl);

    const cleaned = sanitizeMapsUrl(rawUrl);
    if (!cleaned) return;

    const directPlace = extractPlaceFromMapsUrl(cleaned);
    if (directPlace) {
      if (!parsed.label.trim()) {
        updateParts(directPlace, cleaned);
      } else if (parsed.label.trim().toLowerCase() !== directPlace.toLowerCase()) {
        setDetectedPlace(directPlace);
      }
      return;
    }

    if (isShortMapsUrl(cleaned)) {
      setResolving(true);
      try {
        const res = await fetch("/api/admin/maps-resolve", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: cleaned }),
        });
        if (res.ok) {
          const json = (await res.json()) as {
            resolvedUrl?: string;
            placeName?: string;
          };
          const finalUrl = json.resolvedUrl || cleaned;
          const place = json.placeName || "";
          if (!parsed.label.trim() && place) {
            updateParts(place, finalUrl);
          } else {
            updateParts(parsed.label, finalUrl);
            if (place && parsed.label.trim().toLowerCase() !== place.toLowerCase()) {
              setDetectedPlace(place);
            }
          }
        }
      } catch {
        // Keep user pasted shortlink intact if lookup fails
      } finally {
        setResolving(false);
      }
    }
  }

  return (
    <div className="space-y-2.5 md:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-xs font-semibold text-ink">{label}</label>
        {parsed.label.trim() && !isOnlineLocation(parsed.label) ? (
          <a
            href={validMapHref || buildGoogleMapsSearchUrl(parsed.label)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-medium text-maroon hover:underline"
          >
            <MapPin size={13} />
            <span>
              {validMapHref ? "Lihat pin Google Maps" : "Cari lokasi di Google Maps"}
            </span>
            <ArrowSquareOut size={12} />
          </a>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
        <div className="sm:col-span-5">
          <select
            aria-label={`Preset ${label}`}
            value={selectValue}
            onChange={(e) => {
              const v = e.target.value;
              if (v === "__custom__") {
                updateParts(
                  isPresetLocation(parsed.label) ? "" : parsed.label,
                  parsed.mapUrl
                );
              } else {
                updateParts(v, parsed.mapUrl);
              }
            }}
            className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
          >
            <option value="__custom__">Custom / Tulis Lokasi Bebas</option>
            <optgroup label="Kampus &amp; Umum (Pra-KKN / Luar Desa)">
              {GENERAL_LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </optgroup>
            <optgroup label="Desa &amp; 9 Dusun (Peta Digital)">
              <option value="Desa Muncang">Desa Muncang</option>
              {MUNCANG_DUSUN.map((d) => (
                <option key={d.name} value={d.name}>
                  {d.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="18 Kampung Terpetakan">
              {MUNCANG_KAMPUNG.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </optgroup>
          </select>
        </div>

        <div className="sm:col-span-7">
          <input
            type="text"
            required
            value={parsed.label}
            onChange={(e) => updateParts(e.target.value, parsed.mapUrl)}
            placeholder={placeholder}
            className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm"
          />
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <LinkIcon
            size={15}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted"
          />
          <input
            type="text"
            inputMode="url"
            value={parsed.mapUrl}
            onChange={(e) => handleMapUrlChange(e.target.value)}
            placeholder="Tempel link Google Maps (opsional — mis. https://maps.app.goo.gl/...)"
            className="h-9 w-full rounded-xl border border-line bg-paper/50 pr-3 pl-9 text-xs text-ink placeholder:text-ink-muted/75"
          />
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          {!parsed.mapUrl && parsed.label.trim() && !isOnlineLocation(parsed.label) ? (
            <button
              type="button"
              onClick={() =>
                updateParts(parsed.label, buildGoogleMapsSearchUrl(parsed.label))
              }
              className="h-9 cursor-pointer rounded-xl border border-line bg-surface px-3 text-[11px] font-medium text-ink-muted hover:border-maroon hover:text-maroon"
            >
              Tautkan cari Maps otomatis
            </button>
          ) : null}
          {parsed.mapUrl ? (
            <button
              type="button"
              onClick={() => {
                setDetectedPlace("");
                updateParts(parsed.label, "");
              }}
              className="h-9 cursor-pointer rounded-xl border border-line bg-surface px-3 text-[11px] font-medium text-ink-muted hover:text-red-700"
            >
              Putus link Maps
            </button>
          ) : null}
        </div>
      </div>

      {resolving ? (
        <p className="text-[11px] text-ink-muted">
          Mengambil detail tempat dari tautan Google Maps...
        </p>
      ) : null}

      {detectedPlace ? (
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-sage-deep">
          <span>Terdeteksi dari pin Google Maps: &ldquo;{detectedPlace}&rdquo;</span>
          <button
            type="button"
            onClick={() => {
              updateParts(detectedPlace, parsed.mapUrl);
              setDetectedPlace("");
            }}
            className="cursor-pointer font-semibold text-maroon hover:underline"
          >
            Pakai nama ini
          </button>
        </div>
      ) : null}
    </div>
  );
}
