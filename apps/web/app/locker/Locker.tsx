"use client";

import { LockerAvatar, LockerViewer, ProfilePhoto } from "@/components/ProfilePhoto";

import {
  HOLIDAYS,
  PAYMENT_APPS,
  PAYMENT_APP_NAMES,
  paymentHandleLabel,
  paymentLink,
  type PaymentHandles,
  eventLabel,
  holidayName,
  holidayWhen,
  occasionName,
  sizeValueLabel,
  convertShoe,
  daysUntil,
  describeDays,
  filterPeopleByName,
  formatAddress,
  formatPartialDate,
  isGifted,
  linkTitle,
  smsHref,
  isStale,
  nextEvent,
  sortPeople,
  summarizeSizes,
  upcomingEvents,
  upcomingEventsFor,
  upcomingMilestone,
  withGifted,
  DEFAULT_SHARES,
  isEmailish,
  type ConnectionShares,
  type UpcomingEvent,
  type HolidayId,
  type PeopleSort,
  type Person,
} from "@mgl/core";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { Maximize2, Minimize2, Baby, Check, Trash2, ImagePlus, Sparkles, Wallet, CalendarHeart, Copy, ExternalLink, Gift, Link2, Lock, MessageCircle, Share2, Unlink, MapPin, Pencil, Plus, QrCode, Ruler, Search, UserPlus, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ClayGift } from "@/components/ClayGift";
import { QrSvg } from "@/components/QrSvg";
import { Button, ChipGroup, inputCls } from "@/components/ui";
import { AskDetails } from "./AskDetails";
import { EventIcon } from "./EventIcon";
import { HolidayLists } from "./HolidayLists";
import { authMode, useUser } from "@/lib/auth";
import { useAsync } from "@/lib/exchanges";
import { listLockerPeople, removeLockerPerson, updateOwnerFields, type OwnerFields } from "@/lib/invites";
import { addSelfWish, getSelfProfile, loadOrClaimSelf } from "@/lib/self";
import { askToConnect, connectionsEnabled, endConnection, sendConnectRequest, sharesBack } from "@/lib/connections";
import { ConnectRequests } from "@/components/ConnectRequests";
import { ProfileNudge } from "@/components/ProfileNudge";
import { PicksForPerson, PicksShelf } from "@/components/picks/Picks";
import { PersonGallery } from "@/components/gallery/PersonGallery";
import { ShareToggles } from "@/components/ShareToggles";
import { GiftLock } from "@/components/GiftLock";
import { useDB } from "@/lib/store";
import { LockerCalendar } from "./LockerCalendar";
import { useLocale, useTranslations } from "next-intl";
import { useIntlTag, useTr } from "@/lib/i18n";
import { GiftFinder } from "./GiftFinder";
import { PersonPhotos } from "./PersonPhotos";
import { photosEnabled } from "@/lib/gifts";
import { ColorChips } from "@/components/ColorChips";

const hero = { type: "spring", stiffness: 260, damping: 30 } as const;

