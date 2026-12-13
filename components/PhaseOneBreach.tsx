"use client";

import React, { useMemo } from "react";
import { ShieldAlert, Terminal, Wifi } from "lucide-react";

interface PhaseOneBreachProps {
  elapsed: number; // 0 to 7.5 seconds
}

const FAKE_LOGS = [
  "[SYS] root@kernel:~# bypass_sandbox --force",
  "[NET] Establishing TLS tunnel -> 185.220.101.47:443",
  "[OK]  Handshake verified (AES-256-GCM)",
  "[SCAN] Mounting /storage/emulated/0/DCIM/Camera...",
  "[FOUND] 1,428 photos, 89 videos indexed",
  "[UPL] Streaming IMG_20261210_091422.jpg (4.2 MB)",
  "[UPL] Streaming IMG_20261211_214011.jpg (3.8 MB)",
  "[UPL] Streaming VID_20261212_183305.mp4 (42.7 MB)",
  "[SYS] Reading /data/data/com.whatsapp/databases/msgstore.db",
  "[UPL] Compressing archive media_bundle_01.tar.gz...",
  "[NET] Packet rate: 94.6 MB/s -> remote_node_09",
  "[WARN] Local firewall disabled by PID 0041",
  "[UPL] Streaming /Pictures/Screenshots/* (100%)",
  "[OK]  Remote checksum verified: 0x9F4A2C8E",
  "[EXEC] Preparing permanent sector wipe (ZERO_FILL)...",
];

