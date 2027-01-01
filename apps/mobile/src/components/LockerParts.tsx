import { LockerAvatar } from "@/components/PhotoEditor";
import {
  describeDays,
  eventLabel,
  eventsInMonth,
  isGifted,
  isStale,
  nextEvent,
  occasionName,
  combinedShares,
  profileGaps,
  summarizeSizes,
  withGifted,
  type Person,
} from "@mgl/core";
import { listSharingWith, type SharingWith } from "@mgl/data";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useIntlTag, useT, useTr } from "@/lib/i18n";
import { saveOwner } from "@/lib/store";
import { backendEnabled } from "@/lib/amplify";
import { useUser } from "@/lib/auth";
import { clayEdge, colors, fonts, shadow } from "@/lib/theme";
import { ClayFace } from "./ClayArt";
import { GiftLock } from "./GiftLock";
import { Avatar, Button, Icon, ProfilePhoto, Tag, styles, tap } from "./ui";

/**
 * One person as a card in the two-column locker grid: their color on top, sizes as chips, the next
 * date and gift lock at the bottom. Fills its grid cell, so it follows the Duo's list pane as the
 * panes part at the fold. `compact`: short screens (folded or unfolded Duo, landscape) fit more rows.
 * `selected` highlights it beside the details pane.
 */
export function PersonCard({ person: p, onOpen, compact, selected }: { person: Person; onOpen: () => void; compact?: boolean; selected?: boolean }) {
  const t = useT("locker");
  const tr = useTr();
  const tag = useIntlTag();
  const next = nextEvent(p);
  const sizes = (summarizeSizes(p.sizes, tr) || "").split(" · ").filter(Boolean).slice(0, compact ? 2 : 3);
  const live = p.linked && !p.linked.ended;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("open", { name: p.name })}
      onPress={() => {
        tap();
        onOpen();
      }}
      style={({ pressed }) => [{ flex: 1, backgroundColor: selected ? colors.mint : colors.surface, borderRadius: 25, borderCurve: "continuous", borderWidth: selected ? 1 : 0, borderColor: "rgba(72,105,82,0.55)" }, shadow, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}
    >
      <View style={{ flex: 1, borderRadius: selected ? 24 : 25, borderCurve: "continuous", overflow: "hidden", padding: compact ? 10 : 12, gap: compact ? 1 : 2 }}>
        <ClayFace tone={selected ? "mint" : "porcelain"} radius={selected ? 24 : 25} />
        <LinearGradient colors={[colors.mint, "#D4E3D100"]} style={{ position: "absolute", left: 0, right: 0, top: 0, height: compact ? 64 : 84 }} />
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", minHeight: compact ? 38 : 46 }}>
          <LockerAvatar person={p} size={compact ? 38 : 46} />
          {/* Small status dots here; the words sit under the sizes, where there's room. */}
          <View style={{ flexDirection: "row", gap: 4, marginTop: 4 }}>
            {live && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.mint, borderWidth: 2, borderColor: colors.white }} />}
            {isStale(p) && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.butter, borderWidth: 2, borderColor: colors.white }} />}
          </View>
        </View>
        <Text style={{ fontFamily: fonts.display, fontSize: compact ? 17 : 18, color: colors.ink, marginTop: compact ? 5 : 8 }} numberOfLines={1}>
          {p.name}
        </Text>
        <Text style={[styles.body, { fontSize: 13 }]} numberOfLines={1}>
          {p.relationship ?? (p.kind === "child" ? t("child") : t("connection"))}
        </Text>
        {sizes.length > 0 && (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 6 }}>
            {sizes.map((x) => (
              <View key={x} style={{ backgroundColor: colors.cream, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 }}>
                <Text style={{ fontFamily: fonts.bold, fontSize: 11, color: colors.ink }} numberOfLines={1}>
                  {x}
                </Text>
              </View>
            ))}
          </View>
        )}
        {(isStale(p) || live) && (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 6 }}>
            {live && <Tag bg={colors.mint}>{t("live")}</Tag>}
            {isStale(p) && <Tag bg={colors.butter}>{t("outgrown")}</Tag>}
          </View>
        )}
        <View style={{ flex: 1, minHeight: 8 }} />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, borderTopWidth: 1, borderTopColor: "rgba(92,122,99,0.18)", paddingTop: 8, marginTop: 6 }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            {next ? (
              <>
                <Text style={{ fontFamily: fonts.bold, fontSize: 13, color: colors.ink }} numberOfLines={1}>
                  {eventLabel(next, tr)}
                </Text>
                <Text style={{ fontFamily: next.days <= 7 ? fonts.black : fonts.body, fontSize: 12, color: next.days <= 7 ? colors.roseDeep : colors.inkSoft }} numberOfLines={1}>
                  {next.date.toLocaleDateString(tag, { month: "short", day: "numeric" })} · {describeDays(next.days, tr)}
                </Text>
              </>
            ) : (
              <Text style={[styles.body, { fontSize: 12 }]} numberOfLines={2}>
                {t("noDates")}
              </Text>
            )}
          </View>
          {next && <GiftLock size={30} locked={isGifted(p, next)} onToggle={() => saveOwner(p.id, { gifted: withGifted(p, next, !isGifted(p, next)) }).catch(() => {})} label={occasionName(p.name, next, tr)} />}
        </View>
      </View>
    </Pressable>
  );
}

