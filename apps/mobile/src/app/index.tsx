/**
 * The locker. One column on iPhones (and the folded iPhone Duo); when the window is wide
 * (unfolded Duo, iPad) the list sits on the left and the selected person on the right.
 * Folding and unfolding keeps your place: see the effects below and person/[id].tsx.
 */
import { describeDays, filterPeopleByName, occasionName, sortPeople, upcomingEvents, type PeopleSort } from "@mgl/core";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import Animated, { FadeIn, FadeInDown, ReduceMotion, interpolate, useAnimatedStyle, useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LockerCalendar, PersonCard, PersonRow, SelfCard } from "@/components/LockerParts";
import { ReminderPrompt } from "@/components/PhoneReminders";
import { PersonDetail } from "@/components/PersonDetail";
import { Button, Chips, Icon, Input, styles, tap } from "@/components/ui";
import { backendEnabled } from "@/lib/amplify";
import { useUser } from "@/lib/auth";
import { useT, useTr } from "@/lib/i18n";
import { foldProgress } from "@/lib/hinge";
import { useLayout } from "@/lib/layout";
import { loadLocker, useLocker } from "@/lib/store";
import { clayEdge, colors, fonts, shadow } from "@/lib/theme";
import { ClayGift, ClayShapes } from "@/components/ClayArt";
import { LogoMark } from "@/components/LogoMark";
import { ConnectRequests } from "@/components/ConnectRequests";
import { PicksPeek } from "@/components/Picks";

const CARD_GAP = 12;

