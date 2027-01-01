import { LockerAvatar } from "@/components/PhotoEditor";
/**
 * Everything about one person: sizes (with conversions), dates, the gift checklist, your private
 * holiday tags and note, where to ship, money gifts, favorites. Used full-screen on narrow
 * windows and as the right-hand pane when the iPhone Duo is unfolded (or on iPad).
 */
import {
  HOLIDAYS,
  PAYMENT_APP_NAMES,
  convertShoe,
  daysUntil,
  describeDays,
  eventLabel,
  formatAddress,
  formatPartialDate,
  isGifted,
  isStale,
  occasionName,
  paymentHandleLabel,
  paymentLink,
  sizeValueLabel,
  upcomingEventsFor,
  upcomingMilestone,
  withGifted,
  DEFAULT_SHARES,
  isEmailish,
  type HolidayId,
  type PaymentApp,
  type Person,
} from "@mgl/core";
import { QrCode } from "./QrCode";
import { askToConnect, connectUrl, sendConnectRequest } from "@mgl/data";
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, Pressable, Share, Text, View } from "react-native";
import Animated, { FadeInDown, ReduceMotion } from "react-native-reanimated";
import { useIntlTag, useLocale, useT, useTr } from "@/lib/i18n";
import { useLayout } from "@/lib/layout";
import { removePerson, saveOwner, useLocker } from "@/lib/store";
import { clayEdge, colors, controlShadow, fonts, shadow } from "@/lib/theme";
import { ClayFace, ClayShapes } from "./ClayArt";
import { GiftLock } from "./GiftLock";
import { AskDetails } from "./AskDetails";
import { PersonPhotos } from "./PersonPhotos";
import { backendEnabled, photosEnabled } from "@/lib/amplify";
import { useUser } from "@/lib/auth";
import { PicksForPerson } from "./Picks";
import { PersonGallery } from "./Gallery";
import { FAVORITE_COLORS } from "./PersonForm";
import { Button, Card, Chip, ErrorText, Icon, Input, SectionTitle, Swatch, styles, tap } from "./ui";

