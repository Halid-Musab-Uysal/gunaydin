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

// 0-2s: Alert, 2-22s: 20s Data Transfer, 22-24s: Wipe, 24-25s: 1s Blackout
const PHASE_ONE_DURATION = 25.0;

interface SurpriseExperienceProps {
  title?: string;
  subtitle?: string;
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
}: SurpriseExperienceProps) {
  const [hasStarted, setHasStarted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [runId, setRunId] = useState(0);
  const [cancelClicked, setCancelClicked] = useState(false);
  const [fullscreenBlocked, setFullscreenBlocked] = useState(false);

  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const startRef = useRef<number | null>(null);
  const cuesFiredRef = useRef({
    alert: false,
    tick1: false,
    tick2: false,
    tick3: false,
    tick4: false,
    tick5: false,
    wipeAlert: false,
    shutdown: false,
    morning: false,
  });

  const isPhaseTwo = elapsed >= PHASE_ONE_DURATION;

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
      tick1: false,
      tick2: false,
      tick3: false,
      tick4: false,
      tick5: false,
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
      if (!cues.alert && sec >= 0.1) {
        cues.alert = true;
        playWarningBeep("alert");
      }
      if (!cues.tick1 && sec >= 4.0) {
        cues.tick1 = true;
        playWarningBeep("tick");
      }
      if (!cues.tick2 && sec >= 8.0) {
        cues.tick2 = true;
        playWarningBeep("tick");
      }
      if (!cues.tick3 && sec >= 12.0) {
        cues.tick3 = true;
        playWarningBeep("tick");
      }
      if (!cues.tick4 && sec >= 16.0) {
        cues.tick4 = true;
        playWarningBeep("tick");
      }
      if (!cues.tick5 && sec >= 20.0) {
        cues.tick5 = true;
        playWarningBeep("tick");
      }
      if (!cues.wipeAlert && sec >= 22.1) {
        cues.wipeAlert = true;
        playWarningBeep("alert");
        vibrateDevice([220, 80, 220]);
      }
      if (!cues.shutdown && sec >= 24.0) {
        cues.shutdown = true;
        playWarningBeep("shutdown");
      }
      if (!cues.morning && sec >= PHASE_ONE_DURATION) {
        cues.morning = true;
        playMorningChime();
      }

      if (sec < PHASE_ONE_DURATION + 0.5) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [hasStarted, runId]);

  const handleStart = useCallback(() => {
    unlockAudio();
    requestAppFullscreen(true);
    vibrateDevice([180, 80, 220]);
    requestScreenWakeLock().then((sentinel) => {
      if (sentinel) wakeLockRef.current = sentinel;
    });
    setElapsed(0);
    setHasStarted(true);
  }, []);

  const handleAttemptCancel = useCallback(() => {
    unlockAudio();
    requestAppFullscreen(true);
    playWarningBeep("alert");
    vibrateDevice([250, 80, 150]);
    setCancelClicked(true);
  }, []);

  const handleReplay = useCallback(() => {
    unlockAudio();
    requestAppFullscreen(true);
    setCancelClicked(false);
    setFullscreenBlocked(false);
    setElapsed(0);
    setRunId((prev) => prev + 1);
  }, []);

  return (
    <main className="relative h-dvh w-screen touch-none overflow-hidden bg-black">
      {/* Warm morning sky background (revealed at 25.0s) */}
      <div
        className={`morning-sky-gradient fixed inset-0 z-0 transition-opacity duration-700 ${
          hasStarted && isPhaseTwo ? "opacity-100" : "opacity-0"
        }`}
        aria-hidden="true"
      />

      {/* Pre-mounted 3D Three.js Scene so flower burst has zero shader stutter */}
      <MorningSurpriseScene key={runId} active={hasStarted && isPhaseTwo} />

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

      {/* Phase 1: 0 - 25.0s Fake System Breach (20s transfer) + 1s CRT Blackout */}
      {hasStarted && !isPhaseTwo && (
        <PhaseOneBreach
          elapsed={elapsed}
          onAttemptCancel={handleAttemptCancel}
          cancelClicked={cancelClicked}
          fullscreenBlocked={fullscreenBlocked}
        />
      )}

      {/* Phase 2: 25.0s+ Romantic Reveal & Replay */}
      <PhaseTwoReveal
        visible={hasStarted && isPhaseTwo}
        title={title}
        subtitle={subtitle}
        onReplay={handleReplay}
      />
    </main>
  );
}
