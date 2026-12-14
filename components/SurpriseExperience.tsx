"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import { Sparkles } from "lucide-react";
import PhaseOneBreach from "./PhaseOneBreach";
import PhaseTwoReveal from "./PhaseTwoReveal";
import { playMorningChime, playWarningBeep, unlockAudio } from "@/lib/audio";

const MorningSurpriseScene = dynamic(() => import("./MorningSurpriseScene"), {
  ssr: false,
});

import type { FlowerDensity, SurpriseTheme } from "@/lib/surprise-config";

interface SurpriseExperienceProps {
  title?: string;
  subtitle?: string;
  enablePrank?: boolean;
  prankHeadline?: string;
  transferMessage?: string;
  transferSeconds?: number;
  requireTapToStart?: boolean;
  theme?: SurpriseTheme;
  flowerDensity?: FlowerDensity;
  enableSound?: boolean;
  showReplayButton?: boolean;
}

function lockEscapeKey(): void {
  if (typeof navigator === "undefined") return;
  const nav = navigator as Navigator & {
    keyboard?: {
      lock?: (keyCodes?: string[]) => Promise<void>;
      unlock?: () => void;
    };
  };
  try {
    nav.keyboard?.lock?.(["Escape"]).catch(() => {});
  } catch {
    // Keyboard Lock API not supported on this browser
  }
}

function unlockEscapeKey(): void {
  if (typeof navigator === "undefined") return;
  const nav = navigator as Navigator & {
    keyboard?: {
      unlock?: () => void;
    };
  };
  try {
    nav.keyboard?.unlock?.();
  } catch {
    // Ignore
  }
}

function vibrateDevice(pattern: number | number[]): void {
  if (typeof navigator === "undefined") return;
  try {
    if ("vibrate" in navigator) {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore on unsupported browsers
  }
}

async function requestScreenWakeLock(): Promise<WakeLockSentinel | null> {
  if (typeof navigator === "undefined" || !("wakeLock" in navigator)) {
    return null;
  }
  try {
    return await navigator.wakeLock.request("screen");
  } catch {
    return null;
  }
}

function requestAppFullscreen(lockKeys = false): void {
  if (typeof document === "undefined") return;
  const doc = document as Document & {
    webkitFullscreenElement?: Element | null;
  };
  if (doc.fullscreenElement || doc.webkitFullscreenElement) {
    if (lockKeys) lockEscapeKey();
    return;
  }

  const el = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
    msRequestFullscreen?: () => Promise<void> | void;
  };

  try {
    if (el.requestFullscreen) {
      el.requestFullscreen({ navigationUI: "hide" })
        .then(() => {
          if (lockKeys) lockEscapeKey();
        })
        .catch(() => {
          el.requestFullscreen()
            .then(() => {
              if (lockKeys) lockEscapeKey();
            })
            .catch(() => {});
        });
    } else if (el.webkitRequestFullscreen) {
      el.webkitRequestFullscreen();
      if (lockKeys) lockEscapeKey();
    } else if (el.msRequestFullscreen) {
      el.msRequestFullscreen();
    }
  } catch {
    // Browser requires user gesture; will retry on click/keydown
  }
}