/** `topInset`: room for a transparent navigation bar; the hero color runs underneath it. */
export function PersonDetail({ person: p, paneWidth, onRemoved, topInset = 0 }: { person: Person; paneWidth: number; onRemoved?: () => void; topInset?: number }) {
  const t = useT("locker.detail");
  const tg = useT("gifts");
  const tr = useTr();
  const tag = useIntlTag();
  const { short, tileCols } = useLayout();
  const cols = tileCols(paneWidth - 40);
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
  const shown = sizes.filter(([, x]) => x);
  // Percentage widths follow the pane throughout the expand animation.
  const tileW = (100 - 2 * (cols - 1)) / cols;
  const enter = (i: number) => FadeInDown.delay(50 + Math.min(i, 5) * 45).duration(420).reduceMotion(ReduceMotion.System);
  const toggle = (e: (typeof comingUp)[number]) => saveOwner(p.id, { gifted: withGifted(p, e, !isGifted(p, e)) }).catch(() => {});

  return (
    <View>
      {/* Hero: smaller and side by side when there's little height (folded iPhone Duo, landscape). */}
      <Animated.View
        entering={FadeInDown.duration(420).reduceMotion(ReduceMotion.System)}
        style={{
          backgroundColor: colors.surface,
          overflow: "hidden",
          paddingTop: Math.max(topInset, 16) + (short ? 2 : 12),
          paddingBottom: short ? 18 : 26,
          paddingHorizontal: 20,
          alignItems: "center",
          flexDirection: short ? "row" : "column",
          gap: short ? 16 : 0,
          borderBottomLeftRadius: 32,
          borderBottomRightRadius: 32,
        }}
      >
        <ClayShapes variant="sage" />
        <View style={[shadow, clayEdge, { borderRadius: 80, borderCurve: "continuous", padding: 5, backgroundColor: colors.surface }]}>
          <ClayFace radius={80} depth={4} />
          <LockerAvatar person={p} edit size={short ? 72 : 108} />
        </View>
        <View style={{ alignItems: short ? "flex-start" : "center", flex: short ? 1 : undefined }}>
          <Text style={[styles.h1, { marginTop: short ? 0 : 12, textAlign: short ? "left" : "center" }]} numberOfLines={2}>
            {p.name}
          </Text>
          {!!p.relationship && <Text style={styles.body}>{p.relationship}</Text>}
          {!!p.birthday && (
            <View style={[controlShadow, clayEdge, { marginTop: 8, flexDirection: "row", gap: 6, alignItems: "center", backgroundColor: colors.surface, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 }]}>
              <ClayFace radius={999} depth={3} />
              <Icon name="gift" size={15} />
              <Text style={{ fontFamily: fonts.bold, color: colors.ink, fontSize: 13 }}>{tr("core.events.birthday")}: {formatPartialDate(p.birthday, tr)}</Text>
            </View>
          )}
          <View style={{ flexDirection: "row", gap: 8, marginTop: 12, flexWrap: "wrap", justifyContent: short ? "flex-start" : "center" }}>
            <Button small variant="gradient" icon="sparkles" title={p.giftIdeas ? tg("open") : tg("find")} onPress={() => router.push({ pathname: "/gifts/[id]", params: { id: p.id } })} />
            <Button small variant="soft" icon="pencil" title={t("edit")} onPress={() => router.push({ pathname: "/person/edit", params: { id: p.id } })} />
          </View>
        </View>
      </Animated.View>

      <View style={{ padding: 20, gap: 22 }}>
        {isStale(p) && (
          <View style={{ backgroundColor: colors.butter, borderRadius: 16, padding: 14, flexDirection: "row", gap: 10, alignItems: "center" }}>
            <ClayFace tone="butter" radius={16} depth={4} />
            <Icon name="figure.and.child.holdinghands" size={18} />
            <Text style={[styles.body, { color: colors.ink, flex: 1, fontSize: 14 }]}>{t("stale")}</Text>
          </View>
        )}

        <AskDetails key={p.id} person={p} />

        {shown.length > 0 && (
          <Animated.View entering={enter(0)}>
            <SectionTitle icon="ruler">{t("sizes")}</SectionTitle>
            <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: "2%", rowGap: 8 }}>
              {shown.map(([k, x]) => (
                <View key={k} style={[styles.tile, { width: `${tileW}%`, minHeight: 78, alignItems: "center", justifyContent: "center", gap: 4 }]}>
                  <ClayFace radius={20} depth={5} />
                  <Text style={{ fontFamily: fonts.bold, fontSize: 13, color: colors.inkSoft, textAlign: "center" }}>{k}</Text>
                  <Text style={{ fontFamily: fonts.display, fontSize: 24, color: colors.ink, textAlign: "center" }} numberOfLines={1} adjustsFontSizeToFit>
                    {x}
                  </Text>
                </View>
              ))}
            </View>
            {shoe && (
              <Text style={[styles.body, { marginTop: 8, fontSize: 14 }]}>
                {t("shoeApprox")} ≈ UK {shoe.UK} · EU {shoe.EU} · BR {shoe.BR} · MX {shoe.MX} · CO {shoe.CO} · JP {shoe.JP}
              </Text>
            )}
          </Animated.View>
        )}

        {(p.birthday || p.anniversary) && (
          <Animated.View entering={enter(1)}>
            <SectionTitle icon="calendar">{t("dates")}</SectionTitle>
            <View style={{ flexDirection: paneWidth >= 420 ? "row" : "column", gap: 8 }}>
              {(
                [
                  [tr("core.events.birthday"), p.birthday, "turns"],
                  [tr("core.events.anniversary"), p.anniversary, "years"],
                ] as const
              ).map(([label, d, verb]) =>
                d ? (
                  <View key={label} style={[styles.tile, { flex: 1, padding: 14 }]}>
                    <ClayFace radius={20} depth={5} />
                    <Text style={{ fontFamily: fonts.bold, fontSize: 12, color: colors.inkSoft }}>{label}</Text>
                    <Text style={styles.h3}>{formatPartialDate(d, tr)}</Text>
                    <Text style={[styles.body, { fontSize: 14 }]}>
                      {describeDays(daysUntil(d), tr)}
                      {upcomingMilestone(d) ? ` · ${t(verb, { n: upcomingMilestone(d)! })}` : ""}
                    </Text>
                  </View>
                ) : null,
              )}
            </View>
          </Animated.View>
        )}

        {comingUp.length > 0 && (
          <Animated.View entering={enter(2)}>
            <SectionTitle icon="gift">{t("checklist")}</SectionTitle>
            <View style={{ gap: 8 }}>
              {comingUp.map((e) => {
                const done = isGifted(p, e);
                return (
                  <View key={`${e.kind}-${e.label}`} style={[styles.tile, { flexDirection: "row", alignItems: "center", gap: 12 }]}>
                    <ClayFace radius={20} depth={5} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.strong, done && { color: colors.inkSoft, textDecorationLine: "line-through" }]}>{eventLabel(e, tr)}</Text>
                      <Text style={[styles.body, { fontSize: 14 }]}>
                        {e.date.toLocaleDateString(tag, { month: "short", day: "numeric" })} · {describeDays(e.days, tr)}
                      </Text>
                    </View>
                    <GiftLock locked={done} onToggle={() => toggle(e)} label={occasionName(p.name, e, tr)} showText size={30} />
                  </View>
                );
              })}
            </View>
            <Text style={[styles.body, { fontSize: 12, marginTop: 6 }]}>{t("lockedSkip")}</Text>
          </Animated.View>
        )}

        <Animated.View entering={enter(3)}>
          <OwnerSection person={p} />
          {photosEnabled && p.kind === "adult" && <PersonPhotos person={p} />}
        </Animated.View>

        {p.address && (
          <Animated.View entering={enter(4)}>
            <SectionTitle icon="shippingbox">{t("shipTo")}</SectionTitle>
            <Card>
              {[p.address.name?.trim() || p.name, ...formatAddress({ ...p.address, name: undefined }, "US", tr)].map((line, i) => (
                <Text key={i} style={[styles.body, { color: colors.ink }]}>
                  {line}
                </Text>
              ))}
              <CopyButton
                label={t("copyAddress")}
                done={t("copied")}
                text={[p.address.name?.trim() || p.name, ...formatAddress({ ...p.address, name: undefined }, "", tr)].join("\n")}
              />
            </Card>
          </Animated.View>
        )}

        {p.payments && Object.keys(p.payments).length > 0 && (
          <Animated.View entering={enter(5)}>
            <SectionTitle icon="dollarsign.circle">{t("money")}</SectionTitle>
            <View style={{ gap: 8 }}>
              {(Object.entries(p.payments) as [PaymentApp, string][]).map(([app, handle]) => {
                const link = paymentLink(app, handle);
                return (
                  <View key={app} style={[styles.tile, { flexDirection: "row", alignItems: "center", gap: 10 }]}>
                    <ClayFace radius={20} depth={5} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontFamily: fonts.bold, fontSize: 12, color: colors.inkSoft }}>{PAYMENT_APP_NAMES[app]}</Text>
                      <Text style={styles.strong} selectable>
                        {paymentHandleLabel(app, handle)}
                      </Text>
                    </View>
                    {link ? (
                      <Button small variant="soft" title={t("send")} onPress={() => Linking.openURL(link)} />
                    ) : (
                      <CopyButton label={t("copy")} done={t("copied")} text={handle} small />
                    )}
                  </View>
                );
              })}
            </View>
          </Animated.View>
        )}

        {p.favorites && (
          <Animated.View entering={enter(6)}>
            <SectionTitle icon="heart">{t("favorites")}</SectionTitle>
            <Card style={{ gap: 6 }}>
              {!!p.favorites.likes && <Text style={[styles.body, { color: colors.ink }]}>{p.favorites.likes}</Text>}
              {!!p.favorites.teams && <Text style={[styles.body, { fontSize: 14 }]}>🏟️ {t("teams", { v: p.favorites.teams })}</Text>}
              {!!p.favorites.colors?.length && (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginVertical: 2 }}>
                  {p.favorites.colors.map((c) => {
                    const hex = FAVORITE_COLORS.find(([id]) => id === c)?.[1];
                    return (
                      <View key={c} style={{ flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: colors.white, borderRadius: 999, paddingVertical: 5, paddingLeft: 6, paddingRight: 12 }}>
                        <ClayFace radius={999} depth={3} />
                        {hex && <Swatch color={hex} size={20} />}
                        <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: colors.ink }}>{tr(`colors.${c}`)}</Text>
                      </View>
                    );
                  })}
                </View>
              )}
              {!!p.favorites.avoid && <Text style={[styles.body, { fontSize: 14, color: colors.roseDeep }]}>{t("avoid", { v: p.favorites.avoid })}</Text>}
              {p.favorites.wishlists?.map((url) => (
                <Pressable key={url} onPress={() => Linking.openURL(url)}>
                  <Text style={[styles.strong, { color: colors.plum, fontSize: 14 }]} numberOfLines={1}>
                    🔗 {url.replace(/^https?:\/\/(www\.)?/, "")}
                  </Text>
                </Pressable>
              ))}
              {p.favorites.wishes?.filter(Boolean).map((w, i) => (
                <Text key={w} style={[styles.body, { color: colors.ink, fontSize: 15 }]}>
                  {i + 1}. {w}
                </Text>
              ))}
            </Card>
          </Animated.View>
        )}

        <PersonGallery person={p} width={paneWidth - 40} />

        <PicksForPerson person={p} />

        {backendEnabled && p.kind === "adult" && <ConnectSection person={p} />}

        <RemovePerson person={p} onRemoved={onRemoved} />
      </View>
    </View>
  );
}

