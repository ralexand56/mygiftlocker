"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";

/** A QR code for a link, drawn as inline SVG so someone nearby can scan it with their camera. */
export function QrSvg({ value, className = "h-28 w-28" }: { value: string; className?: string }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    let live = true;
    QRCode.toString(value, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#4A3B66", light: "#FFFFFF00" } }).then((s) => live && setSvg(s));
    return () => {
      live = false;
    };
  }, [value]);
  return <div role="img" aria-label={value} className={`shrink-0 rounded-xl bg-white p-2 [&>svg]:h-full [&>svg]:w-full ${className}`} dangerouslySetInnerHTML={{ __html: svg }} />;
}
