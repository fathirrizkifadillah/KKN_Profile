"use client";

const ITEMS = [
  "Desa Muncang",
  "Kecamatan Sodonghilir",
  "Kabupaten Tasikmalaya",
  "Luas Wilayah 926,5 Ha",
  "9 Kedusunan · 18 RW · 36 RT",
  "Aliran Sungai Cilongan",
  "264,5 Ha Lahan Sawah",
  "Muncang Berdaya",
  "One Identity, One Purpose, One Journey.",
  "KKN Kelompok 111 Universitas Siliwangi",
];

export function HeritageMarquee() {
  return (
    <div
      aria-label="Sorotan identitas KKN 111 Desa Muncang"
      className="group relative overflow-hidden border-b border-line bg-maroon py-3.5 text-paper"
    >
      <div className="heritage-marquee-track flex w-max items-center gap-8 group-hover:[animation-play-state:paused]">
        {[0, 1].map((dup) => (
          <div key={dup} className="flex shrink-0 items-center gap-8">
            {ITEMS.map((text, idx) => (
              <span
                key={`${dup}-${idx}`}
                className="flex items-center gap-8 whitespace-nowrap text-xs font-medium tracking-wide text-paper/90 sm:text-sm"
              >
                <span className={idx === 7 ? "font-display italic text-sage-tint" : ""}>
                  {text}
                </span>
                <span
                  aria-hidden="true"
                  className="text-paper/35"
                >
                  /
                </span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