/**
 * Connected: their own profile keeps this card up to date. Otherwise, ask them to connect by
 * email (the request also waits in their inbox if they already have an account) or by link.
 */
function ConnectSection({ person: p }: { person: Person }) {
  const t = useT("locker.connect");
  const user = useUser();
  const { self } = useLocker();
  const locale = useLocale();
  const first = p.name.split(" ")[0]!;
  const [email, setEmail] = useState("");
  const [shareBack, setShareBack] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<{ url: string; to?: string } | null>(null);

  if (p.linked && !p.linked.ended)
    return (
      <View style={{ backgroundColor: colors.sky, borderRadius: 20, padding: 14, flexDirection: "row", gap: 10, alignItems: "center" }}>
        <ClayFace tone="aqua" radius={20} depth={4} />
        <Icon name="link" size={18} color={colors.plum} />
        <View style={{ flex: 1 }}>
          <Text style={styles.strong}>{t("connected", { name: first })}</Text>
          <Text style={[styles.body, { fontSize: 13 }]}>{t("auto")}</Text>
        </View>
      </View>
    );
  if (!user) return null;

  const ask = async () => {
    setBusy(true);
    setError(null);
    try {
      const id = await askToConnect(p, user.sub, user.name, self && shareBack ? DEFAULT_SHARES : undefined);
      const to = email.trim();
      if (to) await sendConnectRequest(id, to, locale);
      setSent({ url: connectUrl(id), to: to || undefined });
    } catch (e) {
      setError(e instanceof Error ? e.message : t("linkFailed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card style={{ gap: 8 }}>
      <SectionTitle icon="link">{t("ask", { name: first })}</SectionTitle>
      {sent ? (
        <>
          <Text style={styles.strong}>{sent.to ? t("sentTo", { email: sent.to }) : t("sendLink", { name: first })}</Text>
          <Text style={[styles.body, { fontSize: 13 }]}>{sent.to ? t("sentToBody", { name: first }) : t("whenConnect")}</Text>
          {sent.to && <Text style={[styles.body, { fontSize: 13, fontFamily: fonts.bold }]}>{t("orShare")}</Text>}
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
            <Button small icon="square.and.arrow.up" title={t("share")} onPress={() => Share.share({ message: t("message", { name: first, link: sent.url }) })} />
            <CopyButton label={t("copy")} done={t("copied")} text={sent.url} />
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: 4 }}>
            <View style={{ backgroundColor: colors.white, borderRadius: 12, padding: 6 }}>
              <QrCode value={sent.url} size={112} />
            </View>
            <Text style={[styles.body, { flex: 1, fontSize: 13 }]}>{t("scan", { name: first })}</Text>
          </View>
        </>
      ) : (
        <>
          <Text style={[styles.body, { fontSize: 14 }]}>{t("askBody")}</Text>
          <Text style={[styles.label, { marginTop: 4 }]}>{t("emailLabel", { name: first })}</Text>
          <Input value={email} onChangeText={setEmail} placeholder={t("emailPlaceholder")} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
          <Text style={[styles.body, { fontSize: 12 }]}>{t("emailHint")}</Text>
          {self && (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: shareBack }}
              onPress={() => {
                tap();
                setShareBack((v) => !v);
              }}
              style={{ flexDirection: "row", gap: 10, alignItems: "center", paddingVertical: 4 }}
            >
              <Icon name={shareBack ? "checkmark.square.fill" : "square"} size={20} color={colors.plum} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.strong, { fontSize: 14 }]}>{t("shareBack", { name: first })}</Text>
                <Text style={[styles.body, { fontSize: 12 }]}>{t("shareBackBody")}</Text>
              </View>
            </Pressable>
          )}
          <ErrorText>{error}</ErrorText>
          <Button
            icon={email.trim() ? "paperplane" : "link"}
            busy={busy}
            title={busy ? t("creating") : email.trim() ? t("sendRequest") : t("create")}
            disabled={!!email.trim() && !isEmailish(email)}
            onPress={ask}
          />
        </>
      )}
    </Card>
  );
}

