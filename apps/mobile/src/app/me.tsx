import { PhotoEditor, PhotoSharing } from "@/components/PhotoEditor";
import { pastelFor } from "@mgl/core";
import { Stack, router, useNavigation } from "expo-router";
import { useRef, useState } from "react";
import { PersonForm, cleanForm, type FormValue } from "@/components/PersonForm";
import { Sheet } from "@/components/Sheet";
import { Button, ClayHero, ErrorText } from "@/components/ui";
import { useUser } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { useDiscardGuard } from "@/lib/discard";
import { saveSelf, useLocker } from "@/lib/store";

/** Your own sizes, dates and wishes: shared into gift exchanges and with connections you choose. */
export default function MeScreen() {
  const t = useT("myProfile");
  const tc = useT("common");
  const user = useUser();
  const { self } = useLocker();
  const ts = useT("locker.self");
  const [value, setValue] = useState<FormValue>({
    name: self?.name ?? (user?.hasName ? user.name : ""),
    kind: "adult",
    sizes: self?.sizes ?? {},
    birthday: self?.birthday,
    anniversary: self?.anniversary,
    favorites: self?.favorites,
    address: self?.address,
  });
  const navigation = useNavigation();
  const latest = useRef(value);
  const [initial, setInitial] = useState(value);
  const allowLeave = useDiscardGuard(JSON.stringify(value) !== JSON.stringify(initial));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    const v = cleanForm(value);
    setBusy(true);
    setError(null);
    try {
      await saveSelf(user?.sub ?? "me", {
        ...self,
        ...v,
        id: "self",
        kind: "adult",
        color: pastelFor(v.name || "Me"),
        payments: self?.payments,
        updatedAt: new Date().toISOString(),
      });
      setInitial(value);
      // The user may have kept editing or left while the request was in flight.
      if (latest.current !== value || !navigation.isFocused()) return;
      allowLeave();
      if (router.canGoBack()) router.back();
      else router.dismissTo("/");
    } catch (e) {
      setError(e instanceof Error ? e.message : tc("somethingWrong"));
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Stack.Screen options={{ title: t("title") }} />
      <Sheet
        footer={
          <>
            <ErrorText>{error}</ErrorText>
            <Button title={tc("save")} busy={busy} onPress={save} />
          </>
        }
      >
        <ClayHero title={t("title")} body={ts("addBody")} icon="person" tone="sage" artwork={<PhotoEditor />} />
        {user && <PhotoSharing key={user.sub} sub={user.sub} picture={user.picture} />}
        <PersonForm value={value} onChange={(next) => { latest.current = next; setValue(next); }} self />
      </Sheet>
    </>
  );
}