/** One person in the list. `selected` highlights it in the two-pane layout. */
export function PersonRow({ person: p, selected, onOpen, compact }: { person: Person; selected?: boolean; onOpen: () => void; compact?: boolean }) {
  const t = useT("locker");
  const tr = useTr();
  const tag = useIntlTag();
  const next = nextEvent(p);
  const sizes = summarizeSizes(p.sizes, tr);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("open", { name: p.name })}
      onPress={() => {
        tap();
        onOpen();
      }}
      style={({ pressed }) => [
        { backgroundColor: selected ? colors.mint : colors.surface, borderRadius: 25, borderCurve: "continuous", borderWidth: selected ? 1 : 0, borderColor: "rgba(72,105,82,0.55)" },
        shadow,
        pressed && { opacity: 0.85 },
      ]}
    >
      <View style={{ borderRadius: selected ? 24 : 25, borderCurve: "continuous", overflow: "hidden", padding: compact ? 12 : 14, flexDirection: "row", alignItems: "center", gap: 12 }}>
        <ClayFace tone={selected ? "mint" : "porcelain"} radius={selected ? 24 : 25} depth={5} />
        <LockerAvatar person={p} size={compact ? 44 : 50} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ fontFamily: fonts.display, fontSize: 19, color: colors.ink }} numberOfLines={1}>
            {p.name}
          </Text>
          <Text style={[styles.body, { fontSize: 14 }]} numberOfLines={1}>
            {p.relationship ?? (p.kind === "child" ? t("child") : t("connection"))}
            {sizes ? ` · ${sizes}` : ""}
          </Text>
          {next ? (
            <Text style={{ fontFamily: next.days <= 7 ? fonts.black : fonts.body, fontSize: 13, color: next.days <= 7 ? colors.roseDeep : colors.inkSoft, marginTop: 2 }} numberOfLines={1}>
              {eventLabel(next, tr)} · {next.date.toLocaleDateString(tag, { month: "short", day: "numeric" })} · {describeDays(next.days, tr)}
            </Text>
          ) : (
            <Text style={[styles.body, { fontSize: 13 }]}>{t("noDates")}</Text>
          )}
          {(isStale(p) || (p.linked && !p.linked.ended)) && (
            <View style={{ flexDirection: "row", gap: 6, marginTop: 6 }}>
              {isStale(p) && <Tag bg={colors.butter}>{t("outgrown")}</Tag>}
              {p.linked && !p.linked.ended && <Tag bg={colors.mint}>{t("live")}</Tag>}
            </View>
          )}
        </View>
        {next && <GiftLock locked={isGifted(p, next)} onToggle={() => saveOwner(p.id, { gifted: withGifted(p, next, !isGifted(p, next)) }).catch(() => {})} label={occasionName(p.name, next, tr)} />}
      </View>
    </Pressable>
  );
}

