/**
 * The locker. One column on iPhones (and the folded iPhone Duo); when the window is wide
 * (unfolded Duo, iPad) the list sits on the left and the selected person on the right.
 * Folding and unfolding keeps your place: see the effects below and person/[id].tsx.
 */
import { describeDays, filterPeopleByName, occasionName, sortPeople, upcomingEvents, type PeopleSort } from "@mgl/core";
import { router, useLocalSearchParams } from "expo-router";
import { type ComponentRef, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import Animated, { FadeIn, FadeInDown, ReduceMotion, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LockerCalendar, PersonCard, PersonRow, SelfCard } from "@/components/LockerParts";
import { ReminderPrompt } from "@/components/PhoneReminders";
import { PersonDetail } from "@/components/PersonDetail";
import { Button, Chips, Icon, Input, ProfilePhoto, styles, tap } from "@/components/ui";
import { backendEnabled } from "@/lib/amplify";
import { useUser } from "@/lib/auth";
import { useT, useTr } from "@/lib/i18n";
import { foldProgress } from "@/lib/hinge";
import { useLayout } from "@/lib/layout";
import { loadLocker, useLocker } from "@/lib/store";
import { clayEdge, colors, controlShadow, fonts, primaryShadow, shadow } from "@/lib/theme";
import { ClayBackdrop, ClayFace, ClayGift, ClayShapes } from "@/components/ClayArt";
import { LogoMark } from "@/components/LogoMark";
import { ConnectRequests } from "@/components/ConnectRequests";
import { MyGallery } from "@/components/Gallery";
import { PicksBody } from "@/components/PicksBody";
import { PicksPeek } from "@/components/Picks";

const CARD_GAP = 12;

export default function LockerScreen() {
  const t = useT("locker");
  const tr = useTr();
  const user = useUser();
  const { people: loaded, self, error } = useLocker();
  const people = useMemo(() => loaded ?? [], [loaded]);
  const insets = useSafeAreaInsets();
  const layout = useLayout();
  const { split, listWidth, width, canFold, foldX } = layout;
  const { id: selectedId, tab: tabParam } = useLocalSearchParams<{ id?: string; tab?: string }>();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<PeopleSort>("next");
  const [refreshing, setRefreshing] = useState(false);
  const [adding, setAdding] = useState(true);
  const [filtering, setFiltering] = useState(false);
  const [tab, setTab] = useState<"locker" | "calendar" | "picks" | "gallery">("locker");
  // com.mygiftlocker.app://?tab=gallery opens a tab (links, and later the share sheet).
  useEffect(() => {
    if (tabParam === "gallery" || tabParam === "picks" || tabParam === "calendar" || tabParam === "locker") setTab(tabParam);
  }, [tabParam]);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const reducedMotion = useReducedMotion();

  const selected = split ? people.find((p) => p.id === selectedId) : undefined;
  const [expandedId, setExpandedId] = useState<string>();
  const canExpand = !!selected && !layout.atFold;
  const expanded = canExpand && expandedId === selected.id;
  const expansion = useSharedValue(0);

  // Forget full screen when the panes part or the selected profile disappears.
  if (expandedId !== undefined && !expanded) setExpandedId(undefined);

  useEffect(() => {
    expansion.value = withTiming(expanded ? 1 : 0, { duration: 280, reduceMotion: ReduceMotion.System });
  }, [expanded, expansion]);

  // iPhone Duo: as it folds, the list slides to the fold and the panes part at the crease.
  const GAP = 28;
  const listPane = useAnimatedStyle(() => {
    const p = canFold && Number.isFinite(foldProgress.value) ? foldProgress.value : 0;
    const paneWidth = interpolate(p, [0, 1], [listWidth, foldX - GAP / 2]);
    return {
      // Slide the mounted list intact so its rows never reflow or lose scroll position.
      width: paneWidth,
      marginLeft: -paneWidth * expansion.value,
      borderRightColor: `rgba(73,94,74,${0.08 * (1 - p)})`,
    };
  });
  const detailPane = useAnimatedStyle(() => {
    const p = canFold && Number.isFinite(foldProgress.value) ? foldProgress.value : 0;
    return { marginLeft: interpolate(p, [0, 1], [0, GAP]) * (1 - expansion.value) };
  });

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
      <Pressable accessibilityRole="button" accessibilityLabel={tr("common.account")} onPress={() => router.push("/settings")} style={[controlShadow, clayEdge, { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }]}>
        <ClayFace radius={24} depth={3} />
        <ProfilePhoto uri={user?.picture} size={40}>
          <Icon name="person.crop.circle" size={26} color={colors.ink} />
        </ProfilePhoto>
      </Pressable>
    </Animated.View>
  );

  const eventHero = upcoming && (
    <Animated.View entering={FadeInDown.delay(70).duration(480).reduceMotion(ReduceMotion.System)} style={[shadow, clayEdge, { borderRadius: 32, borderCurve: "continuous", backgroundColor: colors.aqua }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={t("open", { name: upcoming.personName })} onPress={() => { tap(); open(upcoming.personId); }} style={({ pressed }) => ({ borderRadius: 32, borderCurve: "continuous", overflow: "hidden", minHeight: layout.short ? 122 : 168, padding: 18, flexDirection: "row", alignItems: "center", gap: 8, opacity: pressed ? 0.88 : 1 })}>
        <ClayFace tone="aqua" radius={32} depth={7} />
        <ClayShapes variant="sage" />
        <View style={{ flex: 1, minWidth: 0, gap: 8 }}>
          <Text style={{ color: colors.ink, fontFamily: fonts.bold, fontSize: 15 }}>{t("comingUp")}</Text>
          <Text style={{ color: colors.ink, fontFamily: fonts.display, fontSize: layout.short ? 23 : 29 }}>{occasionName(upcoming.personName, upcoming, tr)}</Text>
          <View style={[controlShadow, clayEdge, { backgroundColor: colors.surface, borderRadius: 999, alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 6 }]}>
            <ClayFace radius={999} depth={3} />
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
      {people.length > 0 && (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Text style={[styles.h2, { flex: 1 }]}>{t("yourPeople")}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("search") + ", " + t("sortLabel")}
            accessibilityState={{ expanded: filtering }}
            onPress={() => { tap(); if (filtering) setQuery(""); setFiltering(!filtering); }}
            style={[controlShadow, clayEdge, { width: 44, height: 44, borderRadius: 22, backgroundColor: filtering || sort !== "next" ? colors.mint : colors.surface, alignItems: "center", justifyContent: "center" }]}
          >
            <ClayFace tone={filtering || sort !== "next" ? "mint" : "porcelain"} radius={22} depth={3} />
            <Icon name={{ ios: "magnifyingglass", android: "search", web: "search" }} size={20} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("invite") + ", " + tr("addPerson.button")}
            accessibilityState={{ expanded: adding }}
            onPress={() => { tap(); setAdding(!adding); }}
            style={[primaryShadow, clayEdge, { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.rose, alignItems: "center", justifyContent: "center" }]}
          >
            <ClayFace tone="primary" radius={22} depth={3} />
            <Icon name={adding ? "xmark" : "plus"} size={20} color={colors.white} />
          </Pressable>
        </View>
      )}
      {(adding || people.length === 0) && (
        <View style={{ gap: 10 }}>
          <Button title={t("invite")} icon="plus" onPress={() => router.push("/invite")} />
          <Button title={tr("addPerson.button")} icon="person.badge.plus" variant="soft" onPress={() => router.push("/person/new")} />
          {/* Secret Santa is still demo data in the app (phase 4). */}
          {!backendEnabled && <Button title={tr("common.giftExchange")} variant="ghost" onPress={() => router.push("/exchange")} />}
        </View>
      )}
      <ConnectRequests sub={user?.sub} />
      {error && <Text style={{ fontFamily: fonts.bold, color: colors.roseDeep }}>{tr("common.somethingWrong")}</Text>}
      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.rose} />
      ) : (
        <>
          {people.length > 0 && filtering && (
            <View style={{ gap: 10 }}>
              <View>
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
          <ReminderPrompt />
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

  // Keep the phone's status bar and navigation dock outside the scrollable region.
  const peekRoom = 84;
  const showCalendar = tab === "calendar" && people.length > 0;
  const showGallery = tab === "gallery";
  const showPicks = tab === "picks";
  if (!split)
    return (
      <View style={{ flex: 1, paddingTop: insets.top, paddingBottom: insets.bottom + 8 }}>
        <ScrollView
          ref={scroll}
          style={{ flex: 1 }}
          contentInsetAdjustmentBehavior="never"
          keyboardShouldPersistTaps="handled"
          refreshControl={backendEnabled ? refresh : undefined}
          contentContainerStyle={{ padding: 20, paddingTop: 8, maxWidth: layout.contentMax, width: "100%", alignSelf: "center" }}
        >
          {showGallery ? <MyGallery width={Math.min(width, layout.contentMax) - 40} /> : showPicks ? <View style={{ marginHorizontal: -20 }}><PicksBody width={Math.min(width, layout.contentMax)} /></View> : showCalendar ? <LockerCalendar people={people} onOpen={open} /> : list}
        </ScrollView>
        {!showPicks && <PicksPeek inline bottom={0} />}
        <View style={[shadow, clayEdge, { marginHorizontal: 12, borderRadius: 25, borderCurve: "continuous", padding: 6, backgroundColor: colors.surface, flexDirection: "row", justifyContent: "space-between" }]}>
          <ClayFace radius={25} depth={4} />
          <NavItem icon="gift" label={tr("common.myLocker")} active={tab === "locker" || (tab === "calendar" && !showCalendar)} onPress={() => { setTab("locker"); scroll.current?.scrollTo({ y: 0, animated: !reducedMotion }); }} />
          <NavItem icon="calendar" label={tr("calendar.title")} active={showCalendar} disabled={!people.length} onPress={() => { setTab("calendar"); scroll.current?.scrollTo({ y: 0, animated: false }); }} />
          <NavItem icon="heart" label={tr("picks.tab")} active={showPicks} onPress={() => { setTab("picks"); scroll.current?.scrollTo({ y: 0, animated: false }); }} />
          <NavItem icon="photo.on.rectangle" label={tr("gallery.tab")} active={showGallery} onPress={() => { setTab("gallery"); scroll.current?.scrollTo({ y: 0, animated: false }); }} />
          <NavItem icon="person" label={tr("locker.self.title")} onPress={() => router.push("/me")} />
        </View>
      </View>
    );

  // Two panes: list | person (or the calendar when no one is selected).
  const detailWidth = expanded ? width : layout.atFold ? width - foldX - 14 : width - listWidth;
  return (
    <View style={{ flex: 1, flexDirection: "row", backgroundColor: colors.cream }}>
      <Animated.View
        style={[{ borderRightWidth: 1, paddingTop: insets.top }, listPane]}
        pointerEvents={expanded ? "none" : "auto"}
        accessibilityElementsHidden={expanded}
        importantForAccessibility={expanded ? "no-hide-descendants" : "auto"}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          refreshControl={backendEnabled ? refresh : undefined}
          contentContainerStyle={{ padding: 16, paddingTop: 8, paddingBottom: insets.bottom + 30 }}
        >
          {list}
        </ScrollView>
      </Animated.View>
      <Animated.View style={[{ flex: 1 }, detailPane]}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: selected ? 0 : insets.top + 20, paddingBottom: insets.bottom + 30 + peekRoom }}>
        {selected ? (
          <Animated.View key={selected.id} entering={FadeIn.duration(220)}>
            <PersonDetail person={selected} paneWidth={detailWidth} topInset={insets.top + (canExpand && layout.short ? 56 : 0)} onRemoved={() => router.setParams({ id: undefined })} />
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
      {canExpand && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={expanded ? t("restoreList") : t("expandDetail")}
          accessibilityState={{ expanded }}
          onPress={() => { tap(); setExpandedId(expanded ? undefined : selected.id); }}
          style={({ pressed }) => [controlShadow, clayEdge, {
            position: "absolute", top: insets.top + 8, left: 14, width: 44, height: 44,
            borderRadius: 22, backgroundColor: colors.surface, alignItems: "center",
            justifyContent: "center", opacity: pressed ? 0.75 : 1,
          }]}
        >
          <ClayFace radius={22} depth={3} />
          <Icon name={expanded ? "sidebar.left" : "arrow.up.left.and.arrow.down.right"} size={20} />
        </Pressable>
      )}
      {/* In the details pane, so it stays clear of the list and (on the Duo) the crease. */}
      <PicksPeek bottom={insets.bottom + 8} />
      </Animated.View>
    </View>
  );
}

function NavItem({ icon, label, onPress, active, disabled }: { icon: "gift" | "calendar" | "heart" | "photo.on.rectangle" | "person"; label: string; onPress: () => void; active?: boolean; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!active, disabled: !!disabled }} disabled={disabled} onPress={() => { tap(); onPress(); }} style={({ pressed }) => ({ ...(active && controlShadow), flex: 1, minHeight: 53, borderRadius: 20, borderCurve: "continuous", alignItems: "center", justifyContent: "center", backgroundColor: active ? colors.mint : "transparent", opacity: disabled ? 0.45 : pressed ? 0.75 : 1, padding: 3, gap: 3 })}>
      {active && <ClayFace tone="mint" radius={20} depth={3} />}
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
      <ClayBackdrop />
      <View style={[{ width: 100, height: 100, backgroundColor: colors.aqua, borderRadius: 30, borderCurve: "continuous", justifyContent: "center", alignItems: "center" }, shadow]}>
        <ClayFace tone="aqua" radius={30} depth={6} />
        <LogoMark size={72} />
      </View>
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
