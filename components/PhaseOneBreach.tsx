"use client";

import React, { useMemo } from "react";
import { ShieldAlert, Terminal, Wifi } from "lucide-react";

interface PhaseOneBreachProps {
  elapsed: number;
  transferSeconds?: number;
  prankHeadline?: string;
  transferMessage?: string;
  onAttemptCancel: () => void;
  cancelClicked: boolean;
  fullscreenBlocked: boolean;
}

const FAKE_LOGS = [
  "[SYS] root@kernel:~# bypass_sandbox --force",
  "[NET] Establishing TLS tunnel -> 185.220.101.47:443",
  "[OK]  Handshake verified (AES-256-GCM)",
  "[SCAN] Mounting /storage/emulated/0/DCIM/Camera...",
  "[FOUND] 2,847 photos, 164 videos indexed (14.8 GB)",
  "[UPL] Streaming IMG_20261210_091422.jpg (4.2 MB)",
  "[UPL] Streaming IMG_20261211_214011.jpg (3.8 MB)",
  "[UPL] Streaming VID_20261212_183305.mp4 (42.7 MB)",
  "[SYS] Reading /data/data/com.whatsapp/databases/msgstore.db",
  "[UPL] Uploading WhatsApp_Media_Archive_01.tar.gz (186.4 MB)",
  "[NET] Packet rate: 68.4 MB/s -> remote_node_09",
  "[UPL] Streaming /DCIM/Screenshots/Screenshot_2026*.png",
  "[WARN] Local firewall disabled by PID 0041",
  "[UPL] Streaming IMG_20261129_142210.heic (5.1 MB)",
  "[UPL] Streaming VID_20261201_201544.mp4 (118.2 MB)",
  "[SYS] Exporting /Contacts/contacts2.db (1,120 entries)",
  "[UPL] Streaming /Pictures/Favorites/* (412 items)",
  "[NET] Mirroring /Download/Documents_Backup.zip (94.1 MB)",
  "[UPL] Streaming /DCIM/Camera/IMG_20261205_1109.jpg (4.6 MB)",
  "[UPL] Streaming /DCIM/Camera/VID_20261208_2311.mp4 (204.5 MB)",
  "[SYS] Bypassing iCloud / Google Photos local cache lock...",
  "[UPL] Streaming /Movies/Instagram_Exports/* (318.0 MB)",
  "[NET] Packet rate: 84.9 MB/s -> remote_node_09 [ENCRYPTED]",
  "[UPL] Uploading Notes_Private_Sync.sqlite (12.4 MB)",
  "[UPL] Streaming /DCIM/Camera/IMG_20261213_0042.jpg (6.2 MB)",
  "[OK]  Media bundle part 1/3 verified on remote server",
  "[UPL] Uploading Media_Bundle_Part_02.tar.gz (1.24 GB)",
  "[UPL] Uploading Media_Bundle_Part_03.tar.gz (980.6 MB)",
  "[OK]  Remote checksum verified: 0x9F4A2C8E",
  "[EXEC] Preparing permanent sector wipe (ZERO_FILL)...",
];

const TOTAL_SIZE_GB = 14.8;