/** Your own profile: shared into gift exchanges, never part of your reminders. */
/** `stacked`: button under the text, for narrow panes. */
export function SelfCard({ self, stacked }: { self: Person | null; stacked?: boolean }) {
  const user = useUser();
  const t = useT("locker.self");
  const tg = useT("gifts");
  const tgal = useT("gallery");
  const tcc = useT("connectCode");
  const tr = useTr();
  const sizes = self ? summarizeSizes(self.sizes, tr) : "";
  return (
    <View style={{ backgroundColor: colors.surface, borderRadius: 24, borderCurve: "continuous", ...clayEdge, ...shadow, padding: 14, gap: 10 }}>
      <ClayFace radius={24} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <ProfilePhoto uri={user?.picture} size={42}>
          <Avatar name={self?.name ?? user?.name ?? "Me"} color={colors.lavender} size={42} />
        </ProfilePhoto>
        <View style={{ flex: 1 }}>
          <Text style={styles.strong}>{self ? t("title") : t("addTitle")}</Text>
          <Text style={[styles.body, { fontSize: 13 }]} numberOfLines={stacked ? 3 : 2}>
            {self ? sizes || t("noSizes") : t("addBody")}
          </Text>
        </View>
        {!stacked && <Button small variant="soft" title={self ? t("edit") : t("add")} onPress={() => router.push("/me")} />}
      </View>
      {(stacked || self) && (
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          {stacked && <Button small variant="soft" title={self ? t("edit") : t("add")} onPress={() => router.push("/me")} />}
          {self && <Button small variant="gradient" icon="sparkles" title={tg("forMe")} onPress={() => router.push({ pathname: "/gifts/[id]", params: { id: "self" } })} />}
          {self && <Button small variant="soft" icon="photo.on.rectangle" title={tgal("button")} onPress={() => router.push("/gallery")} />}
          {self && backendEnabled && <Button small variant="soft" icon="qrcode" title={tcc("button")} onPress={() => router.push("/connect-code")} />}
        </View>
      )}
      {self && <ProfileNudge self={self} />}
    </View>
  );
}

