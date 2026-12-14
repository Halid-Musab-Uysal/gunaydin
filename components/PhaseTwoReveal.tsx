"use client";

import React from "react";
import { RotateCcw } from "lucide-react";

interface PhaseTwoRevealProps {
  visible: boolean;
  title: string;
  subtitle: string;
  showReplayButton?: boolean;
  onReplay: () => void;
}

export default function PhaseTwoReveal({
  visible,
  title,
  subtitle,
  showReplayButton = true,
  onReplay,
}: PhaseTwoRevealProps) {
  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-20 flex h-dvh w-screen flex-col items-center justify-center overflow-hidden px-6 text-center">
      {/* Soft center radial glow behind text for crisp legibility */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-100/55 blur-3xl sm:h-96 sm:w-96"
        aria-hidden="true"
      />

      {/* Romantic Greeting */}
      <div className="relative z-10 max-w-lg space-y-4">
        <h1
          className="animate-text-bloom font-serif text-4xl font-semibold leading-tight tracking-tight text-amber-950 drop-shadow-[0_2px_18px_rgba(255,248,225,0.95)] sm:text-5xl md:text-6xl"
          style={{
            textShadow:
              "0 2px 24px rgba(255, 250, 235, 0.95), 0 1px 4px rgba(255, 213, 128, 0.5)",
          }}
        >
          {title}
        </h1>

        {subtitle && (
          <p className="animate-subtitle-in font-handwriting text-lg font-medium text-rose-900/80 drop-shadow-[0_1px_10px_rgba(255,255,255,0.9)] sm:text-2xl">
            {subtitle}
          </p>
        )}
      </div>

      {/* Subtle bottom-right Replay button */}
      {showReplayButton && (
        <button
          type="button"
          onClick={onReplay}
          aria-label="Tekrar İzle"
          title="Tekrar İzle"
          className="fixed bottom-5 right-5 z-30 flex items-center gap-1.5 rounded-full bg-white/25 px-3 py-2 text-xs font-medium text-amber-950/45 backdrop-blur-sm transition-all duration-300 hover:bg-white/50 hover:text-amber-950/80 active:scale-95"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Tekrar İzle</span>
        </button>
      )}
    </div>
  );
}