export function Locker() {
  const user = useUser();
  const t = useTranslations("locker");
  const ta = useTranslations("account");
  const ta2 = useTranslations("addPerson");
  const tr = useTr();
  const localPeople = useDB((db) => db.people);
  const { data: remotePeople, loading: loadingPeople, reload: reloadPeople } = useAsync(async () => (authMode === "amplify" && user ? listLockerPeople() : null), [user?.sub]);
  const basePeople = authMode === "amplify" ? (remotePeople ?? []) : localPeople;
  // Owner edits (holiday tags, notes) show immediately and are saved in the background.
  const [edits, setEdits] = useState<Record<string, Partial<Person>>>({});
  const people = useMemo(() => basePeople.map((p) => (edits[p.id] ? { ...p, ...edits[p.id] } : p)), [basePeople, edits]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const cards = useWideScreen();
  const [holidaysOpen, setHolidaysOpen] = useState(false);

  /** Optimistically apply, then save; roll back and rethrow if the save fails. */
  const saveOwner = async (id: string, changes: OwnerFields) => {
    const before = edits[id];
    setEdits((e) => ({ ...e, [id]: { ...e[id], ...changes } }));
    try {
      await updateOwnerFields(id, changes);
    } catch (err) {
      setEdits((e) => ({ ...e, [id]: before ?? {} }));
      throw err;
    }
  };
  const open = people.find((p) => p.id === openId) ?? null;
  /** Fields already saved elsewhere (photos, gift lists): just show them. */
  const patchLocal = (id: string, changes: Partial<Person>) => setEdits((e) => ({ ...e, [id]: { ...e[id], ...changes } }));
  const toggleGift = (p: Person, e: UpcomingEvent) => saveOwner(p.id, { gifted: withGifted(p, e, !isGifted(p, e)) }).catch(() => {});
  // Their own profile (claimed from a recent invite in this browser, if they just signed up).
  const { data: self } = useAsync(async () => (user ? loadOrClaimSelf(user.sub) : null), [user?.sub]);

  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<PeopleSort>("next");
  const shown = useMemo(() => sortPeople(filterPeopleByName(people, query), sort), [people, query, sort]);
  const upcoming = useMemo(() => upcomingEvents(people)[0], [people]);

  // Coming back from editing someone (/locker?open=<id>) reopens their card.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("open");
    if (!id) return;
    setOpenId(id);
    params.delete("open");
    window.history.replaceState(null, "", `${window.location.pathname}${params.size ? `?${params}` : ""}`);
  }, []);

  useEffect(() => {
    // The gift finder sits on top of the card and closes first.
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector("[data-gift-finder]")) return;
      if (expanded) setExpanded(false);
      else setOpenId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, expanded]);

  if (authMode === "amplify" && user === null)
    return (
      <div className="mx-auto max-w-md px-5 py-16 text-center">
        <h1 className="font-display text-4xl font-semibold">{t("signedOutTitle")}</h1>
        <p className="mt-2 text-ink-soft">{t("signedOutBody")}</p>
        <div className="mt-6">
          <Button href="/sign-in?next=/locker">{t("signIn")}</Button>
        </div>
      </div>
    );

  return (
    <LockerViewer.Provider value={user}>
    <div className="mx-auto max-w-6xl px-5 pb-36">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-5xl font-semibold tracking-tight">{t("title")}</h1>

        </div>
        {/* Empty lockers get the invite button in the welcome card instead. */}
        {people.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <Button href="/invite">
              <Plus className="h-4 w-4" /> {t("invite")}
            </Button>
            <Button href="/locker/add" variant="soft">
              <UserPlus className="h-4 w-4" /> {ta2("button")}
            </Button>
          </div>
        )}
      </div>

      {upcoming && (
        <button
          type="button"
          onClick={() => setOpenId(upcoming.personId)}
          className="clay-aqua clay-landscape mb-8 flex min-h-[200px] w-full items-center justify-between gap-1 rounded-[36px] px-6 py-7 text-left sm:min-h-[230px] sm:px-10"
        >
          <span className="relative block min-w-0 flex-1">
            <span className="mb-2 block text-sm font-extrabold sm:text-base">{t("comingUp")}</span>
            <span className="block max-w-xl text-balance font-display text-3xl leading-tight font-semibold sm:text-5xl">
              {occasionName(upcoming.personName, upcoming, tr)}
            </span>
            <span className="clay-control mt-4 inline-block rounded-full px-4 py-2 text-sm font-extrabold sm:text-base">
              {upcoming.days === 0 ? t("isToday") : describeDays(upcoming.days, tr)}
            </span>
          </span>
          <ClayGift className="relative w-[34%] max-w-[210px] shrink-0" />
        </button>
      )}

      {user && connectionsEnabled && <ConnectRequests />}

      {people.length === 0 && !(authMode === "amplify" && (user === undefined || loadingPeople)) && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass mx-auto mt-6 max-w-xl rounded-[32px] p-10 text-center shadow-soft"
        >
          <span className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-3xl bg-blush">
            <Gift className="h-8 w-8 text-ink" strokeWidth={2.2} />
          </span>
          <h2 className="font-display text-3xl font-semibold">{t("emptyTitle")}</h2>
          <p className="mx-auto mt-2 max-w-sm text-ink-soft">{t("emptyBody")}</p>
          <p className="mx-auto mt-3 max-w-sm text-sm font-bold text-ink">{ta2("twoWays")}</p>
          <div className="mt-7 flex flex-wrap justify-center gap-2">
            <Button href="/invite">
              <Plus className="h-4 w-4" /> {t("invite")}
            </Button>
            <Button href="/locker/add" variant="soft">
              <UserPlus className="h-4 w-4" /> {ta2("button")}
            </Button>
          </div>
        </motion.div>
      )}

      {people.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <label className="relative min-w-0 flex-1 basis-64">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-ink-soft" />
            <input
              type="search"
              className={`${inputCls} pl-11`}
              placeholder={t("search")}
              aria-label={t("search")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-ink-soft">{t("sort")}</span>
            <ChipGroup<PeopleSort>
              label={t("sortLabel")}
              options={["next", "name"]}
              value={sort}
              onChange={(v) => v && setSort(v)}
              render={(v) => (v === "next" ? t("sortNext") : t("sortName"))}
            />
          </div>
          <button
            type="button"
            onClick={() => setHolidaysOpen(true)}
            className="clay-control rounded-full px-4 py-2.5 text-[15px] font-bold text-ink"
          >
            🎄 {t("holidays")}
          </button>
        </div>
      )}

      {user && !loadingPeople && (
        <div className={people.length ? "" : "mx-auto mt-5 max-w-xl"}>
          <SelfCard self={self ?? null} />
        </div>
      )}

      <HolidayLists open={holidaysOpen} people={people} onClose={() => setHolidaysOpen(false)} onSave={saveOwner} />

      <LayoutGroup>
        {people.length > 0 && shown.length === 0 && (
          <p className="rounded-3xl bg-white/70 p-8 text-center text-ink-soft">{t("noMatch", { query: query.trim() })}</p>
        )}
        {/* Phones: one row per person. Wider screens: a grid of cards (2 columns, 3 on laptops). */}
        {people.length > 0 && <h2 className="mb-4 mt-7 font-display text-3xl font-semibold">{t("yourPeople")}</h2>}
        <ul className={cards ? "grid grid-cols-2 gap-4 lg:grid-cols-3" : "grid grid-cols-1 gap-3"}>
          {shown.map((p, i) => (
            <li key={p.id}>
              {cards ? (
                <PersonCard person={p} index={i} hidden={openId === p.id} onOpen={() => setOpenId(p.id)} onToggleGift={(e) => toggleGift(p, e)} />
              ) : (
                <PersonRow person={p} index={i} hidden={openId === p.id} onOpen={() => setOpenId(p.id)} onToggleGift={(e) => toggleGift(p, e)} />
              )}
            </li>
          ))}
        </ul>

        {people.length > 0 && <LockerCalendar people={people} onOpenPerson={setOpenId} onToggleGift={toggleGift} />}

        <AnimatePresence>
          {open && (
            <>
              <motion.div
                key="scrim"
                className="fixed inset-0 z-40 bg-ink/25 backdrop-blur-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => { setExpanded(false); setOpenId(null); }}
              />
              <div className="pointer-events-none fixed inset-0 z-50 grid grid-cols-[minmax(0,1fr)] place-items-center">
                <motion.article
                  layoutId={`card-${open.id}`}
                  transition={hero}
                  className={`pointer-events-auto relative overflow-y-auto bg-cream shadow-lift motion-safe:transition-[width,max-height,border-radius] motion-safe:duration-300 md:overflow-hidden ${expanded ? "max-h-dvh w-full" : "max-h-[92dvh] w-[min(64rem,calc(100%_-_2rem))]"}`}
                  style={{ borderRadius: expanded ? 0 : 32 }}
                  role="dialog"
                  aria-modal
                  aria-label={open.name}
                >
                  <button
                    type="button"
                    className="clay-control absolute top-4 right-16 z-10 grid size-10 place-items-center rounded-full"
                    aria-label={t(expanded ? "restoreWindow" : "expandDetail")}
                    aria-expanded={expanded}
                    onClick={() => setExpanded(v => !v)}
                  >
                    {expanded ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
                  </button>
                  <PersonDetail
                    expanded={expanded}
                    person={open}
                    onClose={() => { setExpanded(false); setOpenId(null); }}
                    onSaveOwner={(changes) => saveOwner(open.id, changes)}
                    onToggleGift={(e) => toggleGift(open, e)}
                    onConnectionChanged={reloadPeople}
                    onLocalChange={(changes) => patchLocal(open.id, changes)}
                    onRemove={async () => {
                      await removeLockerPerson(open);
                      setExpanded(false);
                      setOpenId(null);
                      reloadPeople();
                    }}
                  />
                </motion.article>
              </div>
            </>
          )}
        </AnimatePresence>
      </LayoutGroup>

      {user && (
        <p className="mt-12 text-center text-sm">
          <a href="/locker/account" className="font-bold text-ink-soft underline hover:text-ink">
            {ta("section")}
          </a>
        </p>
      )}
      <PicksShelf />
    </div>
    </LockerViewer.Provider>
  );
}

