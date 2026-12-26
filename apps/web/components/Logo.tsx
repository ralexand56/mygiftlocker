import { useId } from "react";

/** The My Gift Lockers mark: a gift-locker whose ribbon bow forms the "M". */
export function LogoMark({ size = 40, className }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}body`} x1="0%" y1="0%" x2="25%" y2="100%">
          <stop offset="0%" stopColor="#e2f0e8" />
          <stop offset="28%" stopColor="#b1d1c5" />
          <stop offset="82%" stopColor="#94b8ac" />
          <stop offset="100%" stopColor="#72998b" />
        </linearGradient>
        <linearGradient id={`${id}lid`} x1="0%" y1="0%" x2="25%" y2="100%">
          <stop offset="0%" stopColor="#fffaf0" />
          <stop offset="28%" stopColor="#f9e6d1" />
          <stop offset="82%" stopColor="#efd2b4" />
          <stop offset="100%" stopColor="#cfa989" />
        </linearGradient>
        <linearGradient id={`${id}ribbon`} x1="0%" y1="0%" x2="25%" y2="100%">
          <stop offset="0%" stopColor="#c6d6ac" />
          <stop offset="28%" stopColor="#96b78b" />
          <stop offset="82%" stopColor="#759a72" />
          <stop offset="100%" stopColor="#50765b" />
        </linearGradient>
        <linearGradient id={`${id}knot`} x1="0%" y1="0%" x2="25%" y2="100%">
          <stop offset="0%" stopColor="#dce7c4" />
          <stop offset="28%" stopColor="#aec697" />
          <stop offset="82%" stopColor="#89a77a" />
          <stop offset="100%" stopColor="#53785e" />
        </linearGradient>
      </defs>
      <rect x="7" y="27" width="50" height="34" rx="10" fill="#507864" />
      <rect x="7" y="26" width="50" height="33.5" rx="10" fill={`url(#${id}body)`} />
      <rect x="27" y="30" width="10" height="30" rx="2" fill="#53765d" />
      <rect x="27" y="30" width="9" height="29.5" rx="2" fill={`url(#${id}ribbon)`} />
      <path d="M13.5 41h8M13.5 46h8M13.5 51h8" stroke="#d8e7db" strokeWidth="2.7" strokeLinecap="round" />
      <path d="M13.5 40h8M13.5 45h8M13.5 50h8" stroke="#507869" strokeWidth="2.7" strokeLinecap="round" />
      <path d="M44.5 45.5a4 4 0 1 1 4 0l1.5 6h-7z" fill="#355548" />
      <path d="M32 22C26 1 12 2 13 12Q14 22 32 22ZM32 22C38 1 52 2 51 12Q50 22 32 22Z" stroke="#486c51" strokeWidth="7" strokeLinejoin="round" />
      <path d="M32 21C26 0 12 1 13 11Q14 21 32 21ZM32 21C38 0 52 1 51 11Q50 21 32 21Z" stroke={`url(#${id}ribbon)`} strokeWidth="6" strokeLinejoin="round" />
      <rect x="6" y="22" width="52" height="13" rx="6" fill="#496a52" fillOpacity="0.35" />
      <rect x="4" y="20" width="56" height="13" rx="6" fill="#bb977d" />
      <rect x="4" y="19" width="56" height="12.5" rx="6" fill={`url(#${id}lid)`} />
      <rect x="26" y="19" width="12" height="14" rx="2" fill={`url(#${id}knot)`} />
      <circle cx="32" cy="19" r="6" fill="#547657" />
      <circle cx="32" cy="18" r="5.5" fill={`url(#${id}knot)`} />
    </svg>
  );
}

export function Logo({ size = 36 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className="whitespace-nowrap font-display text-[1rem] min-[380px]:text-[1.05rem] min-[400px]:text-[1.2rem] sm:text-[1.35rem] font-semibold tracking-tight">
        <span className="text-rose">My</span> Gift Lockers
      </span>
    </span>
  );
}