export default function SurpriseExperience({
  title = "Günaydın günümün güneşi ☀️",
  subtitle = "Korktun mu? Sadece kalbini çaldım :)",
  enablePrank = true,
  prankHeadline = "KRİTİK GÜVENLİK İHLALİ TESPİT EDİLDİ!",
  transferMessage = "Galeri, Videolar ve Resimler dış sunucuya aktarılıyor...",
  transferSeconds = 20,
  requireTapToStart = true,
  theme = "sunrise",
  flowerDensity = "normal",
  enableSound = true,
  showReplayButton = true,
}: SurpriseExperienceProps) {
  const [urlOverride] = useState<{
    title?: string;
    subtitle?: string;
    transferSeconds?: number;
    enablePrank?: boolean;
    theme?: SurpriseTheme;
  }>(() => {
    if (typeof window === "undefined") return {};
    const params = new URLSearchParams(window.location.search);
    const n = params.get("n")?.trim();
    const t = params.get("t")?.trim();
    const s = params.get("s");
    const d = Number(params.get("d"));
    const p = params.get("p");
    const th = params.get("theme");
    return {
      title: t || (n ? `Günaydın ${n} ☀️` : undefined),
      subtitle: s !== null ? s : undefined,
      transferSeconds:
        Number.isFinite(d) && d >= 3 && d <= 60 ? Math.round(d) : undefined,
      enablePrank: p === "0" ? false : p === "1" ? true : undefined,
      theme:
        th === "sunrise" || th === "rose" || th === "dawn" ? th : undefined,
    };
  });

  const activeTitle = urlOverride.title ?? title;
  const activeSubtitle = urlOverride.subtitle ?? subtitle;
  const activeEnablePrank = urlOverride.enablePrank ?? enablePrank;
  const activeTheme = urlOverride.theme ?? theme;
  const activeTransferSeconds = urlOverride.transferSeconds ?? transferSeconds;
  const transferEnd = 2.0 + activeTransferSeconds;
  const wipeEnd = transferEnd + 2.0;
  const phaseOneDuration = activeEnablePrank ? wipeEnd + 1.0 : 0;

  const [hasStarted, setHasStarted] = useState(!requireTapToStart);
  const [elapsed, setElapsed] = useState(0);
  const [runId, setRunId] = useState(0);
  const [cancelClicked, setCancelClicked] = useState(false);
  const [fullscreenBlocked, setFullscreenBlocked] = useState(false);

  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const startRef = useRef<number | null>(null);
  const cuesFiredRef = useRef({
    alert: false,
    lastTickBucket: 0,
    wipeAlert: false,
    shutdown: false,
    morning: false,
  });

  const isPhaseTwo = elapsed >= phaseOneDuration;

  // Attempt fullscreen on load & on canonical user activation (click / keydown),
  // deter fullscreen exit during Phase 1, and unlock on Phase 2.
  useEffect(() => {
    if (!hasStarted) return;

    if (isPhaseTwo) {
      unlockEscapeKey();
      return;
    }

    requestAppFullscreen(true);

    const activate = () => {
      unlockAudio();
      requestAppFullscreen(true);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "Escape" ||
        e.key === "F11" ||
        e.key === "F5" ||
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "r")
      ) {
        e.preventDefault();
        e.stopPropagation();
        playWarningBeep("alert");
        vibrateDevice([250, 80, 200]);
        setFullscreenBlocked(true);
      }
      activate();
    };

    const handleFullscreenChange = () => {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
      };
      const inFs = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
      if (!inFs) {
        setFullscreenBlocked(true);
        playWarningBeep("alert");
        vibrateDevice([300, 100, 300]);
      } else {
        setFullscreenBlocked(false);
        lockEscapeKey();
      }
    };

    document.addEventListener("click", activate, { capture: true });
    document.addEventListener("keydown", handleKeyDown, { capture: true });
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener(
      "webkitfullscreenchange",
      handleFullscreenChange
    );

    return () => {
      document.removeEventListener("click", activate, { capture: true });
      document.removeEventListener("keydown", handleKeyDown, { capture: true });
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener(
        "webkitfullscreenchange",
        handleFullscreenChange
      );
    };
  }, [hasStarted, isPhaseTwo, runId]);

  // Release Wake Lock on unmount
  useEffect(() => {
    return () => {
      wakeLockRef.current?.release().catch(() => {});
    };
  }, []);

  // Prevent leaving the page (tab close, refresh, back button) during Phase 1
  useEffect(() => {
    if (!hasStarted || isPhaseTwo) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
      return "";
    };

    window.history.pushState({ locked: true }, "", window.location.href);
    const handlePopState = () => {
      window.history.pushState({ locked: true }, "", window.location.href);
      vibrateDevice([200, 80, 200]);
      requestAppFullscreen(true);
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("popstate", handlePopState);
    };
  }, [hasStarted, isPhaseTwo, runId]);

  // Master timeline loop
  useEffect(() => {
    if (!hasStarted) return;
    startRef.current = performance.now();
    cuesFiredRef.current = {
      alert: false,
      lastTickBucket: 0,
      wipeAlert: false,
      shutdown: false,
      morning: false,
    };

    let rafId = 0;

    const tick = (now: number) => {
      if (startRef.current === null) startRef.current = now;
      const sec = (now - startRef.current) / 1000;
      setElapsed(sec);

      const cues = cuesFiredRef.current;
      if (activeEnablePrank) {
        if (!cues.alert && sec >= 0.1) {
          cues.alert = true;
          if (enableSound) playWarningBeep("alert");
        }
        if (sec >= 2.0 && sec < transferEnd) {
          const bucket = Math.floor((sec - 2.0) / 4.0) + 1;
          if (bucket > cues.lastTickBucket) {
            cues.lastTickBucket = bucket;
            if (enableSound) playWarningBeep("tick");
          }
        }
        if (!cues.wipeAlert && sec >= transferEnd + 0.1) {
          cues.wipeAlert = true;
          if (enableSound) playWarningBeep("alert");
          vibrateDevice([220, 80, 220]);
        }
        if (!cues.shutdown && sec >= wipeEnd) {
          cues.shutdown = true;
          if (enableSound) playWarningBeep("shutdown");
        }
      }
      if (!cues.morning && sec >= phaseOneDuration) {
        cues.morning = true;
        if (enableSound) playMorningChime();
      }

      if (sec < phaseOneDuration + 0.5) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    hasStarted,
    runId,
    activeEnablePrank,
    enableSound,
    transferEnd,
    wipeEnd,
    phaseOneDuration,
  ]);

  const handleStart = useCallback(() => {
    if (enableSound) unlockAudio();
    requestAppFullscreen(activeEnablePrank);
    if (activeEnablePrank) {
      vibrateDevice([180, 80, 220]);
    }
    requestScreenWakeLock().then((sentinel) => {
      if (sentinel) wakeLockRef.current = sentinel;
    });
    setElapsed(0);
    setHasStarted(true);
  }, [activeEnablePrank, enableSound]);

  const handleAttemptCancel = useCallback(() => {
    if (enableSound) {
      unlockAudio();
      playWarningBeep("alert");
    }
    requestAppFullscreen(true);
    vibrateDevice([250, 80, 150]);
    setCancelClicked(true);
  }, [enableSound]);

  const handleReplay = useCallback(() => {
    if (enableSound) unlockAudio();
    requestAppFullscreen(activeEnablePrank);
    setCancelClicked(false);
    setFullscreenBlocked(false);
    setElapsed(0);
    setRunId((prev) => prev + 1);
  }, [activeEnablePrank, enableSound]);

  const themeGradientClass =
    activeTheme === "rose"
      ? "theme-rose-gradient"
      : activeTheme === "dawn"
        ? "theme-dawn-gradient"
        : "morning-sky-gradient";

  return (
    <main className="relative h-dvh w-screen touch-none overflow-hidden bg-black">
      {/* Warm morning sky background */}
      <div
        className={`${themeGradientClass} fixed inset-0 z-0 transition-opacity duration-700 ${
          hasStarted && isPhaseTwo ? "opacity-100" : "opacity-0"
        }`}
        aria-hidden="true"
      />

      {/* Pre-mounted 3D Three.js Scene so flower burst has zero shader stutter */}
      <MorningSurpriseScene
        key={runId}
        active={hasStarted && isPhaseTwo}
        density={flowerDensity}
      />

      {/* 1-Tap Entry Gate: guarantees Android Chrome & PC Fullscreen + Audio + WakeLock from 0.0s */}
      {!hasStarted && (
        <div
          onClick={handleStart}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") handleStart();
          }}
          className="fixed inset-0 z-40 flex h-dvh w-screen cursor-pointer flex-col items-center justify-center bg-gradient-to-b from-zinc-950 via-black to-zinc-950 px-6 text-center"
        >
          <div className="flex flex-col items-center gap-5">
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-amber-200/25 bg-amber-100/10 shadow-[0_0_30px_rgba(253,230,138,0.18)]">
              <Sparkles className="h-7 w-7 animate-pulse text-amber-200" />
            </div>
            <div className="space-y-1.5">
              <p className="font-serif text-2xl font-medium tracking-wide text-amber-50 sm:text-3xl">
                Sana özel bir mesaj var
              </p>
              <p className="text-xs tracking-widest text-zinc-400 uppercase">
                Görüntülemek için dokun
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Phase 1: Fake System Breach + 1s CRT Blackout */}
      {hasStarted && activeEnablePrank && !isPhaseTwo && (
        <PhaseOneBreach
          elapsed={elapsed}
          transferSeconds={activeTransferSeconds}
          prankHeadline={prankHeadline}
          transferMessage={transferMessage}
          onAttemptCancel={handleAttemptCancel}
          cancelClicked={cancelClicked}
          fullscreenBlocked={fullscreenBlocked}
        />
      )}

      {/* Phase 2: Romantic Reveal & Replay */}
      <PhaseTwoReveal
        visible={hasStarted && isPhaseTwo}
        title={activeTitle}
        subtitle={activeSubtitle}
        showReplayButton={showReplayButton}
        onReplay={handleReplay}
      />
    </main>
  );
}