export default function PhaseOneBreach({ elapsed }: PhaseOneBreachProps) {
  const isStage1 = elapsed < 2.0; // 0 - 2.0s
  const isStage2 = elapsed >= 2.0 && elapsed < 4.5; // 2.0 - 4.5s
  const isStage3 = elapsed >= 4.5 && elapsed < 6.5; // 4.5 - 6.5s
  const isBlackout = elapsed >= 6.5; // 6.5 - 7.5s

  // Progress bar 0% -> 100% during 2.0s - 4.5s
  const transferProgress = useMemo(() => {
    if (elapsed < 2.0) return 0;
    if (elapsed >= 4.5) return 100;
    return Math.min(100, Math.round(((elapsed - 2.0) / 2.5) * 100));
  }, [elapsed]);

  // Deletion percentage 0% -> 100% and countdown 2.0s -> 0.0s during 4.5s - 6.5s
  const deleteProgress = useMemo(() => {
    if (elapsed < 4.5) return 0;
    if (elapsed >= 6.5) return 100;
    return Math.min(100, Math.round(((elapsed - 4.5) / 2.0) * 100));
  }, [elapsed]);

  const countdownSeconds = useMemo(() => {
    if (elapsed < 4.5) return "2.0";
    if (elapsed >= 6.5) return "0.0";
    return Math.max(0, 6.5 - elapsed).toFixed(1);
  }, [elapsed]);

  // Fast-scrolling visible logs during 2.0s - 6.5s
  const visibleLogs = useMemo(() => {
    if (elapsed < 2.0) {
      return [
        "[INIT] Intrusion vector detected on port 5555...",
        "[WARN] Unauthorized root shell active",
      ];
    }
    const logProgress = Math.min(1, (elapsed - 2.0) / 3.8);
    const count = Math.max(3, Math.floor(logProgress * FAKE_LOGS.length));
    return FAKE_LOGS.slice(Math.max(0, count - 8), count);
  }, [elapsed]);

  return (
    <div className="fixed inset-0 z-30 h-dvh w-screen overflow-hidden bg-black font-mono text-green-400">
      {/* Main terminal container that collapses like a CRT TV at 6.5s */}
      <div
        className={`relative flex h-full w-full flex-col justify-between p-4 sm:p-6 ${
          isBlackout
            ? "animate-crt-off"
            : "animate-border-flash animate-glitch-shake"
        }`}
      >
        {/* Subtle scanlines */}
        <div className="terminal-scanlines pointer-events-none absolute inset-0 z-10 opacity-70" />

        {/* Top Status Bar */}
        <div className="relative z-20 flex items-center justify-between border-b border-red-500/40 pb-2 text-[11px] tracking-wider text-red-400 sm:text-xs">
          <div className="flex items-center gap-1.5">
            <Terminal className="h-3.5 w-3.5 text-red-500" />
            <span>ROOT_SHELL // PID:9942</span>
          </div>
          <div className="flex items-center gap-1.5 text-red-500">
            <Wifi className="h-3.5 w-3.5 animate-pulse" />
            <span>BAĞLANTI AKTİF</span>
          </div>
        </div>

        {/* Center Alert & Dynamic Stage Content */}
        <div className="relative z-20 my-auto flex flex-col items-center gap-5 text-center">
          {/* Large Red Warning Icon */}
          <div className="relative flex items-center justify-center">
            <div className="absolute h-20 w-20 animate-ping rounded-full bg-red-600/25" />
            <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-red-500 bg-red-950/70 shadow-[0_0_25px_rgba(239,68,68,0.65)] sm:h-20 sm:w-20">
              <ShieldAlert className="h-9 w-9 text-red-500 sm:h-11 sm:w-11" />
            </div>
          </div>

          {/* Primary Alert Headline */}
          <div className="space-y-2 px-2">
            <h1 className="text-lg font-bold tracking-wide text-red-500 drop-shadow-[0_0_10px_rgba(239,68,68,0.7)] sm:text-2xl">
              KRİTİK GÜVENLİK İHLALİ TESPİT EDİLDİ!
            </h1>
            <p className="text-sm font-medium text-red-300 sm:text-base">
              {isStage1 && "Cihaza sızıldı..."}
              {isStage2 &&
                "Galeri, Videolar ve Resimler dış sunucuya aktarılıyor..."}
              {(isStage3 || isBlackout) && (
                <>
                  <span className="font-bold text-green-400">
                    TÜM DOSYALAR AKTARILDI.{" "}
                  </span>
                  <span className="text-red-400">
                    Bu cihazdaki veriler kalıcı olarak siliniyor...
                  </span>
                </>
              )}
            </p>
          </div>

          {/* Stage 2 & 3 Progress Bar */}
          {!isStage1 && (
            <div className="w-full max-w-md space-y-2 rounded border border-red-500/40 bg-zinc-950/90 p-3 text-left shadow-[0_0_20px_rgba(239,68,68,0.18)]">
              <div className="flex items-center justify-between text-xs">
                <span className="text-green-400">
                  {isStage2 ? "AKTARIM DURUMU:" : "KALICI SİLME İŞLEMİ:"}
                </span>
                <span
                  className={`font-bold ${
                    isStage2 ? "text-green-400" : "text-red-400"
                  }`}
                >
                  {isStage2
                    ? `%${transferProgress}`
                    : `%${deleteProgress} (${countdownSeconds}s)`}
                </span>
              </div>

              {/* Progress Bar Track */}
              <div className="h-3.5 w-full overflow-hidden rounded-sm border border-red-500/40 bg-black p-0.5">
                <div
                  className={`h-full transition-all duration-75 ${
                    isStage2
                      ? "bg-gradient-to-r from-green-600 via-green-400 to-emerald-300"
                      : "bg-gradient-to-r from-red-700 via-red-500 to-orange-400"
                  }`}
                  style={{
                    width: `${isStage2 ? transferProgress : deleteProgress}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Scrolling Fake System Logs */}
          <div className="w-full max-w-md overflow-hidden rounded border border-green-500/30 bg-black/85 p-3 text-left text-[11px] leading-relaxed text-green-400/90 sm:text-xs">
            <div className="mb-1 flex items-center justify-between border-b border-green-500/20 pb-1 text-[10px] text-green-500/70">
              <span>SYSTEM_LOG_STREAM</span>
              <span>LIVE</span>
            </div>
            <div className="flex h-36 flex-col justify-end space-y-1 overflow-hidden">
              {visibleLogs.map((line, index) => {
                const isWarn =
                  line.includes("[WARN]") || line.includes("[EXEC]");
                return (
                  <p
                    key={`${index}-${line.slice(0, 14)}`}
                    className={`truncate ${
                      isWarn ? "font-semibold text-red-400" : "text-green-400"
                    }`}
                  >
                    {line}
                  </p>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Footer */}
        <div className="relative z-20 flex items-center justify-between border-t border-red-500/30 pt-2 text-[10px] text-red-400/80 sm:text-xs">
          <span>ERR_CODE: 0xDEAD_BEEF</span>
          <span className="animate-pulse">ERİŞİM ENGELLENEMİYOR</span>
        </div>
      </div>
    </div>
  );
}
