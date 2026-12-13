"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import PhaseOneBreach from "./PhaseOneBreach";
import PhaseTwoReveal from "./PhaseTwoReveal";
import { playMorningChime, playWarningBeep, unlockAudio } from "@/lib/audio";

const MorningSurpriseScene = dynamic(() => import("./MorningSurpriseScene"), {
  ssr: false,
});

const PHASE_ONE_DURATION = 7.5; // seconds (0 - 6.5s breach, 6.5 - 7.5s blackout)

interface SurpriseExperienceProps {
  title?: string;
  subtitle?: string;
}

export default function SurpriseExperience({
  title = "Günaydın günümün güneşi ☀️",
  subtitle = "Korktun mu? Sadece kalbini çaldım :)",
}: SurpriseExperienceProps) {
  const [elapsed, setElapsed] = useState(0);
  const [runId, setRunId] = useState(0);

  const startRef = useRef<number | null>(null);
  const cuesFiredRef = useRef({
    alert: false,
    tick1: false,
    tick2: false,
    tick3: false,
    shutdown: false,
    morning: false,
  });

  useEffect(() => {
    startRef.current = performance.now();
    cuesFiredRef.current = {
      alert: false,
      tick1: false,
      tick2: false,
      tick3: false,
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
      if (!cues.tick1 && sec >= 2.2) {
        cues.tick1 = true;
        playWarningBeep("tick");
      }
      if (!cues.tick2 && sec >= 3.2) {
        cues.tick2 = true;
        playWarningBeep("tick");
      }
      if (!cues.tick3 && sec >= 4.7) {
        cues.tick3 = true;
        playWarningBeep("alert");
      }
      if (!cues.shutdown && sec >= 6.5) {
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

  const handleReplay = useCallback(() => {
    unlockAudio();
    setElapsed(0);
    setRunId((prev) => prev + 1);
  }, []);

  const isPhaseTwo = elapsed >= PHASE_ONE_DURATION;

  return (
    <main
      onPointerDown={unlockAudio}
      className="relative h-dvh w-screen overflow-hidden bg-black"
    >
      {/* Warm morning sky background (revealed at 7.5s) */}
      <div
        className={`morning-sky-gradient fixed inset-0 z-0 transition-opacity duration-700 ${
          isPhaseTwo ? "opacity-100" : "opacity-0"
        }`}
        aria-hidden="true"
      />

      {/* Pre-mounted 3D Three.js Scene so 7.5s burst has zero shader stutter */}
      <MorningSurpriseScene key={runId} active={isPhaseTwo} />

      {/* Phase 1: 0 - 7.5s Fake System Breach + 1s CRT Blackout */}
      {!isPhaseTwo && <PhaseOneBreach elapsed={elapsed} />}

      {/* Phase 2: 7.5s+ Romantic Reveal & Replay */}
      <PhaseTwoReveal
        visible={isPhaseTwo}
        title={title}
        subtitle={subtitle}
        onReplay={handleReplay}
      />
    </main>
  );
}