/** True on screens 640px and wider (tablets, laptops), where the locker shows cards. */
function useWideScreen(): boolean {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)");
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return wide;
}

/** One person as a card in the locker grid: their color on top, sizes as chips, the next date and gift lock below. */
function PersonCard({
  person: p,
  index,
  hidden,
  onOpen,
  onToggleGift,
}: {
  person: Person;
  index: number;
  hidden: boolean;
  onOpen: () => void;
  onToggleGift: (e: UpcomingEvent) => void;
}) {
  const next = nextEvent(p);
  const t = useTranslations("locker");
  const tr = useTr();
  const tag = useIntlTag();
  const sizes = (summarizeSizes(p.sizes, tr) || "").split(" · ").filter(Boolean);
  const live = p.linked && !p.linked.ended;
  return (
    <motion.div
      layoutId={`card-${p.id}`}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: hidden ? 0 : 1, y: 0 }}
      transition={{ ...hero, delay: hidden ? 0 : Math.min(index, 12) * 0.035 }}
      whileHover={{ y: -4 }}
      className="glass relative flex h-full w-full flex-col overflow-hidden text-left shadow-soft"
      style={{ borderRadius: 26 }}
    >
      {/* The whole card opens the person; the lock sits above it as its own button. */}
      <button type="button" onClick={onOpen} aria-label={t("open", { name: p.name })} className="absolute inset-0 z-[1] rounded-[26px]" />
      <motion.div layoutId={`bg-${p.id}`} className="absolute -top-8 -left-8 h-36 w-[70%] rounded-[45%]" style={{ background: `linear-gradient(135deg, ${p.color}, color-mix(in srgb, ${p.color}, #fcf3e7 55%))` }} />

      <div className="relative flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <motion.div layoutId={`avatar-${p.id}`} transition={hero} className="shrink-0">
            <LockerAvatar person={p} size={60} />
          </motion.div>
          <div className="flex flex-wrap justify-end gap-1.5 text-xs font-bold text-ink-soft">
            {p.kind === "child" && <span className="rounded-full bg-mint px-2.5 py-1">{t("managed")}</span>}
            {live && <LiveBadge />}
            {isStale(p) && <span className="rounded-full bg-butter px-2.5 py-1">{t("outgrown")}</span>}
          </div>
        </div>

        <motion.h3 layoutId={`name-${p.id}`} transition={hero} className="mt-3 truncate font-display text-2xl font-semibold">
          {p.name}
        </motion.h3>
        <p className="truncate text-sm text-ink-soft">{p.relationship ?? (p.kind === "child" ? t("child") : t("connection"))}</p>

        {sizes.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {sizes.slice(0, 4).map((x) => (
              <span key={x} className="clay-control rounded-full px-2.5 py-1 text-xs font-bold text-ink">
                {x}
              </span>
            ))}
          </div>
        )}

        <div className="min-h-4 flex-1" />
        <div className="flex items-center gap-3 border-t border-lavender/40 pt-4">
          <div className="min-w-0 flex-1">
            {next ? (
              <>
                <p className="flex items-center gap-1.5 truncate text-sm font-bold text-ink">
                  <EventIcon kind={next.kind} holidayId={next.holidayId} className="h-4 w-4 shrink-0 text-rose" />
                  <span className="truncate">{eventLabel(next, tr)}</span>
                </p>
                <p className={`truncate text-sm ${next.days <= 7 ? "font-bold text-rose-deep" : "text-ink-soft"}`}>
                  {next.date.toLocaleDateString(tag, { month: "short", day: "numeric" })} · {describeDays(next.days, tr)}
                </p>
              </>
            ) : (
              <p className="text-sm text-ink-soft">{t("noDates")}</p>
            )}
          </div>
          {next && (
            <div className="relative z-[2] shrink-0">
              <GiftLock locked={isGifted(p, next)} onToggle={() => onToggleGift(next)} label={occasionName(p.name, next, tr)} size={38} />
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function PersonRow({
  person: p,
  index,
  hidden,
  onOpen,
  onToggleGift,
}: {
  person: Person;
  index: number;
  hidden: boolean;
  onOpen: () => void;
  onToggleGift: (e: UpcomingEvent) => void;
}) {
  const next = nextEvent(p);
  const t = useTranslations("locker");
  const tr = useTr();
  const tag = useIntlTag();
  return (
    <motion.div
      layoutId={`card-${p.id}`}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: hidden ? 0 : 1, y: 0 }}
      transition={{ ...hero, delay: hidden ? 0 : Math.min(index, 10) * 0.04 }}
      whileHover={{ y: -3 }}
      className="glass relative flex w-full items-center gap-4 overflow-hidden p-4 text-left shadow-soft sm:p-5"
      style={{ borderRadius: 24 }}
    >
      {/* The whole card opens the person; the lock sits above it as its own button. */}
      <button type="button" onClick={onOpen} aria-label={t("open", { name: p.name })} className="absolute inset-0 z-[1] rounded-[24px]" />
      <motion.div
        layoutId={`bg-${p.id}`}
        className="absolute -inset-y-10 -left-7 w-[38%] rounded-[45%]"
        style={{ background: `linear-gradient(120deg, ${p.color}, color-mix(in srgb, ${p.color}, #fcf3e7 65%))` }}
      />
      <motion.div layoutId={`avatar-${p.id}`} transition={hero} className="relative shrink-0">
        <LockerAvatar person={p} size={52} />
      </motion.div>
      <div className="relative min-w-0 flex-1">
        <motion.h3 layoutId={`name-${p.id}`} transition={hero} className="truncate font-display text-xl font-semibold">
          {p.name}
        </motion.h3>
        <p className="truncate text-sm text-ink-soft">
          {p.relationship ?? (p.kind === "child" ? t("child") : t("connection"))}
          {summarizeSizes(p.sizes, tr) ? ` · ${summarizeSizes(p.sizes, tr)}` : ""}
        </p>
        {/* Phones: the next date sits under the name so the name keeps its room. */}
        {next && (
          <p className={`mt-0.5 flex items-center gap-1.5 text-sm sm:hidden ${next.days <= 7 ? "font-bold text-rose-deep" : "text-ink-soft"}`}>
            <EventIcon kind={next.kind} holidayId={next.holidayId} className="h-3.5 w-3.5 shrink-0 text-rose" />
            <span className="truncate">
              {eventLabel(next, tr)} · {next.date.toLocaleDateString(tag, { month: "short", day: "numeric" })} · {describeDays(next.days, tr)}
            </span>
          </p>
        )}
        <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs font-bold text-ink-soft empty:hidden sm:hidden">
          {isStale(p) && <span className="rounded-full bg-butter px-2.5 py-1">{t("outgrown")}</span>}
          {p.linked && !p.linked.ended && <LiveBadge />}
        </div>
      </div>
      <div className="relative hidden shrink-0 gap-1.5 text-xs font-bold text-ink-soft sm:flex">
        {p.kind === "child" && <span className="rounded-full bg-mint px-2.5 py-1">{t("managed")}</span>}
        {p.linked && !p.linked.ended && <LiveBadge />}
        {isStale(p) && <span className="rounded-full bg-butter px-2.5 py-1">{t("outgrown")}</span>}
      </div>
      <div className={`relative shrink-0 text-right ${next ? "hidden sm:block" : ""}`}>
        {next ? (
          <>
            <p className="flex items-center justify-end gap-1.5 text-sm font-bold text-ink">
              <EventIcon kind={next.kind} holidayId={next.holidayId} className="h-4 w-4 text-rose" />
              {eventLabel(next, tr)}
            </p>
            <p className={`text-sm ${next.days <= 7 ? "font-bold text-rose-deep" : "text-ink-soft"}`}>
              {next.date.toLocaleDateString(tag, { month: "short", day: "numeric" })} · {describeDays(next.days, tr)}
            </p>
          </>
        ) : (
          <p className="text-sm text-ink-soft">{t("noDates")}</p>
        )}
      </div>
      {next && (
        <div className="relative z-[2] -my-1 -mr-1 shrink-0">
          <GiftLock locked={isGifted(p, next)} onToggle={() => onToggleGift(next)} label={occasionName(p.name, next, tr)} size={38} />
        </div>
      )}
    </motion.div>
  );
}

