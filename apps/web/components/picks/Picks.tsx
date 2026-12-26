"use client";

/**
 * Picks, the owner's favorite products, in three places:
 *  - PicksShelf: a peek bar at the bottom of the locker that rotates through featured picks;
 *    tap it for a full-height sheet, or tuck it away into a small button (remembered).
 *  - PicksForPerson: "Picks for Ana" on a person's card, matched to what they love.
 *  - PicksGallery: the /picks page.
 * Photo-first porcelain cards and a raised sea-glass shelf, matching the locker.
 */
import { formatPickPrice, picksFor, pickGradient, type GiftPick, type Person } from "@mgl/core";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { ArrowUpRight, ChevronUp, Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { shopUrl, usePickImage, usePicks, usePicksName } from "@/lib/picks";

const SHELF_KEY = "mgl:picksShelf";
type ShelfState = "peek" | "open" | "tucked";

// ---- pieces -------------------------------------------------------------------

/** The product photo (slow zoom), or its gradient artwork while loading / when there's none. */
function PickImage({ pick, className = "", zoom = true }: { pick: GiftPick; className?: string; zoom?: boolean }) {
  const url = usePickImage(pick.image);
  const reduce = useReducedMotion();
  const animated = zoom && !reduce;
  const [from, to] = pickGradient(pick.id);
  return (
    <div
      className={`overflow-hidden ${className.includes("absolute") ? "" : "relative"} ${className}`}
      style={{ background: `radial-gradient(90% 70% at 25% 15%, ${to} 0%, transparent 65%), radial-gradient(80% 60% at 85% 75%, ${to}aa 0%, transparent 60%), ${from}` }}
    >
      {url ? (
        <motion.img
          src={url}
          alt={pick.title}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
          initial={{ opacity: 0, scale: 1.04 }}
          animate={animated ? { opacity: 1, scale: [1.04, 1.12] } : { opacity: 1, scale: 1 }}
          transition={animated ? { opacity: { duration: 0.5 }, scale: { duration: 14, repeat: Infinity, repeatType: "reverse", ease: "linear" } } : { duration: 0.4 }}
        />
      ) : (
        <span aria-hidden className="absolute inset-0 grid place-items-center select-none [container-type:inline-size]">
          <span className="font-display text-[clamp(2rem,45cqw,11rem)] leading-none font-semibold text-white/25 mix-blend-overlay">
            {(pick.brand ?? pick.title).slice(0, 1)}
          </span>
        </span>
      )}
    </div>
  );
}

function Price({ pick, className = "" }: { pick: GiftPick; className?: string }) {
  const locale = useLocale();
  const price = formatPickPrice(pick, locale);
  if (!price) return null;
  return <span className={`clay-control rounded-full px-3 py-1 text-sm font-extrabold text-ink ${className}`}>{price}</span>;
}

/** A porcelain product card: inset photo, badge, price, note and Shop. */
export function PickCard({ pick, size = "tall" }: { pick: GiftPick; size?: "tall" | "compact" }) {
  const t = useTranslations("picks");
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [7, -7]), { stiffness: 170, damping: 30 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-9, 9]), { stiffness: 170, damping: 30 });
  const shine = useTransform(mx, (x) => `radial-gradient(60% 50% at ${Math.round((x + 0.5) * 100)}% 0%, rgba(255,255,255,.55), transparent 70%)`);
  const move = (e: ReactPointerEvent<HTMLElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const leave = () => {
    mx.set(0);
    my.set(0);
  };
  const tall = size === "tall";
  return (
    <motion.a
      href={shopUrl(pick)}
      target="_blank"
      rel="noopener sponsored"
      onPointerMove={move}
      onPointerLeave={leave}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }}
      whileTap={{ scale: 0.98 }}
      className={`clay-surface group relative flex shrink-0 snap-start flex-col overflow-hidden rounded-[28px] p-2.5 text-ink ${
        tall ? "min-h-[420px] w-[78vw] max-w-[300px] sm:w-[300px]" : "min-h-[260px] w-[200px]"
      }`}
    >
      <PickImage pick={pick} className={`w-full shrink-0 rounded-[21px] ${tall ? "h-[205px]" : "h-[115px]"}`} />
      <motion.span aria-hidden className="pointer-events-none absolute inset-0 opacity-0 mix-blend-soft-light transition-opacity duration-300 group-hover:opacity-100" style={{ background: shine }} />
      {pick.badge && tall && (
        <span className="clay-peach absolute top-5 left-5 max-w-[55%] rounded-full px-3 py-1 text-xs font-extrabold text-ink">
          {pick.badge}
        </span>
      )}
      <Price pick={pick} className="absolute top-5 right-5" />
      <div className={`relative flex flex-1 flex-col ${tall ? "p-4" : "p-2.5"}`}>
        {pick.brand && <p className="text-xs font-extrabold tracking-wide text-rose uppercase">{pick.brand}</p>}
        <p className={`mt-1 font-display leading-tight font-semibold ${tall ? "text-xl" : "text-base"}`}>{pick.title}</p>
        {tall && pick.note && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-soft italic">“{pick.note}”</p>}
        <div className="mt-auto pt-3">
          <span className={`clay-primary inline-flex items-center gap-1.5 rounded-full font-extrabold ${tall ? "px-5 py-2.5" : "px-4 py-1.5 text-sm"}`}>
            {t("shop")} <ArrowUpRight className="h-4 w-4" />
          </span>
        </div>
      </div>
    </motion.a>
  );
}