export default function LockerScreen() {
  const t = useT("locker");
  const tr = useTr();
  const user = useUser();
  const { people: loaded, self, error } = useLocker();
  const people = loaded ?? [];
  const insets = useSafeAreaInsets();
  const layout = useLayout();
  const { split, listWidth, width, canFold, foldX } = layout;
  const { id: selectedId } = useLocalSearchParams<{ id?: string }>();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<PeopleSort>("next");
  const [refreshing, setRefreshing] = useState(false);
  const [navHeight, setNavHeight] = useState(65);
  const [calendarActive, setCalendarActive] = useState(false);
  const scroll = useRef<ScrollView>(null);
  const calendarY = useRef(0);
  const reducedMotion = useReducedMotion();

  // iPhone Duo: as it folds, the list slides to the fold and the panes part at the crease.
  const GAP = 28;
  const listPane = useAnimatedStyle(() => {
    const p = canFold ? foldProgress.value : 0;
    return {
      width: interpolate(p, [0, 1], [listWidth, foldX - GAP / 2]),
      borderRightColor: `rgba(73,94,74,${0.08 * (1 - p)})`,
    };
  });
  const detailPane = useAnimatedStyle(() => ({ marginLeft: interpolate(canFold ? foldProgress.value : 0, [0, 1], [0, GAP]) }));

  useEffect(() => {
    if (user !== undefined) void loadLocker(user?.sub ?? null);
  }, [user]);

  // Folded with someone selected: show them full screen, as on any iPhone.
  useEffect(() => {
    if (!split && selectedId) {
      router.setParams({ id: undefined });
      router.push({ pathname: "/person/[id]", params: { id: selectedId } });
    }
  }, [split, selectedId]);

  const shown = useMemo(() => sortPeople(filterPeopleByName(people, query), sort), [people, query, sort]);
  const upcoming = useMemo(() => upcomingEvents(people)[0], [people]);
  const selected = split ? people.find((p) => p.id === selectedId) : undefined;
  // Keep the mobile locker in a readable single-column list; the wider split pane may use two cards.
  const listContent = split ? listWidth - 32 : Math.min(width, layout.contentMax) - 40;
  const cards = split && listContent >= 320;
  const open = (id: string) => (split ? router.setParams({ id }) : router.push({ pathname: "/person/[id]", params: { id } }));

  if (backendEnabled && user === null) return <SignedOut />;
  const loading = backendEnabled && (user === undefined || loaded === undefined);

  const header = (
    <Animated.View entering={FadeInDown.duration(420).reduceMotion(ReduceMotion.System)} style={{ flexDirection: "row", alignItems: "flex-start", gap: 12, paddingTop: 4 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.display, fontSize: layout.short ? 29 : 39, color: colors.ink }}>My Gift Lockers</Text>
        {!!user?.name && <Text style={[styles.body, { marginTop: 6 }]}>{t("greeting", { name: user.name.split(" ")[0] })}</Text>}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={tr("common.account")} onPress={() => router.push("/settings")} style={[shadow, clayEdge, { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }]}>
        <Icon name="person.crop.circle" size={26} color={colors.ink} />
      </Pressable>
    </Animated.View>
  );

  const eventHero = upcoming && (
    <Animated.View entering={FadeInDown.delay(70).duration(480).reduceMotion(ReduceMotion.System)} style={[shadow, clayEdge, { borderRadius: 30, backgroundColor: colors.aqua }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={t("open", { name: upcoming.personName })} onPress={() => { tap(); open(upcoming.personId); }} style={({ pressed }) => ({ borderRadius: 29, overflow: "hidden", minHeight: layout.short ? 122 : 168, padding: 18, flexDirection: "row", alignItems: "center", gap: 8, opacity: pressed ? 0.88 : 1 })}>
        <ClayShapes variant="sage" />
        <View style={{ flex: 1, minWidth: 0, gap: 8 }}>
          <Text style={{ color: colors.ink, fontFamily: fonts.bold, fontSize: 15 }}>{t("comingUp")}</Text>
          <Text style={{ color: colors.ink, fontFamily: fonts.display, fontSize: layout.short ? 23 : 29 }}>{occasionName(upcoming.personName, upcoming, tr)}</Text>
          <View style={[clayEdge, { backgroundColor: colors.surface, borderRadius: 999, alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 6 }]}>
            <Text style={{ color: colors.ink, fontFamily: fonts.bold, fontSize: 14 }}>{upcoming.days === 0 ? t("isToday") : describeDays(upcoming.days, tr)}</Text>
          </View>
        </View>
        {listContent >= 250 && <ClayGift />}
      </Pressable>
    </Animated.View>
  );

  const list = (
    <View style={{ gap: 12 }}>
      {header}
      {eventHero}
      {/* Two ways in: invite them, or add them yourself. Stacked so the labels never truncate. */}
      <View style={{ gap: 10 }}>
        <Button title={t("invite")} icon="plus" onPress={() => router.push("/invite")} />
        <Button title={tr("addPerson.button")} icon="person.badge.plus" variant="soft" onPress={() => router.push("/person/new")} />
        {/* Secret Santa is still demo data in the app (phase 4). */}
        {!backendEnabled && <Button title={tr("common.giftExchange")} variant="ghost" onPress={() => router.push("/exchange")} />}
      </View>
      <ConnectRequests sub={user?.sub} />
      <ReminderPrompt />
      {error && <Text style={{ fontFamily: fonts.bold, color: colors.roseDeep }}>{tr("common.somethingWrong")}</Text>}
      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.rose} />
      ) : (
        <>
          {people.length > 0 && (
            // Short screens (both Duo screens, landscape): search and sort share one line so more
            // cards fit on screen.
            <View style={layout.short ? { flexDirection: "row", alignItems: "center", gap: 8 } : { gap: 12 }}>
              <View style={layout.short ? { flex: 1, minWidth: 0 } : undefined}>
                <Input value={query} onChangeText={setQuery} placeholder={t("search")} accessibilityLabel={t("search")} clearButtonMode="while-editing" returnKeyType="search" />
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                {!(layout.short) && <Text style={{ fontFamily: fonts.bold, color: colors.inkSoft, fontSize: 13 }}>{t("sort")}</Text>}
                <Chips<PeopleSort> options={["next", "name"]} value={sort} required onChange={(v) => v && setSort(v)} render={(v) => (v === "next" ? t("sortNext") : t("sortName"))} />
              </View>
            </View>
          )}
          {people.length === 0 && (
            <View style={{ backgroundColor: "rgba(255,255,255,0.75)", borderRadius: 24, padding: 22, alignItems: "center", gap: 8 }}>
              <LogoMark size={52} />
              <Text style={[styles.h2, { textAlign: "center" }]}>{t("emptyTitle")}</Text>
              <Text style={[styles.body, { textAlign: "center" }]}>{t("emptyBody")}</Text>
              <Text style={[styles.strong, { textAlign: "center", fontSize: 14 }]}>{tr("addPerson.twoWays")}</Text>
            </View>
          )}
          {people.length > 0 && shown.length === 0 && <Text style={[styles.body, { textAlign: "center", padding: 20 }]}>{t("noMatch", { query: query.trim() })}</Text>}
          {people.length > 0 && <Text style={[styles.h2, { marginTop: 4 }]}>{t("yourPeople")}</Text>}
          {cards ? (
            // Two columns of cards, so more people fit on screen. Percent widths follow the Duo's
            // list pane as it widens to the fold.
            <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: CARD_GAP }}>
              {shown.map((p, i) => (
                <Animated.View key={p.id} entering={FadeInDown.delay(Math.min(i, 10) * 40).duration(400).reduceMotion(ReduceMotion.System)} style={{ width: "48.4%" }}>
                  <PersonCard person={p} onOpen={() => open(p.id)} compact={layout.short} selected={selected?.id === p.id} />
                </Animated.View>
              ))}
            </View>
          ) : (
            shown.map((p, i) => (
              <Animated.View key={p.id} entering={FadeInDown.delay(Math.min(i, 8) * 50).duration(400).reduceMotion(ReduceMotion.System)}>
                <PersonRow person={p} selected={selected?.id === p.id} onOpen={() => open(p.id)} compact={split} />
              </Animated.View>
            ))
          )}
          {(user || !backendEnabled) && <SelfCard self={self} stacked={split || width < 360} />}
          {!split && people.length > 0 && <View onLayout={(e) => { calendarY.current = e.nativeEvent.layout.y; }}><LockerCalendar people={people} onOpen={open} /></View>}
        </>
      )}
    </View>
  );

  const refresh = (
    <RefreshControl
      refreshing={refreshing}
      tintColor={colors.rose}
      onRefresh={async () => {
        setRefreshing(true);
        await loadLocker(user?.sub ?? null, true);
        setRefreshing(false);
      }}
    />
  );

  // Our Picks floats over the bottom of the locker; leave room so the last row isn't hidden.
  const peekRoom = 84;
  if (!split)
    return (
      <View style={{ flex: 1 }}>
        <ScrollView
          ref={scroll}
          scrollEventThrottle={32}
          onScroll={(e) => setCalendarActive(people.length > 0 && calendarY.current > 0 && e.nativeEvent.contentOffset.y >= calendarY.current - 60)}
          keyboardShouldPersistTaps="handled"
          refreshControl={backendEnabled ? refresh : undefined}
          contentContainerStyle={{ padding: 20, paddingTop: insets.top + 8, paddingBottom: insets.bottom + navHeight + 34 + peekRoom, maxWidth: layout.contentMax, width: "100%", alignSelf: "center" }}
        >
          {list}
        </ScrollView>
        <PicksPeek bottom={insets.bottom + navHeight + 16} />
        <View onLayout={(e) => setNavHeight(e.nativeEvent.layout.height)} style={[shadow, clayEdge, { position: "absolute", left: 12, right: 12, bottom: insets.bottom + 8, borderRadius: 25, padding: 6, backgroundColor: colors.surface, flexDirection: "row", justifyContent: "space-between" }]}>
          <NavItem icon="gift" label={tr("common.myLocker")} active={!calendarActive} onPress={() => scroll.current?.scrollTo({ y: 0, animated: !reducedMotion })} />
          <NavItem icon="calendar" label={tr("calendar.title")} active={calendarActive} disabled={!people.length} onPress={() => scroll.current?.scrollTo({ y: calendarY.current + insets.top + 8, animated: !reducedMotion })} />
          <NavItem icon="heart" label={tr("picks.tab")} onPress={() => router.push("/picks")} />
          <NavItem icon="person" label={tr("locker.self.title")} onPress={() => router.push("/me")} />
        </View>
      </View>
    );

  // Two panes: list | person (or the calendar when no one is selected).
  const detailWidth = layout.atFold ? width - foldX - 14 : width - listWidth;
  return (
    <View style={{ flex: 1, flexDirection: "row", backgroundColor: colors.cream }}>
      <Animated.View style={[{ borderRightWidth: 1 }, listPane]}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          refreshControl={backendEnabled ? refresh : undefined}
          contentContainerStyle={{ padding: 16, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 30 }}
        >
          {list}
        </ScrollView>
      </Animated.View>
      <Animated.View style={[{ flex: 1 }, detailPane]}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: selected ? 0 : insets.top + 20, paddingBottom: insets.bottom + 30 + peekRoom }}>
        {selected ? (
          <Animated.View key={selected.id} entering={FadeIn.duration(220)}>
            <PersonDetail person={selected} paneWidth={detailWidth} topInset={insets.top} onRemoved={() => router.setParams({ id: undefined })} />
          </Animated.View>
        ) : (
          <View style={{ paddingHorizontal: 20, gap: 16 }}>
            {people.length > 0 ? (
              <>
                <Text style={[styles.body, { textAlign: "center" }]}>{t("pickSomeone")}</Text>
                <LockerCalendar people={people} onOpen={open} />
              </>
            ) : null}
          </View>
        )}
      </ScrollView>
      {/* In the details pane, so it stays clear of the list and (on the Duo) the crease. */}
      <PicksPeek bottom={insets.bottom + 8} />
      </Animated.View>
    </View>
  );
}