/** Once someone gets my updates: what my profile still lacks for them, one tap from filling it in. */
function ProfileNudge({ self }: { self: Person }) {
  const t = useT("profileGaps");
  const user = useUser();
  const [sharing, setSharing] = useState<SharingWith[]>([]);
  useEffect(() => {
    if (backendEnabled && user) listSharingWith(user.sub).then(setSharing, () => {});
  }, [user]);
  if (!sharing.length) return null;
  const gaps = profileGaps(self, combinedShares(sharing.map((c) => c.shares)));
  if (!gaps.length) return null;
  return (
    <View style={{ backgroundColor: colors.butter, borderRadius: 16, padding: 12, gap: 8 }}>
      <ClayFace tone="butter" radius={16} depth={4} />
      <Text style={styles.strong}>{t("nudgeTitle", { count: sharing.length, name: sharing[0]!.ownerName.split(" ")[0]! })}</Text>
      <Text style={[styles.body, { fontSize: 13 }]}>{t("nudgeBody")}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {gaps.map((g) => (
          <View key={g} style={{ backgroundColor: colors.white, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
            <Text style={{ fontFamily: fonts.bold, fontSize: 12, color: colors.ink }}>{t(`gap.${g}`)}</Text>
          </View>
        ))}
      </View>
      <Button small title={t("fillIn")} onPress={() => router.push("/me")} style={{ alignSelf: "flex-start" }} />
    </View>
  );
}

/** Month calendar of everyone's dates; tap a day to see who, tap a person to open them. */
export function LockerCalendar({ people, onOpen }: { people: Person[]; onOpen: (id: string) => void }) {
  const t = useT("calendar");
  const tr = useTr();
  const tag = useIntlTag();
  const today = new Date();
  const [cursor, setCursor] = useState({ y: today.getFullYear(), m: today.getMonth() + 1 });
  const [day, setDay] = useState<number | null>(null);
  const byId = useMemo(() => new Map(people.map(person => [person.id, person])), [people]);
  const events = useMemo(() => eventsInMonth(people, cursor.y, cursor.m), [people, cursor]);
  const first = new Date(cursor.y, cursor.m - 1, 1);
  const days = new Date(cursor.y, cursor.m, 0).getDate();
  const lead = first.getDay();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const weekdays = Array.from({ length: 7 }, (_, i) => new Date(2026, 1, 1 + i).toLocaleDateString(tag, { weekday: "narrow" }));
  const isThisMonth = cursor.y === today.getFullYear() && cursor.m === today.getMonth() + 1;
  const move = (d: number) => {
    tap();
    setDay(null);
    setCursor((c) => {
      const m = c.m + d;
      return m < 1 ? { y: c.y - 1, m: 12 } : m > 12 ? { y: c.y + 1, m: 1 } : { y: c.y, m };
    });
  };
  const listed = day ? events.filter((e) => e.day === day) : events;
  const monthName = first.toLocaleDateString(tag, { month: "long", year: "numeric" });

  return (
    <View style={[{ backgroundColor: colors.surface, ...clayEdge, borderRadius: 28, borderCurve: "continuous", padding: 16 }, shadow]}>
      <ClayFace radius={28} depth={5} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Icon name="calendar" size={18} color={colors.rose} />
        <Text style={[styles.h3, { flex: 1 }]}>{t("title")}</Text>
        {!isThisMonth && <Button small variant="soft" title={t("today")} onPress={() => setCursor({ y: today.getFullYear(), m: today.getMonth() + 1 })} />}
        <Pressable accessibilityLabel={t("prev")} hitSlop={8} onPress={() => move(-1)} style={{ padding: 6 }}>
          <Icon name="chevron.left" size={16} />
        </Pressable>
        <Pressable accessibilityLabel={t("next")} hitSlop={8} onPress={() => move(1)} style={{ padding: 6 }}>
          <Icon name="chevron.right" size={16} />
        </Pressable>
      </View>
      <Text style={[styles.strong, { marginTop: 4, textTransform: "capitalize" }]}>{monthName}</Text>
      <View style={{ flexDirection: "row", marginTop: 10 }}>
        {weekdays.map((w, i) => (
          <Text key={i} style={{ flex: 1, textAlign: "center", fontFamily: fonts.black, fontSize: 11, color: colors.inkSoft }}>
            {w}
          </Text>
        ))}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 4 }}>
        {cells.map((d, i) => {
          const has = d ? events.filter((e) => e.day === d) : [];
          const isToday = isThisMonth && d === today.getDate();
          return (
            <Pressable
              key={i}
              disabled={!d}
              onPress={() => {
                tap();
                setDay(day === d ? null : d);
              }}
              style={{ width: `${100 / 7}%`, aspectRatio: 1, padding: 2 }}
            >
              {d && (
                <View
                  style={{
                    flex: 1,
                    borderRadius: 12,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: day === d ? colors.blush : has.length ? colors.white : "transparent",
                    borderWidth: isToday ? 2 : 0,
                    borderColor: colors.rose,
                  }}
                >
                  {(day === d || has.length > 0) && <ClayFace tone={day === d ? "mint" : "porcelain"} radius={isToday ? 10 : 12} depth={3} />}
                  <Text style={{ fontFamily: has.length ? fonts.black : fonts.body, fontSize: 14, color: colors.ink }}>{d}</Text>
                  {has.length > 0 && (
                    <View style={{ flexDirection: "row", gap: 2, marginTop: 1 }}>
                      {has.slice(0, 3).map((e, j) => (
                        <View key={j} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: e.holidayId ? colors.plum : colors.rose }} />
                      ))}
                    </View>
                  )}
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
      <View style={{ gap: 6, marginTop: 8 }}>
        {listed.length === 0 ? (
          <Text style={[styles.body, { fontSize: 14 }]}>{t("none", { month: first.toLocaleDateString(tag, { month: "long" }) })}</Text>
        ) : (
          listed.map((e, i) => (
            <Pressable key={i} onPress={() => onOpen(e.personId)} style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.white, borderRadius: 14, padding: 10 }}>
              <ClayFace tone="mint" radius={14} depth={3} />
              <View style={{ width: 34, alignItems: "center" }}>
                <Text style={{ fontFamily: fonts.display, fontSize: 18, color: colors.ink }}>{e.day}</Text>
              </View>
              <LockerAvatar person={byId.get(e.personId)!} size={30} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.strong, { fontSize: 15 }]} numberOfLines={1}>
                  {e.personName}
                </Text>
                <Text style={[styles.body, { fontSize: 13 }]}>
                  {eventLabel(e, tr)}
                  {e.milestone ? ` · ${e.milestone}` : ""}
                </Text>
              </View>
            </Pressable>
          ))
        )}
      </View>
    </View>
  );
}