function Disclosure({ className = "" }: { className?: string }) {
  const t = useTranslations("picks");
  return <p className={`text-xs ${className}`}>{t("disclosure")}</p>;
}

// ---- the shelf ----------------------------------------------------------------

export function PicksShelf() {
  const t = useTranslations("picks");
  const name = usePicksName();
  const picks = usePicks();
  const [state, setState] = useState<ShelfState>("peek");
  const [ready, setReady] = useState(false);
  const [i, setI] = useState(0);
  const featured = useMemo(() => {
    const f = (picks ?? []).filter((p) => p.featured);
    return f.length ? f : (picks ?? []).slice(0, 4);
  }, [picks]);

  useEffect(() => {
    const saved = localStorage.getItem(SHELF_KEY);
    if (saved === "tucked") setState("tucked");
    setReady(true);
  }, []);
  const set = (s: ShelfState) => {
    setState(s);
    if (s !== "open") localStorage.setItem(SHELF_KEY, s);
  };

  // Rotate the peek bar through the featured picks.
  useEffect(() => {
    if (state !== "peek" || featured.length < 2) return;
    const id = setInterval(() => setI((n) => (n + 1) % featured.length), 5000);
    return () => clearInterval(id);
  }, [state, featured.length]);

  useEffect(() => {
    if (state !== "open") return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && set("peek");
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [state]);

  if (!ready || !picks?.length) return null;
  const current = featured[i % featured.length]!;

  return (
    <>
      <AnimatePresence>
        {state === "peek" && (
          <motion.div
            key="peek"
            initial={{ y: 120, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 120, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 28 }}
            className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto max-w-xl"
          >
            <div className="flex items-center gap-3 clay-teal rounded-[26px] p-2 pr-2.5">
              <button onClick={() => set("open")} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label={t("open")}>
                <AnimatePresence mode="popLayout" initial={false}>
                  {/* A calm cross-fade between picks: no zoom or twist. */}
                  <motion.span
                    key={current.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.45, ease: "easeInOut" }}
                    className="block shrink-0"
                  >
                    <PickImage pick={current} zoom={false} className="h-14 w-14 rounded-[18px]" />
                  </motion.span>
                </AnimatePresence>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1 text-[11px] font-extrabold tracking-[0.12em] text-mint uppercase">
                    <Sparkles className="h-3 w-3" /> {name ?? t("eyebrow")}
                  </span>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span key={current.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="block truncate font-bold">
                      {current.title}
                      <PeekPrice pick={current} />
                    </motion.span>
                  </AnimatePresence>
                </span>
                <span className="grid h-10 w-10 shrink-0 place-items-center clay-control rounded-full text-ink">
                  <ChevronUp className="h-5 w-5" />
                </span>
              </button>
              <button onClick={() => set("tucked")} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white" aria-label={t("hide")}>
                <X className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}

        {state === "tucked" && (
          <motion.button
            key="tucked"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            whileHover={{ y: -2 }}
            onClick={() => set("peek")}
            className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 inline-flex items-center gap-1.5 clay-teal rounded-full px-4 py-2.5 text-sm font-extrabold"
          >
            <Sparkles className="h-4 w-4 text-mint" /> {t("tab")}
          </motion.button>
        )}

        {state === "open" && (
          <motion.div key="sheet" className="fixed inset-0 z-[45]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-ink/50 backdrop-blur-sm" onClick={() => set("peek")} />
            <motion.section
              role="dialog"
              aria-modal
              aria-label={name ?? t("eyebrow")}
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 240, damping: 30 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={(_, info) => (info.offset.y > 120 || info.velocity.y > 600) && set("peek")}
              className="absolute inset-x-0 bottom-0 max-h-[90dvh] overflow-y-auto rounded-t-[36px] clay-surface text-ink"
            >
              <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[46rem] -translate-x-1/2 rounded-full bg-rose/30 blur-3xl" />
              <div aria-hidden className="pointer-events-none absolute -right-24 top-24 h-64 w-64 rounded-full bg-sage/35 blur-3xl" />
              <div className="relative mx-auto max-w-6xl px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
                <span aria-hidden className="mx-auto block h-1.5 w-12 rounded-full bg-ink/25" />
                <div className="mt-4 flex items-start justify-between gap-4">
                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-extrabold tracking-[0.2em] text-rose uppercase">
                      <Sparkles className="h-3.5 w-3.5" /> {name ?? t("eyebrow")}
                    </p>
                    <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight sm:text-4xl">{t("title")}</h2>
                    <p className="mt-1 max-w-md text-ink-soft">{t("lede")}</p>
                  </div>
                  <button onClick={() => set("peek")} className="grid h-11 w-11 shrink-0 place-items-center clay-control rounded-full" aria-label={t("close")}>
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <div
                  className="-mx-5 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 [scrollbar-width:none]"
                  onPointerDownCapture={(e) => e.stopPropagation()}
                >
                  {picks.map((p, n) => (
                    <motion.div key={p.id} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(n, 6) * 0.06, duration: 0.4, ease: "easeOut" }}>
                      <PickCard pick={p} />
                    </motion.div>
                  ))}
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                  <Disclosure className="text-ink-soft" />
                  <a href="/picks" className="inline-flex items-center gap-1 text-sm font-extrabold text-rose hover:underline">
                    {t("seeAll")} <ArrowUpRight className="h-4 w-4" />
                  </a>
                </div>
              </div>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function PeekPrice({ pick }: { pick: GiftPick }) {
  const locale = useLocale();
  const price = formatPickPrice(pick, locale);
  return price ? <span className="ml-2 font-extrabold text-white/60">{price}</span> : null;
}

// ---- on a person's card ---------------------------------------------------------

export function PicksForPerson({ person }: { person: Pick<Person, "name" | "kind" | "favorites" | "sizes"> }) {
  const t = useTranslations("picks");
  const name = usePicksName();
  const picks = usePicks();
  const matches = useMemo(() => picksFor(person, picks ?? []), [person, picks]);
  if (!matches.length) return null;
  return (
    <section className="-mx-2 clay-mint rounded-[28px] p-5 text-ink">
      <p className="flex items-center gap-1.5 text-xs font-extrabold tracking-[0.18em] text-rose uppercase">
        <Sparkles className="h-3.5 w-3.5" /> {name ?? t("eyebrow")}
      </p>
      <h3 className="mt-1 font-display text-2xl font-semibold">{t("forPerson", { name: person.name.split(" ")[0]! })}</h3>
      <p className="text-sm text-ink-soft">{t("forPersonBody")}</p>
      <div className="-mx-5 mt-4 flex snap-x gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
        {matches.map((p) => (
          <PickCard key={p.id} pick={p} size="compact" />
        ))}
      </div>
      <Disclosure className="mt-3 text-ink-soft" />
    </section>
  );
}

// ---- the /picks page --------------------------------------------------------------

export function PicksGallery() {
  const t = useTranslations("picks");
  const name = usePicksName();
  const picks = usePicks();
  const [tag, setTag] = useState<string | null>(null);
  const tags = useMemo(() => {
    const count = new Map<string, number>();
    for (const p of picks ?? []) for (const x of p.tags) count.set(x, (count.get(x) ?? 0) + 1);
    return [...count.entries()].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([x]) => x);
  }, [picks]);
  const shown = (picks ?? []).filter((p) => !tag || p.tags.includes(tag));

  return (
    <div className="relative overflow-hidden text-ink">
      <div aria-hidden className="pointer-events-none absolute -top-48 left-1/2 h-[30rem] w-[60rem] -translate-x-1/2 rounded-full bg-rose/25 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute top-80 -right-40 h-96 w-96 rounded-full bg-sage/30 blur-3xl" />
      <div className="relative mx-auto max-w-6xl px-5 pt-16 pb-24">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl">
          <p className="flex items-center gap-1.5 text-xs font-extrabold tracking-[0.22em] text-rose uppercase">
            <Sparkles className="h-4 w-4" /> {name ?? t("eyebrow")}
          </p>
          <h1 className="mt-3 font-display text-5xl font-semibold tracking-tight sm:text-6xl">{t("title")}</h1>
          <p className="mt-4 text-lg text-ink-soft">{t("lede")}</p>
        </motion.div>

        {tags.length > 0 && (
          <div className="mt-10 flex flex-wrap gap-2">
            {[null, ...tags].map((x) => (
              <button
                key={x ?? "all"}
                onClick={() => setTag(x)}
                aria-pressed={tag === x}
                className={`rounded-full px-4 py-2 text-sm font-bold capitalize transition ${tag === x ? "clay-primary" : "clay-control text-ink"}`}
              >
                {x ?? t("all")}
              </button>
            ))}
          </div>
        )}

        {picks === undefined ? (
          <p className="mt-16 text-ink-soft">{t("loading")}</p>
        ) : shown.length === 0 ? (
          <p className="mt-16 text-ink-soft">{t("empty")}</p>
        ) : (
          <motion.div layout className="mt-8 grid grid-cols-1 justify-items-center gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {shown.map((p, n) => (
                <motion.div
                  key={p.id}
                  layout
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: Math.min(n, 9) * 0.05, duration: 0.4, ease: "easeOut" }}
                  className={p.featured && n === 0 && !tag ? "sm:col-span-2 sm:justify-self-stretch" : ""}
                >
                  {p.featured && n === 0 && !tag ? <HeroPick pick={p} /> : <PickCard pick={p} />}
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
        <Disclosure className="mt-12 text-ink-soft" />
      </div>
    </div>
  );
}

/** The first featured pick on /picks: wide, magazine-style. */
function HeroPick({ pick }: { pick: GiftPick }) {
  const t = useTranslations("picks");
  return (
    <a
      href={shopUrl(pick)}
      target="_blank"
      rel="noopener sponsored"
      className="group relative grid h-full min-h-[440px] overflow-hidden clay-surface rounded-[32px] p-3 sm:grid-cols-[1.2fr_1fr]"
    >
      <PickImage pick={pick} className="min-h-[260px] rounded-[24px]" />
      <div className="relative flex flex-col justify-end p-7">
        {pick.badge && (
          <span className="mb-auto self-start rounded-full clay-peach px-3 py-1 text-xs font-extrabold tracking-wide text-ink uppercase">{pick.badge}</span>
        )}
        {pick.brand && <p className="mt-6 text-xs font-extrabold tracking-[0.18em] text-rose uppercase">{pick.brand}</p>}
        <p className="mt-1 font-display text-3xl leading-tight font-semibold">{pick.title}</p>
        {pick.note && <p className="mt-3 leading-relaxed text-ink-soft italic">“{pick.note}”</p>}
        <div className="mt-6 flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 clay-primary rounded-full px-5 py-2.5 font-extrabold transition-transform group-hover:translate-x-1">
            {t("shop")} <ArrowUpRight className="h-4 w-4" />
          </span>
          <Price pick={pick} />
        </div>
      </div>
    </a>
  );
}
