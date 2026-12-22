"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import "./tacynt-loader.css";

const SEEN_KEY = "tacynt-loader-seen";
// Exécuté avant le premier affichage : évite un flash si le loader a déjà été vu.
const seenScript = `try{if(sessionStorage.getItem("${SEEN_KEY}"))document.documentElement.dataset.tlSeen="1"}catch(e){}`;
const noopSubscribe = () => () => {};

function Mark({ className = "", size }: { className?: string; size?: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg className={`tl-mark ${className}`} viewBox="50 66 400 415" width={size} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}b`} x1="62.5" y1="62.5" x2="437.5" y2="187.5" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2a3494" />
          <stop offset="1" stopColor="#6d28d9" />
        </linearGradient>
        <linearGradient id={`${id}n`} x1="179.7" y1="328.1" x2="320.3" y2="468.7" gradientUnits="userSpaceOnUse">
          <stop stopColor="#8b5cf6" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
        <radialGradient id={`${id}h`}>
          <stop offset=".35" stopColor="#5b8cf5" stopOpacity=".55" />
          <stop offset="1" stopColor="#22d3ee" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle className="tl-halo" cx="250" cy="398.44" r="150" fill={`url(#${id}h)`} />
      <path className="tl-bar" d="M112.5 128.125H387.5" stroke={`url(#${id}b)`} />
      <path className="tl-stem" d="M250 126.5625V287.5" stroke="#6d28d9" />
      <path className="tl-comet" d="M112.5 128.125H250V398" />
      <path className="tl-comet" d="M387.5 128.125H250V398" />
      <circle className="tl-ring" cx="250" cy="398.4375" r="70.3125" />
      <circle className="tl-node" cx="250" cy="398.4375" r="70.3125" fill={`url(#${id}n)`} />
    </svg>
  );
}

/** Indicateur compact en boucle : boutons, cartes, sections, loading.tsx. */
export function TacyntSpinner({ size = 40, label = "Chargement" }: { size?: number; label?: string }) {
  return (
    <span role="status" aria-label={label} style={{ display: "inline-block" }}>
      <Mark className="tl-loop" size={size} />
    </span>
  );
}

type Props = {
  /** false tant que l'app n'est pas prête ; le signal circule en attendant. */
  ready?: boolean;
  /** true : une seule fois par session de navigation. */
  once?: boolean;
  tone?: "dark" | "light";
  label?: string;
  onDone?: () => void;
};

/** Écran de chargement plein écran. */
export function TacyntLoader({ ready = true, once = true, tone = "dark", label = "Chargement", onDone }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  const [introOver, setIntroOver] = useState(false);
  const [gone, setGone] = useState(false);
  // Côté serveur : false ; côté client : lit le marqueur posé par seenScript.
  const seen = useSyncExternalStore(
    noopSubscribe,
    () => once && !!document.documentElement.dataset.tlSeen,
    () => false
  );

  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  // Attend la fin réelle de l'entrée, même si elle a démarré avant l'hydratation.
  useEffect(() => {
    let active = true;
    if (seen) {
      done.current?.();
      return;
    }
    // JavaScript actif : désactive le retrait de sécurité en CSS.
    root.current?.setAttribute("data-live", "");
    const intro = root.current?.querySelector(".tl-node")?.getAnimations?.()[0];
    Promise.resolve(intro?.finished)
      .catch(() => undefined)
      .then(() => active && setIntroOver(true));
    return () => {
      active = false;
    };
  }, [seen]);

  const phase = !introOver ? "intro" : ready ? "out" : "wait";

  // Pendant l'attente, mémorise l'avancée de la ligne pour finir sans saut.
  useEffect(() => {
    const line = root.current?.querySelector(".tl-line i");
    if (phase !== "wait" || !line) return;
    const t = setInterval(() => {
      const x = new DOMMatrix(getComputedStyle(line).transform).a;
      root.current?.style.setProperty("--tl-from", String(x));
    }, 100);
    return () => clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase !== "out" || gone) return;
    const t = setTimeout(() => {
      if (once) {
        try {
          sessionStorage.setItem(SEEN_KEY, "1");
        } catch {}
      }
      setGone(true);
      done.current?.();
    }, 800);
    return () => clearTimeout(t);
  }, [phase, gone, once]);

  if (gone || seen) return null;

  return (
    <>
      {once && <script dangerouslySetInnerHTML={{ __html: seenScript }} />}
      <div
        ref={root}
        className="tl"
        role="status"
        aria-label={`${label} de Tacynt`}
        data-phase={phase}
        data-tone={tone}
        data-once={once || undefined}
      >
        <Mark />
        <div className="tl-line"><i /></div>
        <p className="tl-label">{label}</p>
      </div>
    </>
  );
}
