/**
 * Import birthdays from the phone's contacts: explain, ask for access, pick people, save.
 * Contacts are read and matched on the phone; only the people picked here are saved.
 */
import { birthdayCandidates, lacksDetails, formatPartialDate, isChildBirthday, newId, pastelFor, type BirthdayCandidate, type ContactBirthday } from "@mgl/core";
import { Redirect, router } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, Linking, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AskButton } from "@/components/AskDetails";
import { ReminderPrompt } from "@/components/PhoneReminders";
import { Sheet } from "@/components/Sheet";
import { ClayFace } from "@/components/ClayArt";
import { Avatar, Button, Chip, ClayHero, ErrorText, Icon, Input, styles, tap } from "@/components/ui";
import { backendEnabled } from "@/lib/amplify";
import { useUser } from "@/lib/auth";
import { askForContacts, chooseMoreContacts, readContactBirthdays } from "@/lib/contacts";
import { useT, useTr } from "@/lib/i18n";
import { addPerson, savePerson, useLocker } from "@/lib/store";
import { colors } from "@/lib/theme";

type Step = "intro" | "reading" | "denied" | "list" | "ask";

export default function ImportBirthdaysScreen() {
  const t = useT("importBirthdays");
  const ta = useT("askDetails");
  const tr = useTr();
  const user = useUser();
  const { people } = useLocker();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<Step>("intro");
  const [limited, setLimited] = useState(false);
  const [contacts, setContacts] = useState<ContactBirthday[]>([]);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  /** Adult or child, where the owner changed our guess. */
  const [childSet, setChildSet] = useState<Record<string, boolean>>({});
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  /** Cards added or filled in so far, for the "ask them" step. */
  const [saved, setSaved] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const rows = useMemo(() => birthdayCandidates(contacts, people ?? []), [contacts, people]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? rows.filter((r) => r.name.toLowerCase().includes(q)) : rows;
  }, [rows, query]);

  if (backendEnabled && user === null) return <Redirect href="/" />;

  const isChild = (r: BirthdayCandidate) => childSet[r.key] ?? isChildBirthday(r.birthday);
  const chosen = rows.filter((r) => r.status !== "done" && picked.has(r.key));
  const selectable = shown.filter((r) => r.status !== "done");
  const allShown = selectable.length > 0 && selectable.every((r) => picked.has(r.key));

  const read = async () => {
    setError(null);
    setStep("reading");
    try {
      const access = await askForContacts();
      if (access === "denied") return setStep("denied");
      setLimited(access === "limited");
      setContacts(await readContactBirthdays());
      setStep("list");
    } catch (e) {
      console.warn("[contacts] read failed", e);
      setError(t("failed"));
      setStep("intro");
    }
  };

  const shareMore = async () => {
    try {
      await chooseMoreContacts();
      setContacts(await readContactBirthdays());
    } catch (e) {
      console.warn("[contacts] share more failed", e);
      setError(t("failed"));
    }
  };

  const toggle = (key: string) => {
    tap();
    const next = new Set(picked);
    if (!next.delete(key)) next.add(key);
    setPicked(next);
  };

  const toggleAll = () => {
    const next = new Set(picked);
    for (const r of selectable) allShown ? next.delete(r.key) : next.add(r.key);
    setPicked(next);
  };

  /** Returns the card's id. */
  const importOne = async (r: BirthdayCandidate): Promise<string> => {
    const card = r.status === "missing" ? people?.find((p) => p.id === r.personId) : undefined;
    if (card) {
      await savePerson(card.id, { name: card.name, relationship: card.relationship, birthday: r.birthday });
      return card.id;
    }
    const child = isChild(r);
    return addPerson(user?.sub, {
      id: newId("p_"),
      name: r.name,
      kind: child ? "child" : "adult",
      color: pastelFor(r.name),
      sizes: child ? { fit: "kids" } : {},
      birthday: r.birthday,
      guardians: child ? [user?.sub ?? "me"] : undefined,
      updatedAt: new Date().toISOString(),
    });
  };

  const save = async () => {
    setBusy(true);
    setError(null);
    const failed = new Set<string>();
    const ids = [...saved];
    const toAsk = chosen.some((r) => r.status === "missing" || !isChild(r));
    // A few at a time, so a long list is quick without flooding the backend.
    for (let i = 0; i < chosen.length; i += 5) {
      await Promise.all(
        chosen.slice(i, i + 5).map((r) =>
          importOne(r).then(
            (id) => ids.push(id),
            (e) => {
              console.warn("[contacts] import failed", e);
              failed.add(r.key);
            },
          ),
        ),
      );
    }
    setSaved(ids);
    if (failed.size === 0) return toAsk || saved.length > 0 ? setStep("ask") : router.back();
    // Saved people now match their new card; only the ones that failed stay selected.
    setPicked(failed);
    setError(t("partial", { count: failed.size }));
    setBusy(false);
  };

  if (step === "denied")
    return (
      <Sheet footer={<Button title={t("openSettings")} onPress={() => void Linking.openSettings()} />}>
        <Message title={t("deniedTitle")} body={t("deniedBody")} />
        <Button variant="ghost" title={t("retry")} onPress={read} />
      </Sheet>
    );

  if (step === "ask") {
    const asks = (people ?? []).filter((p) => saved.includes(p.id) && lacksDetails(p)).sort((a, b) => a.name.localeCompare(b.name));
    return (
      <Sheet footer={<Button title={ta("done")} onPress={() => router.back()} />}>
        <Message title={ta("listTitle")} body={ta("listBody")} />
        <View style={{ gap: 8 }}>
          {asks.map((p) => (
            <View key={p.id} style={{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.surface, borderRadius: 22, padding: 12 }}>
              <ClayFace radius={22} depth={4} />
              <Avatar name={p.name} color={p.color} size={40} />
              <Text style={[styles.strong, { flex: 1 }]}>{p.name}</Text>
              <AskButton person={p} title={ta("ask")} />
            </View>
          ))}
        </View>
        <Text style={[styles.body, { fontSize: 14, textAlign: "center", marginTop: 16 }]}>{ta("again")}</Text>
        <View style={{ marginTop: 20 }}>
          <ReminderPrompt />
        </View>
      </Sheet>
    );
  }

  if (step !== "list")
    return (
      <Sheet
        footer={
          <>
            <ErrorText>{error}</ErrorText>
            <Button title={step === "reading" ? t("reading") : t("start")} busy={step === "reading" || (backendEnabled && !people)} onPress={read} />
          </>
        }
      >
        <ClayHero title={t("title")} body={t("intro")} icon="person.crop.rectangle.stack" tone="aqua" />
        <View style={{ flexDirection: "row", gap: 12, backgroundColor: colors.white, borderRadius: 20, padding: 16 }}>
          <ClayFace tone="mint" radius={20} depth={4} />
          <Icon name="lock" size={18} color={colors.plum} />
          <Text style={[styles.body, { flex: 1, fontSize: 15 }]}>{t("private")}</Text>
        </View>
      </Sheet>
    );

  const more = limited && (
    <View style={{ gap: 8, alignItems: "flex-start" }}>
      <Text style={[styles.body, { fontSize: 14 }]}>{t("limited")}</Text>
      <Button small variant="soft" title={t("chooseMore")} disabled={busy} onPress={shareMore} />
    </View>
  );

  if (rows.length === 0)
    return (
      <Sheet footer={<Button title={t("retry")} onPress={read} />}>
        <Message title={t("emptyTitle")} body={t("emptyBody")} />
        <ErrorText>{error}</ErrorText>
        {more}
      </Sheet>
    );

  // A virtual list (not Sheet): some people have hundreds of birthdays saved.
  const column = { maxWidth: 640, width: "100%", alignSelf: "center" } as const;
  return (
    <View style={{ flex: 1, backgroundColor: colors.cream, paddingLeft: insets.left, paddingRight: insets.right }}>
      <FlatList
        data={shown}
        keyExtractor={(r) => r.key}
        extraData={[picked, childSet, busy]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[column, { padding: 16, gap: 8 }]}
        ListHeaderComponent={
          <View style={{ gap: 12, marginBottom: 6 }}>
            {more}
            <Input value={query} onChangeText={setQuery} placeholder={t("search")} accessibilityLabel={t("search")} clearButtonMode="while-editing" returnKeyType="search" />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Text style={[styles.body, { flex: 1, fontSize: 14 }]}>{t("childHint")}</Text>
              <Button small variant="soft" title={allShown ? t("clear") : t("selectAll")} disabled={busy || selectable.length === 0} onPress={toggleAll} />
            </View>
          </View>
        }
        renderItem={({ item: r }) => {
          const on = picked.has(r.key);
          const done = r.status === "done";
          return (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: on ? colors.mint : colors.surface, borderRadius: 20, borderCurve: "continuous", paddingRight: 12, opacity: done ? 0.55 : 1 }}>
              <ClayFace tone={on ? "mint" : "porcelain"} radius={20} depth={4} />
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on && !done, disabled: done || busy }}
                disabled={done || busy}
                onPress={() => toggle(r.key)}
                style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 12, padding: 14 }}
              >
                <Icon name={done ? "checkmark" : on ? "checkmark.square.fill" : "square"} size={22} color={on && !done ? colors.rose : colors.inkSoft} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.strong}>{r.name}</Text>
                  <Text style={[styles.body, { fontSize: 14 }]}>{formatPartialDate(r.birthday, tr)}</Text>
                  {r.status !== "new" && <Text style={[styles.body, { fontSize: 13 }]}>{t(r.status)}</Text>}
                </View>
              </Pressable>
              {on && r.status === "new" && <Chip label={t("child")} active={isChild(r)} onPress={() => !busy && setChildSet({ ...childSet, [r.key]: !isChild(r) })} />}
            </View>
          );
        }}
      />
      <View style={[column, { paddingHorizontal: 16, paddingTop: 10, paddingBottom: insets.bottom + 10 }]}>
        <ErrorText>{error}</ErrorText>
        <Button title={busy ? t("saving") : t("save", { count: chosen.length })} busy={busy} disabled={chosen.length === 0} onPress={save} />
      </View>
    </View>
  );
}

function Message({ title, body }: { title: string; body: string }) {
  return (
    <ClayHero title={title} body={body} icon="calendar" tone="sage" />
  );
}
