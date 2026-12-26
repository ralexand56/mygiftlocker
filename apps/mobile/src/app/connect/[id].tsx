/**
 * Answer a connect request in the app ("Ana wants to keep your gift info up to date"): choose
 * what they see, optionally add them back, connect. Afterwards, the things your profile is still
 * missing, one tap from filling them in. Same flow as the website's /connect/<id>.
 */
import { DEFAULT_SHARES, SHARE_SECTIONS, describeShares, profileGaps, shareSectionText, type ConnectionShares, type PublicInvite } from "@mgl/core";
import { acceptConnectRequest, loadInvite } from "@mgl/data";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ClayFace } from "@/components/ClayArt";
import { Button, Card, ClayIcon, ErrorText, Icon, styles, tap } from "@/components/ui";
import { useUser } from "@/lib/auth";
import { useT, useTr } from "@/lib/i18n";
import { loadLocker, useLocker } from "@/lib/store";
import { colors, fonts } from "@/lib/theme";

function Check({ on }: { on: boolean }) {
  return (
    <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: on ? colors.rose : colors.white, borderWidth: on ? 0 : 2, borderColor: colors.lavender }}>
      {on && <ClayFace tone="primary" radius={13} depth={2} />}
      {on && <Icon name="checkmark" size={13} color={colors.white} />}
    </View>
  );
}

export default function ConnectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useT("connect");
  const tg = useT("profileGaps");
  const tr = useTr();
  const user = useUser();
  const { self, people } = useLocker();
  const insets = useSafeAreaInsets();
  const [invite, setInvite] = useState<PublicInvite | null>();
  const [shares, setShares] = useState<ConnectionShares>(DEFAULT_SHARES);
  const [addBack, setAddBack] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ back: boolean } | null>(null);

  useEffect(() => {
    if (!id) return;
    loadInvite(id).then(setInvite, () => setInvite(null));
  }, [id]);
  useEffect(() => {
    if (user) void loadLocker(user.sub);
  }, [user]);

  if (invite === undefined || user === undefined || (user && people === undefined))
    return <ActivityIndicator style={{ marginTop: 80 }} color={colors.rose} />;
  if (!invite)
    return (
      <View style={{ padding: 24, gap: 8 }}>
        <Text style={styles.h1}>{t("brokenTitle")}</Text>
        <Text style={styles.body}>{t("brokenBody")}</Text>
      </View>
    );

  const from = invite.from.name;
  const first = from.split(" ")[0]!;
  const gaps = profileGaps(self, shares);

  const connect = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await acceptConnectRequest(invite.id, shares, !!invite.shareBack && addBack);
      setDone({ back: !!res.backProfileId });
      if (user) void loadLocker(user.sub, true);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: "" }} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 30, maxWidth: 640, width: "100%", alignSelf: "center" }}>
        <Animated.View entering={FadeInDown.springify().damping(18)}>
          <Card style={{ gap: 10 }}>
            <ClayIcon name="link" tone="aqua" size={58} />
            {done ? (
              <>
                <Text style={styles.h1}>{t("doneTitle")}</Text>
                <Text style={styles.body}>
                  {t("doneBody", { name: first, shares: describeShares(shares, tr) })}
                  {done.back ? ` ${t("doneBack", { name: first })}` : ""}
                </Text>
                {gaps.length > 0 && (
                  <View style={{ backgroundColor: colors.butter, borderRadius: 18, padding: 14, gap: 8, marginTop: 6 }}>
                    <ClayFace tone="butter" radius={18} depth={4} />
                    <Text style={styles.strong}>{tg("gapsTitle", { name: first })}</Text>
                    <Text style={[styles.body, { fontSize: 14 }]}>{tg("gapsBody", { name: first })}</Text>
                    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                      {gaps.map((g) => (
                        <View key={g} style={{ backgroundColor: colors.white, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 }}>
                          <Text style={{ fontFamily: fonts.bold, color: colors.ink, fontSize: 13 }}>{tg(`gap.${g}`)}</Text>
                        </View>
                      ))}
                    </View>
                    <Button small title={tg("fillIn")} onPress={() => router.replace("/me")} style={{ alignSelf: "flex-start", marginTop: 4 }} />
                  </View>
                )}
                <Button title={t("openLocker")} variant={gaps.length ? "soft" : "primary"} onPress={() => router.dismissTo("/")} style={{ marginTop: 8 }} />
              </>
            ) : (
              <>
                <Text style={styles.h1}>{t("title", { name: from })}</Text>
                <Text style={styles.body}>{t("lede", { name: first })}</Text>
                {!user ? (
                  <Button title={t("signIn")} onPress={() => router.push("/sign-in")} style={{ marginTop: 10 }} />
                ) : !self ? (
                  <View style={{ backgroundColor: colors.surface, borderRadius: 18, padding: 14, gap: 6, marginTop: 6 }}>
                    <ClayFace radius={18} depth={4} />
                    <Text style={styles.strong}>{t("needProfileTitle")}</Text>
                    <Text style={[styles.body, { fontSize: 14 }]}>{t("needProfileBody")}</Text>
                    <Button small title={t("createProfile")} onPress={() => router.push("/me")} style={{ alignSelf: "flex-start", marginTop: 4 }} />
                  </View>
                ) : (
                  <>
                    <Text style={[styles.label, { marginTop: 8 }]}>{t("whatTheySee", { name: first })}</Text>
                    <View style={{ gap: 8 }}>
                      {SHARE_SECTIONS.map(({ id: k }) => {
                        const { label, hint } = shareSectionText(k, tr);
                        return (
                          <Pressable
                            key={k}
                            accessibilityRole="checkbox"
                            accessibilityState={{ checked: shares[k] }}
                            onPress={() => {
                              tap();
                              setShares((s) => ({ ...s, [k]: !s[k] }));
                            }}
                            style={{ flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 20, borderCurve: "continuous", padding: 12, backgroundColor: shares[k] ? colors.mint : colors.surface }}
                          >
                            <ClayFace tone={shares[k] ? "mint" : "porcelain"} radius={20} depth={4} />
                            <Check on={shares[k]} />
                            <View style={{ flex: 1 }}>
                              <Text style={styles.strong}>{label}</Text>
                              <Text style={[styles.body, { fontSize: 13 }]}>{hint}</Text>
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>
                    {invite.shareBack && (
                      <Pressable
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: addBack }}
                        onPress={() => {
                          tap();
                          setAddBack((v) => !v);
                        }}
                        style={{ flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, padding: 12, backgroundColor: colors.sky, marginTop: 8 }}
                      >
                        <ClayFace tone="aqua" radius={16} depth={4} />
                        <Check on={addBack} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.strong}>{t("addBack", { name: first })}</Text>
                          <Text style={[styles.body, { fontSize: 13 }]}>{t("addBackBody", { name: first, shares: describeShares(invite.shareBack, tr) })}</Text>
                        </View>
                      </Pressable>
                    )}
                    <ErrorText>{error}</ErrorText>
                    <Button
                      icon="checkmark"
                      busy={busy}
                      title={busy ? t("connecting") : t("connect", { name: first })}
                      disabled={!Object.values(shares).some(Boolean)}
                      onPress={connect}
                      style={{ marginTop: 10 }}
                    />
                    <Text style={[styles.body, { fontSize: 12, textAlign: "center" }]}>{t("anytime")}</Text>
                  </>
                )}
              </>
            )}
          </Card>
        </Animated.View>
      </ScrollView>
    </>
  );
}
