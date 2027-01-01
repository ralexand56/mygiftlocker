/**
 * "Connect with me": a QR code for people nearby. Whoever scans it with their phone's camera opens
 * the connect page (/connect/<id>), signs in and connects; each of us gets a card for the other.
 * The code works for anyone for OPEN_CONNECT_HOURS (see makeConnectCode).
 */
import { DEFAULT_SHARES, describeShares } from "@mgl/core";
import { connectUrl, makeConnectCode } from "@mgl/data";
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Share, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ClayFace } from "@/components/ClayArt";
import { QrCode } from "@/components/QrCode";
import { Button, Card, ClayIcon, ErrorText, Icon, styles, tap } from "@/components/ui";
import { backendEnabled } from "@/lib/amplify";
import { useUser } from "@/lib/auth";
import { useT, useTr } from "@/lib/i18n";
import { useLocker } from "@/lib/store";
import { colors, controlShadow, fonts } from "@/lib/theme";

export default function ConnectCodeScreen() {
  const t = useT("connectCode");
  const tr = useTr();
  const user = useUser();
  const { self } = useLocker();
  const insets = useSafeAreaInsets();
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const make = useCallback(async () => {
    if (!user || !self) return;
    setError(null);
    setUrl(null);
    try {
      setUrl(connectUrl(await makeConnectCode(user.sub, self.name || user.name)));
    } catch (e) {
      setError(e instanceof Error ? e.message : t("failed"));
    }
  }, [user, self, t]);
  useEffect(() => {
    // One code per visit, made once the profile has loaded.
    if (backendEnabled && user && self && !url && !error) void make();
  }, [user, self, url, error, make]);

  const close = () => {
    tap();
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingLeft: insets.left + 16, paddingRight: insets.right + 16, paddingBottom: insets.bottom + 40 }}>
        <View style={{ gap: 14, width: "100%", maxWidth: 520, alignSelf: "center" }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ fontFamily: fonts.black, fontSize: 13, color: colors.plum }}>{t("button")}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("close")}
              onPress={close}
              style={[{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }, controlShadow]}
            >
              <ClayFace radius={21} depth={3} />
              <Icon name="xmark" size={15} />
            </Pressable>
          </View>
          <Card style={{ gap: 10, alignItems: "center" }}>
            <ClayIcon name="qrcode" tone="aqua" size={58} />
            <Text style={[styles.h1, { textAlign: "center" }]}>{t("title")}</Text>
            {!backendEnabled ? (
              <Text style={[styles.body, { textAlign: "center" }]}>{t("needsBackend")}</Text>
            ) : !self ? (
              <>
                <Text style={styles.strong}>{t("needProfileTitle")}</Text>
                <Text style={[styles.body, { textAlign: "center" }]}>{t("needProfileBody")}</Text>
                <Button title={t("fillIn")} onPress={() => router.replace("/me")} style={{ marginTop: 6 }} />
              </>
            ) : (
              <>
                <Text style={[styles.body, { textAlign: "center" }]}>{t("lede")}</Text>
                <View style={{ backgroundColor: colors.white, borderRadius: 24, borderCurve: "continuous", padding: 14, marginVertical: 6, width: 252, height: 252, alignItems: "center", justifyContent: "center" }}>
                  {url ? <QrCode value={url} size={224} /> : error ? <Icon name="exclamationmark.triangle" size={28} color={colors.inkSoft} /> : <ActivityIndicator color={colors.rose} accessibilityLabel={t("making")} />}
                </View>
                <ErrorText>{error}</ErrorText>
                {error && <Button small title={t("retry")} onPress={make} />}
                <Text style={[styles.body, { fontSize: 14, textAlign: "center" }]}>{t("theySee", { shares: describeShares(DEFAULT_SHARES, tr) })}</Text>
                <Text style={[styles.body, { fontSize: 12, textAlign: "center" }]}>{t("expires")}</Text>
                {url && (
                  <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", justifyContent: "center", marginTop: 4 }}>
                    <Button small icon="square.and.arrow.up" title={t("share")} onPress={() => Share.share({ message: t("message", { link: url }) })} />
                    <Button
                      small
                      variant="soft"
                      icon={copied ? "checkmark" : "doc.on.doc"}
                      title={copied ? t("copied") : t("copy")}
                      onPress={async () => {
                        await Clipboard.setStringAsync(url);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 1600);
                      }}
                    />
                  </View>
                )}
              </>
            )}
          </Card>
        </View>
      </ScrollView>
    </View>
  );
}
