import type { ReactNode } from "react";

const marine = "#173B61";
const bleu = "#2878BC";
const bleuClair = "#E8F2FA";

const voiture = (
  <>
    <path d="m19 44 6-10 10-13a6 6 0 0 1 5-2h24a7 7 0 0 1 6 3l11 14 12 5a7 7 0 0 1 4 6v9H16v-7a6 6 0 0 1 3-5Z" fill="white" />
    <path d="m29 35 9-12h13v12Zm27-12h8a3 3 0 0 1 3 1l9 11H56Z" fill={bleuClair} />
    <path d="M27 36h55M54 37v13" />
    <path d="M59 41h6M19 44h8m62 0h7" stroke={bleu} />
    <path d="M17 51h7m65 0h8" />
    <circle cx="33" cy="56" r="9" fill="white" />
    <circle cx="80" cy="56" r="9" fill="white" />
    <circle cx="33" cy="56" r="3" fill={bleuClair} stroke={bleu} />
    <circle cx="80" cy="56" r="3" fill={bleuClair} stroke={bleu} />
  </>
);

const illustrations: Record<string, ReactNode> = {
  automobile: voiture,
  voiture,
  moto: (
    <>
      <circle cx="26" cy="56" r="12" fill="white" />
      <circle cx="87" cy="56" r="12" fill="white" />
      <circle cx="26" cy="56" r="4" fill={bleuClair} stroke={bleu} />
      <circle cx="87" cy="56" r="4" fill={bleuClair} stroke={bleu} />
      <path d="m26 56 15-22 23 22H26l24-21M65 35l9-7 13 28" />
      <path d="m68 20 9-2 7 16M76 23l11 33M35 29h15" />
      <path d="M45 33c1-6 7-10 13-8l10 5-3 7H50Z" fill={bleuClair} stroke={bleu} />
      <path d="m47 43 10-3 6 7-3 8H46l-3-6Z" fill="white" />
      <path d="M48 46h9m-9 4h9M60 56h12a3 3 0 0 1 0 6H53" />
      <path d="M17 43a16 16 0 0 1 21 3m40-5a17 17 0 0 1 17 3" stroke={bleu} />
      <path d="M80 29h7v6h-5" fill={bleuClair} />
    </>
  ),
  sante: (
    <>
      <path d="M42 26v-7a4 4 0 0 1 4-4h20a4 4 0 0 1 4 4v7M48 26v-5h16v5" />
      <rect x="23" y="26" width="66" height="39" rx="7" fill="white" />
      <path d="M34 27v37m44-37v37" stroke={bleu} />
      <path d="M51 34h10v8h8v10h-8v8H51v-8h-8V42h8Z" fill={bleuClair} stroke={bleu} />
      <path d="M20 47h-5m82 0h-5M84 17l3-3m-61 5-3-3" stroke={bleu} />
    </>
  ),
  habitation: (
    <>
      <path d="M28 35v29h56V35L56 13Z" fill="white" />
      <path d="M74 23V13h9v17" fill={bleuClair} />
      <path d="m19 38 33-27a6 6 0 0 1 8 0l33 27" />
      <path d="M47 64V44h18v20" fill={bleuClair} stroke={bleu} />
      <path d="M53 54h1" stroke={bleu} />
      <rect x="33" y="37" width="9" height="10" rx="1.5" fill={bleuClair} stroke={bleu} />
      <rect x="70" y="37" width="9" height="10" rx="1.5" fill={bleuClair} stroke={bleu} />
      <path d="M22 64h68M50 30h12" />
    </>
  ),
  voyage: (
    <>
      <path d="m57 12 4 1 3 21 29 16v7L63 47l-1 13 10 8v4l-16-5-16 5v-4l10-8-1-13-30 10v-7l29-16 3-17a7 7 0 0 1 6-5Z" fill="white" />
      <path d="m49 35 7 4 8-4M51 47h11M55 20h3" stroke={bleu} />
      <path d="M21 23h10m-5-5v10M83 17h7m-3.5-3.5v7M14 63h12m60 0h12" stroke={bleu} />
      <path d="m24 52 25-9m14 0 25 9" stroke={bleu} />
    </>
  ),
  vie_capitalisation: (
    <>
      <ellipse cx="40" cy="57" rx="18" ry="6" fill="white" />
      <path d="M22 46v11c0 3 8 6 18 6s18-3 18-6V46" fill="white" />
      <ellipse cx="40" cy="46" rx="18" ry="6" fill={bleuClair} />
      <path d="M22 51c0 3 8 6 18 6 4 0 8-.4 11-1M40 40V24" stroke={bleu} />
      <path d="M40 32c-11 0-17-6-17-14 11 0 17 5 17 14Zm0-6c0-10 6-15 16-15 0 10-6 15-16 15Z" fill={bleuClair} stroke={bleu} />
      <path d="m77 29 18 6v14c0 10-8 16-18 20-10-4-18-10-18-20V35Z" fill="white" />
      <path d="m68 48 6 6 12-13" stroke={bleu} strokeWidth="3" />
    </>
  ),
  entreprise: (
    <>
      <path d="M19 64V33h24v31M43 64V15h35v49M78 35h15v29" fill="white" />
      <path d="M43 24h35M15 64h82" />
      <path d="M54 64V52h13v12" fill={bleuClair} stroke={bleu} />
      <path d="M52 33h5m8 0h5M52 42h5m8 0h5M27 42h8m-8 9h8m50-8h2m-2 9h2" stroke={bleu} strokeWidth="3" />
      <path d="M50 15v-4h21v4" />
    </>
  ),
  caution: (
    <>
      <path d="M29 12h37l15 15v37H29Z" fill="white" />
      <path d="M66 12v15h15" fill={bleuClair} />
      <path d="M39 25h16m-16 9h28m-28 9h17m-17 9h12" stroke={bleu} />
      <path d="m70 55-6 14 9-3 5 6 6-15" fill={bleuClair} />
      <circle cx="77" cy="48" r="14" fill="white" />
      <path d="m70 48 5 5 9-10" stroke={bleu} strokeWidth="3" />
    </>
  ),
};

const assurance = (
  <>
    <path d="m56 12 28 10v20c0 14-12 24-28 30-16-6-28-16-28-30V22Z" fill="white" />
    <path d="m56 20 20 7v15c0 9-8 17-20 23-12-6-20-14-20-23V27Z" fill={bleuClair} stroke={bleu} />
    <path d="m45 41 8 8 15-17" stroke={bleu} strokeWidth="3" />
  </>
);

export function IllustrationAssuranceAgence({
  type,
  className,
}: {
  type: string;
  className?: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 112 80"
      width="112"
      height="80"
      fill="none"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <ellipse cx="56" cy="68" rx="43" ry="5" fill={bleuClair} />
      <g stroke={marine} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        {Object.hasOwn(illustrations, type) ? illustrations[type] : assurance}
      </g>
    </svg>
  );
}
