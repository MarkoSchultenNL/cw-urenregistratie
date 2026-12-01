"use client";
import { useEffect, useState, type ReactNode } from "react";

const BASE_LANDSCAPE = 1280; // ontwerpbreedte liggend
const BASE_PORTRAIT = 720; // ontwerpbreedte staand (2 kolommen tegels)
// Ondergrens van wat de schermen nodig hebben; daaronder vallen knoppen buiten beeld.
const MIN_HEIGHT = 700; // hoogste scherm: omschrijving met schermtoetsenbord + actiebalk
const MIN_WIDTH_LANDSCAPE = 900;
const MIN_WIDTH_PORTRAIT = 560;

/**
 * Berekent de schaal voor een scherm van w × h (CSS-pixels).
 * - Automatisch (fixed = 0): op schermbreedte (liggend 1280 px = 100%, staand 720 px = 100%),
 *   maar nooit zo groot dat de hoogte tekortschiet. Dat laatste speelt op tablets:
 *   liggend zijn die relatief laag, zeker met een adresbalk in beeld.
 * - Vaste schaal uit het beheer: geldt voor alle zuilen, dus wordt hij begrensd tot wat
 *   op dit scherm past (een schaal voor een grote zuil mag een tablet niet onbruikbaar maken).
 */
export function computeScale(w: number, h: number, fixed = 0): number {
  const portrait = h > w;
  if (fixed > 0) {
    const fits = Math.min(w / (portrait ? MIN_WIDTH_PORTRAIT : MIN_WIDTH_LANDSCAPE), h / MIN_HEIGHT);
    return Math.min(4, Math.max(0.5, Math.min(fixed, fits)));
  }
  const byWidth = w / (portrait ? BASE_PORTRAIT : BASE_LANDSCAPE);
  return Math.min(3, Math.max(0.5, Math.min(byWidth, h / MIN_HEIGHT)));
}

/**
 * Schaalt de hele zuil-UI mee met het scherm (zuil of tablet, liggend of staand).
 * Zie computeScale. Met ?scale= in de URL kan één apparaat een eigen, onbegrensde schaal krijgen.
 */
export default function KioskScaler({ children }: { children: ReactNode }) {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const compute = () => {
      const url = Number(new URLSearchParams(window.location.search).get("scale") || 0);
      if (url > 0) return setScale(Math.min(4, Math.max(0.5, url)));
      const fixed = Number(getComputedStyle(document.documentElement).getPropertyValue("--kiosk-scale") || 0);
      setScale(computeScale(window.innerWidth, window.innerHeight, fixed));
    };
    compute();
    window.addEventListener("resize", compute);
    const obs = new MutationObserver(compute);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["style"] });
    return () => {
      window.removeEventListener("resize", compute);
      obs.disconnect();
    };
  }, []);

  if (scale === 1) return <div className="@container h-dvh w-screen overflow-hidden">{children}</div>;
  return (
    <div className="h-dvh w-screen overflow-hidden">
      <div
        className="@container"
        style={{
          width: `${100 / scale}vw`,
          height: `${100 / scale}dvh`,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
      >
        {children}
      </div>
    </div>
  );
}