function CopyButton({ label, done, text, small = true }: { label: string; done: string; text: string; small?: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      small={small}
      variant="soft"
      icon={copied ? "checkmark" : "doc.on.doc"}
      title={copied ? done : label}
      style={{ alignSelf: "flex-start", marginTop: small ? 0 : 10 }}
      onPress={async () => {
        await Clipboard.setStringAsync(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      }}
    />
  );
}

/** Holiday tags and a private note: the owner's own info, never shown to the person. */
function OwnerSection({ person: p }: { person: Person }) {
  const t = useT("locker.owner");
  const tr = useTr();
  const [note, setNote] = useState(p.ownerNote ?? "");
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  useEffect(() => setNote(p.ownerNote ?? ""), [p.id, p.ownerNote]);
  const tags = new Set(p.holidays ?? []);
  const toggle = (id: HolidayId) => {
    const next = new Set(tags);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    saveOwner(p.id, { holidays: [...next] }).catch(() => setStatus("error"));
  };
  const saveNote = async () => {
    if ((p.ownerNote ?? "") === note) return;
    setStatus("saving");
    try {
      await saveOwner(p.id, { ownerNote: note });
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  };
  return (
    <View>
      <SectionTitle icon="lock">{t("title")}</SectionTitle>
      <Card style={{ gap: 4 }}>
        <Text style={[styles.strong, { fontSize: 14 }]}>{t("holidaysFor", { name: p.name.split(" ")[0]! })}</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 }}>
          {HOLIDAYS.map((h) => (
            <Chip key={h.id} label={`${h.emoji} ${tr(`core.holidays.${h.id}.name`)}`} active={tags.has(h.id)} onPress={() => toggle(h.id)} />
          ))}
        </View>
        <Text style={[styles.label, { marginTop: 14 }]}>{t("note")}</Text>
        <Input multiline value={note} onChangeText={setNote} onBlur={saveNote} placeholder={t("notePlaceholder")} style={{ backgroundColor: colors.cream }} />
        <Text style={[styles.body, { fontSize: 12, marginTop: 4 }]}>
          {status === "saving" ? t("saving") : status === "saved" ? t("saved") : p.kind === "child" ? t("onlyYouKids") : t("onlyYou")}
        </Text>
        <ErrorText>{status === "error" && t("error")}</ErrorText>
      </Card>
    </View>
  );
}