function NavItem({ icon, label, onPress, active, disabled }: { icon: "gift" | "calendar" | "heart" | "person"; label: string; onPress: () => void; active?: boolean; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!active, disabled: !!disabled }} disabled={disabled} onPress={() => { tap(); onPress(); }} style={({ pressed }) => ({ flex: 1, minHeight: 53, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: active ? colors.mint : "transparent", opacity: disabled ? 0.45 : pressed ? 0.75 : 1, padding: 3, gap: 3 })}>
      <Icon name={icon} size={22} color={colors.ink} />
      <Text style={{ fontFamily: fonts.bold, color: colors.ink, fontSize: 11, textAlign: "center" }}>{label}</Text>
    </Pressable>
  );
}

function SignedOut() {
  const t = useT("locker");
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 28, paddingTop: insets.top, gap: 10 }}>
      <LogoMark size={72} />
      <Text style={[styles.h1, { textAlign: "center" }]}>{t("signedOutTitle")}</Text>
      <Text style={[styles.body, { textAlign: "center", maxWidth: 360 }]}>{t("signedOutBody")}</Text>
      <Button
        title={t("signIn")}
        style={{ marginTop: 14, minWidth: 220 }}
        onPress={() => {
          tap();
          router.push("/sign-in");
        }}
      />
    </View>
  );
}