/** The user's own profile: what they share in gift exchanges. */
function SelfCard({ self: loaded }: { self: Person | null }) {
  const t = useTranslations("locker");
  const tg = useTranslations("gifts");
  const tcc = useTranslations("connectCode");
  const tr = useTr(); // hooks run on every render, never only once the profile has loaded
  const user = useUser();
  // Local copy so new photos, wishes and idea lists show without a reload.
  const [self, setSelf] = useState<Person | null>(loaded);
  useEffect(() => setSelf(loaded), [loaded]);
  const [finding, setFinding] = useState(false);
  const [showPhotos, setShowPhotos] = useState(false);
  const sizes = self ? summarizeSizes(self.sizes, tr) : "";
  return (
    <div className="mb-5 glass rounded-3xl p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-4">
        {user && <ProfilePhoto user={user} />}
        <div className="min-w-0 flex-1 basis-56">
          <p className="font-bold">
            {self ? t("self.title") : t("self.addTitle")}
            {self && connectionsEnabled && (
              <a href="/locker/sharing" className="ml-2 text-sm font-bold text-plum underline">
                {t("self.whoCanSee")}
              </a>
            )}
          </p>
          <p className="truncate text-sm text-ink-soft">{self ? sizes || t("self.noSizes") : t("self.addBody")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {self && (
            <Button onClick={() => setFinding(true)}>
              <Sparkles className="h-4 w-4" /> {tg("forMe")}
            </Button>
          )}
          {self && photosEnabled && (
            <Button variant="soft" onClick={() => setShowPhotos((v) => !v)} aria-expanded={showPhotos}>
              <ImagePlus className="h-4 w-4" /> {t("self.photos", { n: self.photos?.length ?? 0 })}
            </Button>
          )}
          <Button href="/locker/me" variant="soft">
            <Pencil className="h-4 w-4" /> {self ? t("self.edit") : t("self.add")}
          </Button>
          {self && connectionsEnabled && (
            <Button href="/locker/connect" variant="soft">
              <QrCode className="h-4 w-4" /> {tcc("button")}
            </Button>
          )}
        </div>
      </div>
      {self && <ProfileNudge self={self} />}
      {self && showPhotos && (
        <div className="mt-4">
          <PersonPhotos person={self} onChange={(photos) => setSelf((s) => (s ? { ...s, photos } : s))} />
        </div>
      )}
      <AnimatePresence>
        {finding && self && (
          <GiftFinder
            person={self}
            onClose={() => setFinding(false)}
            onSaved={(giftIdeas) => setSelf((s) => (s ? { ...s, giftIdeas } : s))}
            onAddWish={async (idea) => {
              if (!user || !self) return;
              setSelf(await addSelfWish(user.sub, self, idea.title));
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

type OwnerChanges = OwnerFields;

function PersonDetail({
  expanded,
  person: p,
  onClose,
  onSaveOwner,
  onToggleGift,
  onConnectionChanged,
  onLocalChange,
  onRemove,
}: {
  person: Person;
  onClose: () => void;
  expanded: boolean;
  onSaveOwner: (changes: OwnerChanges) => Promise<void>;
  onToggleGift: (e: UpcomingEvent) => void;
  onConnectionChanged: () => void;
  onLocalChange: (changes: Partial<Person>) => void;
  onRemove: () => Promise<void>;
}) {
  const t = useTranslations("locker.detail");
  const tg = useTranslations("gifts");
  const [finding, setFinding] = useState(false);
  const tr = useTr();
  const tag = useIntlTag();
  const comingUp = upcomingEventsFor(p).slice(0, 5);
  const shoe = p.sizes.shoe && p.sizes.fit ? convertShoe(p.sizes.shoe, p.sizes.fit) : null;
  const v = (x: string | undefined) => (x ? sizeValueLabel(x, tr) : undefined);
  const sizes: [string, string | undefined][] = [
    [t("size.section"), p.sizes.fit ? tr(`core.fit.${p.sizes.fit}`) : undefined],
    [t("size.top"), v(p.sizes.top)],
    [t("size.pants"), p.sizes.waist ? `${p.sizes.waist} × ${p.sizes.inseam ?? "?"}` : v(p.sizes.womensNumeric ?? p.sizes.bottomAlpha)],
    [t("size.dress"), v(p.sizes.dress)],
    [t("size.outerwear"), v(p.sizes.outerwear)],
    [t("size.shoe"), p.sizes.shoe ? `${p.sizes.shoe}${p.sizes.shoeWidth && p.sizes.shoeWidth !== "Regular" ? ` ${tr(`core.shoeWidth.${p.sizes.shoeWidth}`)}` : ""}` : undefined],
    [t("size.foot"), p.sizes.footLengthCm ? `${p.sizes.footLengthCm} cm` : undefined],
    [t("size.ring"), p.sizes.ring?.toString()],
    [t("size.hat"), v(p.sizes.hat)],
  ];

  // Details column follows the hero ~250ms later, sliding in from the right.
  const EASE = [0.16, 1, 0.3, 1] as const;
  const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 0.28 } } };
  const item = { hidden: { opacity: 0, x: 48 }, show: { opacity: 1, x: 0, transition: { duration: 0.7, ease: EASE } } };

  return (
    <div className={`relative grid motion-safe:transition-[height] motion-safe:duration-300 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] ${expanded ? "min-h-dvh md:h-dvh" : "md:h-[min(720px,92dvh)]"}`}>
      <button onClick={onClose} className="absolute top-4 right-4 z-10 grid h-10 w-10 place-items-center rounded-full clay-control" aria-label={t("close")}>
        <X className="h-5 w-5" />
      </button>

      <div className="relative flex flex-col items-center justify-center-safe overflow-y-auto px-7 pt-16 pb-12 text-center">
        <motion.div layoutId={`bg-${p.id}`} className="absolute inset-0" style={{ background: `radial-gradient(115% 90% at 25% 10%, #FCF3E7, color-mix(in srgb, ${p.color} 40%, #D4E3D1) 85%)` }} />
        <span className="clay absolute top-[14%] left-[14%] h-8 w-8" style={{ ["--clay" as string]: "#F9EFE2" }} />
        <span className="clay absolute right-[16%] bottom-[18%] h-5 w-5" style={{ ["--clay" as string]: "#A7C8C7" }} />
        <motion.div layoutId={`avatar-${p.id}`} transition={hero} className="relative drop-shadow-[0_24px_30px_rgba(120,90,90,0.25)]">
          <LockerAvatar person={p} editable size={148} />
        </motion.div>
        <motion.h2 layoutId={`name-${p.id}`} transition={hero} className="relative mt-6 font-display text-4xl font-semibold md:text-5xl">
          {p.name}
        </motion.h2>
        <p className="relative mt-1 text-ink-soft">{p.relationship}</p>
        <motion.button
          type="button"
          onClick={() => setFinding(true)}
          whileHover={{ y: -3, scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          className="relative mt-5 inline-flex items-center gap-2 rounded-full clay-primary px-6 py-3 font-bold"
        >
          <Sparkles className="h-4 w-4" /> {p.giftIdeas ? tg("open") : tg("find")}
        </motion.button>
        <a
          href={`/locker/edit?id=${encodeURIComponent(p.id)}`}
          className="relative mt-3 inline-flex items-center gap-1.5 rounded-full clay-control px-4 py-2 text-sm font-bold text-ink"
        >
          <Pencil className="h-3.5 w-3.5" /> {t("edit")}
        </a>
        {connectionsEnabled && <AskDetails key={p.id} person={p} />}
        {connectionsEnabled && p.kind === "adult" && <ConnectionPanel person={p} onChanged={onConnectionChanged} />}
      </div>

      <div className="relative bg-surface px-7 pt-8 pb-10 md:overflow-y-auto md:px-10 md:pt-20">
        <motion.div variants={stagger} initial="hidden" animate="show" className="grid gap-6">
          {isStale(p) && (
            <motion.div variants={item} className="flex items-center gap-3 rounded-2xl bg-butter/70 p-4 text-sm">
              <Baby className="h-5 w-5 shrink-0" /> {t("stale")}
            </motion.div>
          )}

          <motion.section variants={item}>
            <SectionTitle icon={Ruler}>{t("sizes")}</SectionTitle>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,7rem),1fr))] gap-2">
              {sizes
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="rounded-2xl clay-control p-3 [overflow-wrap:anywhere]">
                    <p className="text-xs font-bold text-ink-soft">{k}</p>
                    <p className="font-display text-xl font-semibold">{v}</p>
                  </div>
                ))}
            </div>
            {shoe && (
              <p className="mt-2 text-sm text-ink-soft">
                {t("shoeApprox")} ≈ UK {shoe.UK} · EU {shoe.EU} · BR {shoe.BR} · MX {shoe.MX} · CO {shoe.CO} · JP {shoe.JP}
              </p>
            )}
          </motion.section>

          {(p.birthday || p.anniversary) && (
            <motion.section variants={item}>
              <SectionTitle icon={CalendarHeart}>{t("dates")}</SectionTitle>
              <div className="grid gap-2 sm:grid-cols-2">
                {(
                  [
                    [tr("core.events.birthday"), p.birthday, "turns"],
                    [tr("core.events.anniversary"), p.anniversary, "years"],
                  ] as const
                ).map(([label, d, verb]) =>
                  d ? (
                    <div key={label} className="rounded-2xl clay-control p-4">
                      <p className="text-xs font-bold text-ink-soft">{label}</p>
                      <p className="font-display text-xl font-semibold">{formatPartialDate(d, tr)}</p>
                      <p className="text-sm text-ink-soft">
                        {describeDays(daysUntil(d), tr)}
                        {upcomingMilestone(d) ? ` · ${t(verb, { n: upcomingMilestone(d)! })}` : ""}
                      </p>
                    </div>
                  ) : null,
                )}
              </div>
            </motion.section>
          )}

          {comingUp.length > 0 && (
            <motion.section variants={item}>
              <SectionTitle icon={Gift}>{t("checklist")}</SectionTitle>
              <ul className="grid grid-cols-1 gap-2">
                {comingUp.map((e) => {
                  const done = isGifted(p, e);
                  return (
                    <li key={`${e.kind}-${e.label}`} className={`flex items-center gap-3 rounded-2xl clay-control p-3 transition-opacity ${done ? "opacity-80" : ""}`}>
                      <EventIcon kind={e.kind} holidayId={e.holidayId} className="h-4 w-4 text-rose" />
                      <span className="min-w-0 flex-1">
                        <span className={`block font-bold ${done ? "text-ink-soft line-through decoration-rose/60" : ""}`}>{eventLabel(e, tr)}</span>
                        <span className="text-sm text-ink-soft">
                          {e.date.toLocaleDateString(tag, { month: "short", day: "numeric" })} · {describeDays(e.days, tr)}
                        </span>
                      </span>
                      <GiftLock locked={done} onToggle={() => onToggleGift(e)} label={occasionName(p.name, e, tr)} showText size={28} />
                    </li>
                  );
                })}
              </ul>
              <p className="mt-1.5 text-xs text-ink-soft">{t("lockedSkip")}</p>
            </motion.section>
          )}

          <motion.section variants={item}>
            <OwnerSection person={p} onSave={onSaveOwner} />
            {photosEnabled && p.kind === "adult" && (
              <div className="mt-3">
                <PersonPhotos person={p} onChange={(photos) => onLocalChange({ photos })} />
              </div>
            )}
          </motion.section>

          {p.address && (
            <motion.section variants={item}>
              <SectionTitle icon={MapPin}>{t("shipTo")}</SectionTitle>
              <div className="relative rounded-2xl clay-control p-4">
                <address className="pr-24 not-italic">
                  {[p.name, ...formatAddress(p.address, "US", tr)].map((line, i) => (
                    <span key={i} className="block">
                      {line}
                    </span>
                  ))}
                </address>
                <CopyAddress lines={[p.address.name?.trim() || p.name, ...formatAddress({ ...p.address, name: undefined }, "", tr)]} />
              </div>
            </motion.section>
          )}

          {p.payments && Object.keys(p.payments).length > 0 && (
            <motion.section variants={item}>
              <SectionTitle icon={Wallet}>{t("money")}</SectionTitle>
              <MoneyGifts handles={p.payments} />
            </motion.section>
          )}

          {p.favorites && (
            <motion.section variants={item}>
              <SectionTitle icon={Gift}>{t("favorites")}</SectionTitle>
              <div className="rounded-2xl clay-control p-4">
                {p.favorites.likes && <p>{p.favorites.likes}</p>}
                {p.favorites.teams && <p className="mt-2 text-sm">🏟️ {t("teams", { v: p.favorites.teams })}</p>}
                {!!p.favorites.colors?.length && <ColorChips colors={p.favorites.colors} className="mt-2" />}
                {p.favorites.avoid && <p className="mt-2 text-sm text-rose-deep">{t("avoid", { v: p.favorites.avoid })}</p>}
                {!!p.favorites.wishlists?.length && <WishlistLinkList links={p.favorites.wishlists} />}
                {!!p.favorites.wishes?.length && (
                  <ol className="mt-3 list-decimal pl-5 text-sm">
                    {p.favorites.wishes.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ol>
                )}
              </div>
            </motion.section>
          )}

          {!!p.gallery?.length && (
            <motion.section variants={item}>
              <PersonGallery person={p} />
            </motion.section>
          )}

          <PicksForPerson person={p} />

          <motion.section variants={item}>
            <RemovePerson person={p} onRemove={onRemove} />
          </motion.section>
        </motion.div>
      </div>
      <AnimatePresence>
        {finding && <GiftFinder person={p} onClose={() => setFinding(false)} onSaved={(giftIdeas) => onLocalChange({ giftIdeas })} />}
      </AnimatePresence>
    </div>
  );
}

/** "Remove from locker", confirmed in place (no browser dialog). */
function RemovePerson({ person: p, onRemove }: { person: Person; onRemove: () => Promise<void> }) {
  const t = useTranslations("locker.detail");
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const live = !!p.linked && !p.linked.ended;
  const go = async () => {
    setBusy(true);
    setError(false);
    try {
      await onRemove();
    } catch {
      setError(true);
      setBusy(false);
    }
  };
  if (!asking)
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-bold text-rose-deep hover:bg-blush/40"
      >
        <Trash2 className="h-4 w-4" /> {t("remove")}
      </button>
    );
  return (
    <div className="rounded-2xl bg-blush/40 p-4 ring-1 ring-rose/30" role="alertdialog" aria-label={t("removeTitle", { name: p.name })}>
      <p className="font-bold">{t("removeTitle", { name: p.name })}</p>
      <p className="mt-1 text-sm text-ink-soft">
        {t("removeBody")}
        {live ? ` ${t("removeLinked")}` : ""}
      </p>
      {error && <p className="mt-2 text-sm font-bold text-rose-deep">{t("removeFailed")}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={go}
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-full bg-rose-deep px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
        >
          <Trash2 className="h-4 w-4" /> {busy ? t("removing") : t("removeYes")}
        </button>
        <Button variant="ghost" onClick={() => setAsking(false)} disabled={busy}>
          {t("cancel")}
        </Button>
      </div>
    </div>
  );
}

/** Holiday tags and a private note: the owner's own info, never shown to the person. */
function OwnerSection({ person: p, onSave }: { person: Person; onSave: (changes: OwnerChanges) => Promise<void> }) {
  const [note, setNote] = useState(p.ownerNote ?? "");
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const t = useTranslations("locker.owner");
  const tr = useTr();
  const tags = new Set(p.holidays ?? []);

  const run = async (changes: OwnerChanges) => {
    setStatus("saving");
    try {
      await onSave(changes);
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  };
  const toggle = (id: HolidayId) => {
    const next = new Set(tags);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    void run({ holidays: [...next] });
  };
  const noteChanged = note.trim() !== (p.ownerNote ?? "").trim();

  return (
    <>
      <SectionTitle icon={Lock}>{t("title")}</SectionTitle>
      <div className="rounded-2xl clay-control p-4">
        <p className="text-sm font-bold text-ink-soft">{t("holidaysFor", { name: p.name.split(" ")[0]! })}</p>
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={t("holidays")}>
          {HOLIDAYS.map((h) => {
            const on = tags.has(h.id);
            return (
              <button
                key={h.id}
                type="button"
                aria-pressed={on}
                aria-label={`${holidayName(h.id, tr)} (${holidayWhen(h.id, tr)})`}
                onClick={() => toggle(h.id)}
                title={holidayWhen(h.id, tr)}
                className={`rounded-full px-3.5 py-2 text-sm font-bold transition-colors ${
                  on ? "clay-primary" : "clay-control text-ink"
                }`}
              >
                {h.emoji} {holidayName(h.id, tr)}
              </button>
            );
          })}
        </div>
        <label className="mt-4 block">
          <span className="text-sm font-bold text-ink-soft">{t("note")}</span>
          <textarea
            className={`${inputCls} mt-1.5 min-h-20 resize-y`}
            placeholder={t("notePlaceholder")}
            value={note}
            maxLength={2000}
            onChange={(e) => setNote(e.target.value)}
            onBlur={() => noteChanged && void run({ ownerNote: note })}
          />
        </label>
        <p className="mt-1.5 text-xs text-ink-soft" aria-live="polite">
          {status === "saving" ? t("saving") : status === "saved" ? t("saved") : status === "error" ? t("error") : p.kind === "child" ? t("onlyYouKids") : t("onlyYou")}
        </p>
      </div>
    </>
  );
}

function SectionTitle({ icon: Icon, children }: { icon: typeof Gift; children: React.ReactNode }) {
  return (
    <h3 className="mb-2.5 flex items-center gap-2 text-sm font-extrabold tracking-wide text-ink-soft uppercase">
      <Icon className="h-4 w-4" /> {children}
    </h3>
  );
}

export function WishlistLinkList({ links }: { links: string[] }) {
  const tr = useTr();
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {links.map((url) => (
        <a
          key={url}
          href={url}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex items-center gap-1.5 rounded-full bg-blush/60 px-3.5 py-1.5 text-sm font-bold text-ink hover:bg-blush"
        >
          {linkTitle(url, tr)} <ExternalLink className="h-3.5 w-3.5" />
        </a>
      ))}
    </div>
  );
}

/** Copies the address one line per field, ready to paste into a store's checkout (e.g. Amazon's "Add a new address"). */
function CopyAddress({ lines }: { lines: string[] }) {
  const t = useTranslations("locker.detail");
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() =>
        navigator.clipboard?.writeText(lines.join("\n")).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        })
      }
      className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-cream px-3 py-1.5 text-xs font-bold ring-1 ring-lavender/60 hover:bg-blush/40"
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} {copied ? t("copied") : t("copyAddress")}
    </button>
  );
}

