"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import dynamic from "next/dynamic";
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

function requestAppFullscreen(): void {
  if (typeof document === "undefined") return;
  const doc = document as Document & {
    webkitFullscreenElement?: Element | null;
  };
  if (doc.fullscreenElement || doc.webkitFullscreenElement) return;

  const el = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
    msRequestFullscreen?: () => Promise<void> | void;
  };

  try {
    if (el.requestFullscreen) {
      el.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
    } else if (el.webkitRequestFullscreen) {
      el.webkitRequestFullscreen();
    } else if (el.msRequestFullscreen) {
      el.msRequestFullscreen();
    }
  } catch {
    // Browser requires user gesture; will retry on click/touchend/keydown
  }

  // Collapse mobile browser address bar when Fullscreen API is unavailable (e.g. iOS Safari)
  try {
    window.scrollTo(0, 1);
  } catch {
    // Ignore
  }
}

export default function SurpriseExperience({
  title = "Günaydın günümün güneşi ☀️",
  subtitle = "Korktun mu? Sadece kalbini çaldım :)",
}: SurpriseExperienceProps) {
  const [elapsed, setElapsed] = useState(0);
  const [runId, setRunId] = useState(0);
  const [cancelClicked, setCancelClicked] = useState(false);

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

  // Attempt fullscreen immediately on load & on any canonical user activation (click, touchend, keydown)
  useEffect(() => {
    requestAppFullscreen();
    if (isPhaseTwo) return;

    const activate = () => {
      unlockAudio();
      requestAppFullscreen();
    };

    document.addEventListener("click", activate, { capture: true });
    document.addEventListener("touchend", activate, {
      capture: true,
      passive: true,
    });
    document.addEventListener("keydown", activate, { capture: true });

    return () => {
      document.removeEventListener("click", activate, { capture: true });
      document.removeEventListener("touchend", activate, { capture: true });
      document.removeEventListener("keydown", activate, { capture: true });
    };
  }, [isPhaseTwo, runId]);

  // Prevent leaving the page (tab close, refresh, back button) during Phase 1
  useEffect(() => {
    if (isPhaseTwo) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
      return "";
    };

    window.history.pushState({ locked: true }, "", window.location.href);
    const handlePopState = () => {
      window.history.pushState({ locked: true }, "", window.location.href);
      requestAppFullscreen();
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("popstate", handlePopState);
    };
  }, [isPhaseTwo, runId]);

  // Master timeline loop
  useEffect(() => {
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
  }, [runId]);

  const handleAttemptCancel = useCallback(() => {
    unlockAudio();
    requestAppFullscreen();
    playWarningBeep("alert");
    setCancelClicked(true);
  }, []);

  const handleReplay = useCallback(() => {
    unlockAudio();
    requestAppFullscreen();
    setCancelClicked(false);
    setElapsed(0);
    setRunId((prev) => prev + 1);
  }, []);

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-black">
      {/* Warm morning sky background (revealed at 25.0s) */}
      <div
        className={`morning-sky-gradient fixed inset-0 z-0 transition-opacity duration-700 ${
          isPhaseTwo ? "opacity-100" : "opacity-0"
        }`}
        aria-hidden="true"
      />

      {/* Pre-mounted 3D Three.js Scene so flower burst has zero shader stutter */}
      <MorningSurpriseScene key={runId} active={isPhaseTwo} />

      {/* Phase 1: 0 - 25.0s Fake System Breach (20s transfer) + 1s CRT Blackout */}
      {!isPhaseTwo && (
        <PhaseOneBreach
          elapsed={elapsed}
          onAttemptCancel={handleAttemptCancel}
          cancelClicked={cancelClicked}
        />
      )}

      {/* Phase 2: 25.0s+ Romantic Reveal & Replay */}
      <PhaseTwoReveal
        visible={isPhaseTwo}
        title={title}
        subtitle={subtitle}
        onReplay={handleReplay}
      />
    </main>
  );
}