export default function PhaseOneBreach({
  elapsed,
  transferSeconds = 20,
  prankHeadline = "KRİTİK GÜVENLİK İHLALİ TESPİT EDİLDİ!",
  transferMessage = "Galeri, Videolar ve Resimler dış sunucuya aktarılıyor...",
  onAttemptCancel,
  cancelClicked,
  fullscreenBlocked,
}: PhaseOneBreachProps) {
  const transferEnd = 2.0 + transferSeconds;
  const wipeEnd = transferEnd + 2.0;

  const isStage1 = elapsed < 2.0;
  const isStage2 = elapsed >= 2.0 && elapsed < transferEnd;
  const isStage3 = elapsed >= transferEnd && elapsed < wipeEnd;
  const isBlackout = elapsed >= wipeEnd;

  // Progress bar 0% -> 100% during 2.0s - transferEnd
  const transferProgress = useMemo(() => {
    if (elapsed < 2.0) return 0;
    if (elapsed >= transferEnd) return 100;
    const linear = (elapsed - 2.0) / transferSeconds;
    // Subtle realistic micro-variation so it feels like real network chunks
    const jitter = Math.sin(linear * Math.PI * 14) * 0.008;
    const clamped = Math.max(0, Math.min(1, linear + jitter));
    return Math.min(100, Math.round(clamped * 100));
  }, [elapsed, transferEnd, transferSeconds]);

  const transferredGB = useMemo(() => {
    return ((transferProgress / 100) * TOTAL_SIZE_GB).toFixed(2);
  }, [transferProgress]);

  // Deletion percentage 0% -> 100% and countdown 2.0s -> 0.0s
  const deleteProgress = useMemo(() => {
    if (elapsed < transferEnd) return 0;
    if (elapsed >= wipeEnd) return 100;
    return Math.min(100, Math.round(((elapsed - transferEnd) / 2.0) * 100));
  }, [elapsed, transferEnd, wipeEnd]);

  const countdownSeconds = useMemo(() => {
    if (elapsed < transferEnd) return "2.0";
    if (elapsed >= wipeEnd) return "0.0";
    return Math.max(0, wipeEnd - elapsed).toFixed(1);
  }, [elapsed, transferEnd, wipeEnd]);

  // Scrolling visible logs across 2.0s - wipeEnd
  const visibleLogs = useMemo(() => {
    if (elapsed < 2.0) {
      return [
        "[INIT] Intrusion vector detected on port 5555...",
        "[WARN] Unauthorized root shell active",
      ];
    }
    const logSpan = Math.max(1, wipeEnd - 2.8);
    const logProgress = Math.min(1, (elapsed - 2.0) / logSpan);
    const count = Math.max(3, Math.floor(logProgress * FAKE_LOGS.length));
    return FAKE_LOGS.slice(Math.max(0, count - 8), count);
  }, [elapsed, wipeEnd]);

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      className="fixed inset-0 z-30 h-dvh w-screen overflow-hidden bg-black font-mono text-green-400"
    >
      {/* Main terminal container that collapses like a CRT TV at 24.0s */}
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
              {prankHeadline}
            </h1>
            <p className="text-sm font-medium text-red-300 sm:text-base">
              {isStage1 && "Cihaza sızıldı..."}
              {isStage2 && transferMessage}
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
                  {isStage2
                    ? `AKTARIM (${transferredGB} / ${TOTAL_SIZE_GB} GB):`
                    : "KALICI SİLME İŞLEMİ:"}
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
            <div className="flex h-32 flex-col justify-end space-y-1 overflow-hidden sm:h-36">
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

          {/* Fake Cancel / Stop Button — tapping it grants genuine browser user-activation for fullscreen & audio */}
          <button
            type="button"
            onClick={onAttemptCancel}
            className={`w-full max-w-md rounded border px-4 py-2.5 text-xs font-bold tracking-wider uppercase transition-all active:scale-95 sm:text-sm ${
              cancelClicked || fullscreenBlocked
                ? "border-red-600 bg-red-950/90 text-red-400 shadow-[0_0_15px_rgba(220,38,38,0.45)]"
                : "animate-pulse border-red-500 bg-red-600/25 text-red-200 shadow-[0_0_18px_rgba(239,68,68,0.4)] hover:bg-red-600/40"
            }`}
          >
            {fullscreenBlocked
              ? "TAM EKRAN KİLİDİ AKTİF — ÇIKIŞ ENGELLENDİ!"
              : cancelClicked
                ? "ENGEL BAŞARISIZ — YETKİ REDDEDİLDİ!"
                : "BAĞLANTIYI KES / İŞLEMİ İPTAL ET"}
          </button>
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