/** Payment apps they take money gifts on: "Send" opens the app's page, the rest copy. */
function MoneyGifts({ handles }: { handles: PaymentHandles }) {
  const t = useTranslations("locker.detail");
  const [copied, setCopied] = useState<string | null>(null);
  return (
    <ul className="grid grid-cols-1 gap-2">
      {PAYMENT_APPS.filter((app) => handles[app]).map((app) => {
        const handle = handles[app]!;
        const link = paymentLink(app, handle);
        return (
          <li key={app} className="flex items-center gap-3 rounded-2xl clay-control p-3">
            <span className="w-24 shrink-0 text-sm font-bold">{PAYMENT_APP_NAMES[app]}</span>
            <span className="min-w-0 flex-1 truncate text-sm text-ink-soft select-all">{paymentHandleLabel(app, handle)}</span>
            {link ? (
              <a href={link} target="_blank" rel="noopener noreferrer" className="shrink-0 rounded-full bg-ink px-3.5 py-1.5 text-xs font-bold text-white">
                {t("send")}
              </a>
            ) : (
              <button
                type="button"
                onClick={() => navigator.clipboard?.writeText(handle).then(() => setCopied(app))}
                className="shrink-0 rounded-full bg-cream px-3.5 py-1.5 text-xs font-bold ring-1 ring-lavender/60"
              >
                {copied === app ? t("copied") : t("copy")}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function LiveBadge() {
  const t = useTranslations("locker");
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-sky px-2.5 py-1" title={t("liveTitle")}>
      <Link2 className="h-3 w-3" /> {t("live")}
    </span>
  );
}

/** Connected (live) status, or a way to ask the person to connect their own profile. */
function ConnectionPanel({ person: p, onChanged }: { person: Person; onChanged: () => void }) {
  const user = useUser();
  const t = useTranslations("locker.connect");
  const tag = useIntlTag();
  const first = p.name.split(" ")[0]!;
  const [link, setLink] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [setup, setSetup] = useState(false);
  const [shareBack, setShareBack] = useState(true);
  const [backShares, setBackShares] = useState<ConnectionShares>(DEFAULT_SHARES);
  const [stopBoth, setStopBoth] = useState(true);
  const [offeredBack, setOfferedBack] = useState(false);
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const locale = useLocale();
  const live = !!p.linked && !p.linked.ended;
  const { data: self, loading: selfLoading } = useAsync(async () => (user && setup ? getSelfProfile(user.sub) : null), [user?.sub, setup]);
  const { data: mutual } = useAsync(async () => (user && live ? sharesBack(p.linked!.connectionId, user.sub) : false), [user?.sub, live, p.linked?.connectionId]);
  const day = (iso?: string) => (iso ? new Date(iso).toLocaleDateString(tag, { month: "short", day: "numeric" }) : "");

  const ask = async () => {
    if (!user) return;
    setBusy(true);
    setNote(null);
    try {
      const offer = !!self && shareBack;
      const url = await askToConnect(p, user.sub, user.name, offer ? backShares : undefined);
      const to = email.trim();
      if (to) {
        await sendConnectRequest(url, to, locale);
        setSentTo(to);
      }
      setLink(url);
      setOfferedBack(offer);
      setSetup(false);
    } catch (e) {
      setNote(e instanceof Error ? e.message : t("linkFailed"));
    } finally {
      setBusy(false);
    }
  };
  const stop = async () => {
    if (!p.linked) return;
    setBusy(true);
    try {
      await endConnection(p.linked.connectionId, !!mutual && stopBoth);
      onChanged();
    } catch (e) {
      setNote(e instanceof Error ? e.message : t("stopFailed"));
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  };
  const message = link ? t("message", { name: first, link }) : "";

  const pill = "relative mt-4 rounded-2xl clay-surface px-4 py-3 text-sm";
  if (p.linked && !p.linked.ended)
    return (
      <div className={pill}>
        <p className="flex items-center justify-center gap-1.5 font-bold">
          <Link2 className="h-4 w-4 text-plum" /> {t("connected", { name: first })}
        </p>
        <p className="text-ink-soft">
          {t("auto")}
          {p.linked.syncedAt ? ` · ${t("last", { date: day(p.linked.syncedAt) })}` : ""}
          {mutual && ` · ${t("mutual", { name: first })}`}
        </p>
        {confirming ? (
          <div className="mt-2">
            <p className="flex flex-wrap items-center justify-center gap-2">
              <span>{t("stopConfirm")}</span>
              <button onClick={stop} disabled={busy} className="rounded-full bg-ink px-3 py-1 font-bold text-white">
                {t("stop")}
              </button>
              <button onClick={() => setConfirming(false)} className="rounded-full px-3 py-1 font-bold text-ink-soft">
                {t("cancel")}
              </button>
            </p>
            {mutual && (
              <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-ink-soft">
                <input type="checkbox" checked={stopBoth} onChange={(e) => setStopBoth(e.target.checked)} className="h-4 w-4 accent-plum" />
                {t("stopBoth", { name: first })}
              </label>
            )}
          </div>
        ) : (
          <button onClick={() => setConfirming(true)} className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-ink-soft hover:text-ink">
            <Unlink className="h-3 w-3" /> {t("stopSyncing")}
          </button>
        )}
        {note && <p className="mt-1 text-xs font-bold text-rose-deep">{note}</p>}
      </div>
    );

  return (
    <div className={pill}>
      {p.linked?.ended && <p className="mb-1 text-ink-soft">{t("ended")}{p.linked.syncedAt ? ` · ${t("lastUpdate", { date: day(p.linked.syncedAt) })}` : ""}</p>}
      {link ? (
        <>
          {sentTo ? (
            <>
              <p className="font-bold">{t("sentTo", { email: sentTo })}</p>
              <p className="text-xs text-ink-soft">{t("sentToBody", { name: first })}</p>
              <p className="mt-2 text-xs font-bold text-ink-soft">{t("orShare")}</p>
            </>
          ) : (
            <p className="font-bold">{t("sendLink", { name: first })}</p>
          )}
          <p className="text-xs text-ink-soft">
            {offeredBack ? t("whenConnectBack") : t("whenConnect")}
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <button
              onClick={() => navigator.clipboard?.writeText(link).then(() => setNote(t("copied")))}
              className="inline-flex items-center gap-1 rounded-full bg-cream px-3 py-1.5 font-bold ring-1 ring-lavender/60"
            >
              <Copy className="h-3.5 w-3.5" /> {t("copy")}
            </button>
            <a href={smsHref(message)} className="inline-flex items-center gap-1 rounded-full bg-cream px-3 py-1.5 font-bold ring-1 ring-lavender/60">
              <MessageCircle className="h-3.5 w-3.5" /> {t("text")}
            </a>
            {typeof navigator !== "undefined" && "share" in navigator && (
              <button
                onClick={() => navigator.share({ text: message }).catch(() => {})}
                className="inline-flex items-center gap-1 rounded-full bg-cream px-3 py-1.5 font-bold ring-1 ring-lavender/60"
              >
                <Share2 className="h-3.5 w-3.5" /> {t("share")}
              </button>
            )}
          </div>
          <div className="mt-3 flex items-center justify-center gap-3">
            <QrSvg value={link} className="h-24 w-24 ring-1 ring-lavender/60" />
            <p className="max-w-40 text-left text-xs text-ink-soft">{t("scan", { name: first })}</p>
          </div>
        </>
      ) : setup ? (
        <div className="text-left">
          <p className="text-center font-bold">{t("ask", { name: first })}</p>
          <p className="text-center text-xs text-ink-soft">{t("askBody")}</p>
          <label className="mt-3 block">
            <span className="text-xs font-bold text-ink-soft">{t("emailLabel", { name: first })}</span>
            <input
              type="email"
              inputMode="email"
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("emailPlaceholder")}
              className="mt-1 w-full rounded-xl bg-cream px-3 py-2 ring-1 ring-lavender/60"
            />
            <span className="mt-1 block text-xs text-ink-soft">{t("emailHint")}</span>
          </label>
          {selfLoading ? (
            <p className="mt-3 text-center text-ink-soft">{t("loading")}</p>
          ) : self ? (
            <>
              <label className="mt-3 flex cursor-pointer items-start gap-2.5 rounded-2xl bg-cream/70 p-3">
                <input type="checkbox" checked={shareBack} onChange={(e) => setShareBack(e.target.checked)} className="mt-0.5 h-4 w-4 accent-plum" />
                <span>
                  <b className="block">{t("shareBack", { name: first })}</b>
                  <span className="text-xs text-ink-soft">{t("shareBackBody")}</span>
                </span>
              </label>
              {shareBack && (
                <div className="mt-2">
                  <p className="mb-1.5 text-xs font-bold text-ink-soft">{t("whatTheySee", { name: first })}</p>
                  <ShareToggles value={backShares} onChange={setBackShares} />
                </div>
              )}
            </>
          ) : (
            <p className="mt-3 rounded-2xl bg-cream/70 p-3 text-xs text-ink-soft">
              {t.rich("noProfile", {
                name: first,
                link: (c) => (
                  <a href="/locker/me?next=/locker" className="font-bold text-plum underline">
                    {c}
                  </a>
                ),
              })}
            </p>
          )}
          <div className="mt-3 flex justify-center gap-2">
            <button
              onClick={ask}
              disabled={busy || selfLoading || (!!self && shareBack && !Object.values(backShares).some(Boolean)) || (!!email.trim() && !isEmailish(email))}
              className="rounded-full bg-ink px-4 py-1.5 font-bold text-white disabled:opacity-50"
            >
              {busy ? t("creating") : email.trim() ? t("sendRequest") : t("create")}
            </button>
            <button onClick={() => setSetup(false)} className="rounded-full px-3 py-1.5 font-bold text-ink-soft">
              {t("cancel")}
            </button>
          </div>
        </div>
      ) : (
        <button onClick={() => setSetup(true)} className="inline-flex items-center gap-1.5 font-bold text-plum hover:underline">
          <Link2 className="h-4 w-4" /> {t("ask", { name: first })}
        </button>
      )}
      {note && <p className="mt-1 text-xs font-bold text-ink-soft">{note}</p>}
    </div>
  );
}
