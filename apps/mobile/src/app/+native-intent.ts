/**
 * Links the system opens the app with. The share extension (components/ShareHandler.tsx) opens
 * `mygiftlocker://dataUrl=<key>`, which isn't a page: send it to the locker and let the share
 * handler read what was shared. Everything else routes as usual.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  if (path.includes("dataUrl=")) return "/";
  return path;
}
