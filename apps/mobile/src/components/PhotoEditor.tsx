import { connectionPhoto, lockerAvatarPath, type Person } from "@mgl/core";
import { api, listSharingWith, type SharingWith } from "@mgl/data";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, Text, View } from "react-native";
import { photosEnabled } from "@/lib/amplify";
import { changeAvatar, readAvatar, useUser } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { colors, shadow } from "@/lib/theme";
import { Avatar, Button, Card, ClayIcon, ErrorText, Icon, ProfilePhoto, styles, tap } from "./ui";

export function PhotoEditor() {
  const user = useUser();
  const t = useT("myProfile");
  const [busy, setBusy] = useState(false);
  const photo = (
    <ProfilePhoto uri={user?.picture} size={66}>
      <ClayIcon name="person" tone="porcelain" size={66} />
    </ProfilePhoto>
  );
  if (!user || !photosEnabled) return photo;
  return (
    <Pressable
      accessibilityLabel={t("changePhoto")}
      accessibilityRole="button"
      accessibilityState={{ busy }}
      disabled={busy}
      onPress={async () => {
        tap();
        setBusy(true);
        try {
          await changeAvatar(user.sub);
        } catch {
          Alert.alert(t("photoError"));
        } finally {
          setBusy(false);
        }
      }}
      style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}
    >
      {photo}
      <View style={[shadow, { position: "absolute", bottom: -2, right: -2, borderRadius: 14, width: 28, height: 28, backgroundColor: colors.rose, alignItems: "center", justifyContent: "center" }]}>
        {busy ? <ActivityIndicator size="small" color={colors.white} /> : <Icon name="pencil" color={colors.white} size={15} />}
      </View>
    </Pressable>
  );
}

const changed = new Set<(key: string, uri?: string) => void>();
const portrait = (id: string, jpeg?: string) => connectionPhoto(async req => api().graphql(req), id, jpeg);

export function LockerAvatar({ person, size, edit = false }: { person: Person; size: number; edit?: boolean }) {
  const user = useUser();
  const fallback = <Avatar name={person.name} color={person.color} size={size} />;
  const link = person.linked;
  if (!user || !photosEnabled || !link || person.kind !== "adult") return fallback;
  const id = user.sub + ":" + person.id;
  return (
    <LinkedPhoto key={id + link.connectionId + link.ended} id={id} sub={user.sub} cardId={person.id}
      connection={link.ended ? undefined : link.connectionId} size={size} edit={edit} fallback={fallback} />
  );
}

function LinkedPhoto({ id, sub, cardId, connection, size, edit, fallback }: {
  id: string; sub: string; cardId: string; connection?: string; size: number; edit: boolean; fallback: React.ReactNode;
}) {
  const t = useT("portraits");
  const common = useT("common");
  const [local, setLocal] = useState<string>();
  const [shared, setShared] = useState<string>();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    let modified = false;
    const update = (key: string, uri?: string) => {
      if (key === id) { modified = true; setLocal(uri); }
    };
    changed.add(update);
    void readAvatar(cardId).then(uri => { if (live && !modified) setLocal(uri); }).catch(() => {});
    if (connection) void portrait(connection).then(uri => { if (live) setShared(uri ?? undefined); }).catch(() => {});
    return () => { live = false; changed.delete(update); };
  }, [cardId, connection, id]);

  const face = <ProfilePhoto size={size} uri={local ?? shared}>{fallback}</ProfilePhoto>;
  if (!edit) return face;
  async function save(remove: boolean) {
    setBusy(true);
    try {
      let uri: string | undefined;
      if (remove) {
        const storage = await import("aws-amplify/storage");
        await storage.remove({ path: lockerAvatarPath(cardId) });
      } else {
        uri = await changeAvatar(sub, cardId);
        if (!uri) return;
      }
      changed.forEach(fn => fn(id, uri));
    } catch { Alert.alert(t("error")); }
    finally { setBusy(false); }
  }
  return (
    <Pressable disabled={busy} accessibilityRole="button" accessibilityLabel={t("private")}
      onPress={() => Alert.alert(t("private"), t("hint"), [
        { text: t("choose"), onPress: () => void save(false) },
        ...(local ? [{ text: t("remove"), style: "destructive" as const, onPress: () => void save(true) }] : []),
        { text: common("cancel"), style: "cancel" },
      ])}>
      {face}
      <View style={{ position: "absolute", bottom: 0, right: 0, backgroundColor: colors.rose, borderRadius: 14, padding: 6 }}>
        {busy ? <ActivityIndicator color={colors.white} /> : <Icon name="pencil" color={colors.white} size={16} />}
      </View>
    </Pressable>
  );
}

export function PhotoSharing({ sub, picture }: { sub: string; picture?: string }) {
  const t = useT("portraits");
  const [links, setLinks] = useState<SharingWith[]>([]);
  const [error, setError] = useState(false);
  useEffect(() => {
    let live = true;
    if (photosEnabled) void listSharingWith(sub).then(rows => { if (live) setLinks(rows); }, () => { if (live) setError(true); });
    return () => { live = false; };
  }, [sub]);
  if (error) return <ErrorText>{t("error")}</ErrorText>;
  if (!links.length) return null;
  return (
    <Card style={{ gap: 10 }}>
      <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
        {picture && <ProfilePhoto size={42} uri={picture}><View /></ProfilePhoto>}
        <Text style={[styles.h3, { flex: 1 }]}>{t("title")}</Text>
      </View>
      <Text style={styles.body}>{t(picture ? "explain" : "upload")}</Text>
      {links.map(link => <ShareRow key={link.id} link={link} picture={picture} />)}
    </Card>
  );
}

function ShareRow({ link, picture }: { link: SharingWith; picture?: string }) {
  const t = useT("portraits");
  const [shared, setShared] = useState<string | null>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    let live = true;
    void portrait(link.id).then(uri => { if (live) setShared(uri); }, () => { if (live) setError(true); });
    return () => { live = false; };
  }, [link.id]);
  async function save(remove: boolean) {
    setBusy(true);
    setError(false);
    try {
      let jpeg = "remove";
      if (!remove && picture) {
        const { manipulateAsync, SaveFormat } = await import("expo-image-manipulator");
        const result = await manipulateAsync(picture, [{ resize: { width: 160 } }], { format: SaveFormat.JPEG, compress: 0.7, base64: true });
        if (!result.base64) throw new Error();
        jpeg = result.base64;
      }
      setShared(await portrait(link.id, jpeg));
    } catch { setError(true); }
    finally { setBusy(false); }
  }
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.strong}>{link.ownerName}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
        {shared && <ProfilePhoto size={38} uri={shared}><View /></ProfilePhoto>}
        {picture && <Button small variant="soft" disabled={busy || shared === undefined} title={t(shared ? "update" : "share")} onPress={() => void save(false)} />}
        {shared && <Button small variant="ghost" disabled={busy} title={t("stop")} onPress={() => void save(true)} />}
      </View>
      {error && <ErrorText>{t("error")}</ErrorText>}
    </View>
  );
}