/** "Remove from locker", confirmed in place. */
function RemovePerson({ person: p, onRemoved }: { person: Person; onRemoved?: () => void }) {
  const t = useT("locker.detail");
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  if (!asking)
    return (
      <Pressable
        onPress={() => {
          tap();
          setAsking(true);
        }}
        style={{ flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", padding: 8 }}
      >
        <Icon name="trash" size={15} color={colors.roseDeep} />
        <Text style={{ fontFamily: fonts.black, color: colors.roseDeep }}>{t("remove")}</Text>
      </Pressable>
    );
  return (
    <View style={{ backgroundColor: colors.peach, borderRadius: 18, padding: 16, gap: 6 }}>
      <ClayFace tone="peach" radius={18} depth={4} />
      <Text style={styles.strong}>{t("removeTitle", { name: p.name })}</Text>
      <Text style={[styles.body, { fontSize: 14 }]}>
        {t("removeBody")}
        {p.linked && !p.linked.ended ? ` ${t("removeLinked")}` : ""}
      </Text>
      <ErrorText>{error && t("removeFailed")}</ErrorText>
      <View style={{ flexDirection: "row", gap: 8, marginTop: 6 }}>
        <Button
          small
          variant="danger"
          icon="trash"
          busy={busy}
          title={busy ? t("removing") : t("removeYes")}
          onPress={async () => {
            setBusy(true);
            setError(false);
            try {
              await removePerson(p);
              onRemoved?.();
            } catch {
              setError(true);
              setBusy(false);
            }
          }}
        />
        <Button small variant="ghost" title={t("cancel")} onPress={() => setAsking(false)} disabled={busy} />
      </View>
    </View>
  );
}
