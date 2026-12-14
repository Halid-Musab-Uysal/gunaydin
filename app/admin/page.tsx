"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  Database,
  ExternalLink,
  Eye,
  Lock,
  Palette,
  Save,
  ShieldAlert,
  Sparkles,
  Volume2,
  Wand2,
} from "lucide-react";
import type {
  FlowerDensity,
  SurpriseConfig,
  SurpriseTheme,
} from "@/lib/surprise-config";

const DEFAULT_FORM: SurpriseConfig = {
  name: "",
  title: "Günaydın günümün güneşi ☀️",
  subtitle: "Korktun mu? Sadece kalbini çaldım :)",
  enablePrank: true,
  prankHeadline: "KRİTİK GÜVENLİK İHLALİ TESPİT EDİLDİ!",
  transferMessage: "Galeri, Videolar ve Resimler dış sunucuya aktarılıyor...",
  transferSeconds: 20,
  requireTapToStart: true,
  theme: "sunrise",
  flowerDensity: "normal",
  enableSound: true,
  showReplayButton: true,
  updatedAt: "",
};

const PRESETS: Array<{
  label: string;
  badge: string;
  patch: Partial<SurpriseConfig>;
}> = [
  {
    label: "Klasik Şaka",
    badge: "Virüs + Çiçek",
    patch: {
      enablePrank: true,
      title: "Günaydın günümün güneşi ☀️",
      subtitle: "Korktun mu? Sadece kalbini çaldım :)",
      prankHeadline: "KRİTİK GÜVENLİK İHLALİ TESPİT EDİLDİ!",
      transferMessage:
        "Galeri, Videolar ve Resimler dış sunucuya aktarılıyor...",
      transferSeconds: 20,
      theme: "sunrise",
    },
  },
  {
    label: "Şakasız Çiçek",
    badge: "Doğrudan",
    patch: {
      enablePrank: false,
      title: "Günaydın güzelim 🌸",
      subtitle: "Günün en güzel anı gülümsemenle başlasın...",
      theme: "rose",
    },
  },
  {
    label: "Doğum Günü",
    badge: "Hızlı Şaka",
    patch: {
      enablePrank: true,
      title: "İyi ki doğdun birtanem 🎂☀️",
      subtitle: "Bir an korkuttum mu? Nice mutlu senelere!",
      transferSeconds: 10,
      theme: "dawn",
    },
  },
  {
    label: "Tatlı Özür",
    badge: "Şakasız",
    patch: {
      enablePrank: false,
      title: "Seni çok seviyorum ❤️",
      subtitle: "Gülümsemen her şeye değer...",
      theme: "rose",
    },
  },
];

const THEMES: Array<{
  id: SurpriseTheme;
  label: string;
  swatch: string;
}> = [
  {
    id: "sunrise",
    label: "Sabah Güneşi",
    swatch: "from-amber-200 via-rose-200 to-orange-100",
  },
  {
    id: "rose",
    label: "Gül Bahçesi",
    swatch: "from-pink-100 via-rose-200 to-pink-300",
  },
  {
    id: "dawn",
    label: "Şafak & Lavanta",
    swatch: "from-amber-100 via-orange-200 to-purple-200",
  },
];

export default function AdminPage() {
  const [form, setForm] = useState<SurpriseConfig>(DEFAULT_FORM);
  const [pin, setPin] = useState(() =>
    typeof window !== "undefined"
      ? window.sessionStorage.getItem("admin_pin") ?? ""
      : ""
  );
  const [storageMode, setStorageMode] = useState<"redis" | "local">("local");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [origin] = useState(() =>
    typeof window !== "undefined"
      ? window.location.origin
      : "https://gunaydin-eight.vercel.app"
  );

  useEffect(() => {
    fetch("/api/config", { cache: "no-store" })
      .then((res) => res.json())
      .then(
        (data: { config?: SurpriseConfig; storageMode?: "redis" | "local" }) => {
          if (data.config) setForm({ ...DEFAULT_FORM, ...data.config });
          if (data.storageMode) setStorageMode(data.storageMode);
        }
      )
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const applyNameToTitle = () => {
    const targetName = form.name.trim();
    if (!targetName) return;
    setForm((prev) => ({
      ...prev,
      title: `Günaydın ${targetName} ☀️`,
    }));
  };

  const applyPreset = (patch: Partial<SurpriseConfig>) => {
    setForm((prev) => {
      const next = { ...prev, ...patch };
      if (prev.name.trim() && patch.title?.startsWith("Günaydın")) {
        next.title = `Günaydın ${prev.name.trim()} ☀️`;
      }
      return next;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);

    try {
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem("admin_pin", pin);
      }

      const res = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin, config: form }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        config?: SurpriseConfig;
        storageMode?: "redis" | "local";
      };

      if (!res.ok || !data.ok) {
        setStatusMsg({
          type: "error",
          text: data.error || "Kaydedilemedi.",
        });
      } else {
        if (data.config) setForm(data.config);
        if (data.storageMode) setStorageMode(data.storageMode);
        setStatusMsg({
          type: "success",
          text: "Kaydedildi! Site ve Android APK artık bu ayarlarla açılacak.",
        });
      }
    } catch {
      setStatusMsg({
        type: "error",
        text: "Sunucuya bağlanılamadı.",
      });
    } finally {
      setSaving(false);
    }
  };

  const personalizedUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (form.name.trim()) params.set("n", form.name.trim());
    if (form.title.trim()) params.set("t", form.title.trim());
    if (form.subtitle.trim()) params.set("s", form.subtitle.trim());
    params.set("d", String(form.transferSeconds));
    params.set("p", form.enablePrank ? "1" : "0");
    params.set("theme", form.theme);
    return `${origin}/?${params.toString()}`;
  }, [
    origin,
    form.name,
    form.title,
    form.subtitle,
    form.transferSeconds,
    form.enablePrank,
    form.theme,
  ]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(personalizedUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore
    }
  };

  const previewThemeClass =
    form.theme === "rose"
      ? "theme-rose-gradient"
      : form.theme === "dawn"
        ? "theme-dawn-gradient"
        : "morning-sky-gradient";

  return (
    <div className="fixed inset-0 h-dvh w-screen overflow-y-auto bg-zinc-950 px-4 py-7 text-zinc-100 select-text sm:px-8">
      <div className="mx-auto max-w-6xl space-y-6 pb-14">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-400/10 text-amber-300">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-white">
                Sürpriz Yönetim Paneli
              </h1>
              <p className="text-xs text-zinc-400">
                Web sitesi ve Android APK buradan anında güncellenir
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs text-zinc-200 transition hover:border-zinc-500"
            >
              <Eye className="h-3.5 w-3.5" />
              Canlı Siteyi Aç
            </a>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium ${
                storageMode === "redis"
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-amber-500/30 bg-amber-500/10 text-amber-300"
              }`}
            >
              <Database className="h-3 w-3" />
              {storageMode === "redis" ? "Bulut DB Aktif" : "Yerel Mod"}
            </span>
          </div>
        </div>

        {/* Quick Presets */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-zinc-400">
            Hazır Şablonlar (Tek Tıkla Doldur)
          </p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset.patch)}
                className="flex flex-col items-start rounded-xl border border-zinc-800 bg-zinc-900/70 p-3 text-left transition hover:border-amber-400/40 hover:bg-zinc-900"
              >
                <span className="text-xs font-semibold text-white">
                  {preset.label}
                </span>
                <span className="mt-1 rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-amber-300">
                  {preset.badge}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          {/* Main Form */}
          <form
            onSubmit={handleSave}
            className="min-w-0 space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 shadow-xl"
          >
            {loading ? (
              <div className="py-12 text-center text-sm text-zinc-400">
                Mevcut ayarlar yükleniyor...
              </div>
            ) : (
              <>
                {/* Name + Title + Subtitle */}
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-zinc-300">
                      Kişi Adı (Opsiyonel)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={form.name}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, name: e.target.value }))
                        }
                        placeholder="Örn: Eylülümm, Zeynep..."
                        className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={applyNameToTitle}
                        disabled={!form.name.trim()}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-400/15 px-3 py-2 text-xs font-medium text-amber-200 transition hover:bg-amber-400/25 disabled:opacity-40"
                      >
                        <Wand2 className="h-3.5 w-3.5" />
                        Başlığa Ekle
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-zinc-300">
                      Sürpriz Ana Başlık (Aşama 2)
                    </label>
                    <input
                      type="text"
                      required
                      value={form.title}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, title: e.target.value }))
                      }
                      className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-zinc-300">
                      Alt Not
                    </label>
                    <input
                      type="text"
                      value={form.subtitle}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          subtitle: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Phase 1 Prank Section */}
                <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
                  <label className="flex cursor-pointer items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <ShieldAlert
                        className={`h-4 w-4 ${
                          form.enablePrank ? "text-red-400" : "text-zinc-500"
                        }`}
                      />
                      <div>
                        <p className="text-sm font-medium text-zinc-200">
                          Baştaki Virüs / İhlal Şakası
                        </p>
                        <p className="text-xs text-zinc-500">
                          Kapatırsanız doğrudan çiçek patlaması ve mesaj açılır
                        </p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={form.enablePrank}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          enablePrank: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-red-500"
                    />
                  </label>

                  {form.enablePrank && (
                    <div className="space-y-3 border-t border-zinc-800 pt-3">
                      <div className="space-y-1">
                        <label className="block text-[11px] font-medium text-zinc-400">
                          Şaka Ana Uyarı Başlığı
                        </label>
                        <input
                          type="text"
                          value={form.prankHeadline}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              prankHeadline: e.target.value,
                            }))
                          }
                          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-xs text-red-300 focus:border-red-500 focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-medium text-zinc-400">
                          Veri Aktarım Mesajı
                        </label>
                        <input
                          type="text"
                          value={form.transferMessage}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              transferMessage: e.target.value,
                            }))
                          }
                          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-xs text-zinc-200 focus:border-red-500 focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-zinc-400">
                            Sahte Veri Aktarım Süresi
                          </span>
                          <span className="font-mono font-semibold text-amber-300">
                            {form.transferSeconds} saniye
                          </span>
                        </div>
                        <div className="flex gap-2">
                          {[5, 10, 15, 20, 30].map((sec) => (
                            <button
                              key={sec}
                              type="button"
                              onClick={() =>
                                setForm((prev) => ({
                                  ...prev,
                                  transferSeconds: sec,
                                }))
                              }
                              className={`flex-1 rounded-lg border py-1.5 font-mono text-xs transition ${
                                form.transferSeconds === sec
                                  ? "border-amber-400 bg-amber-400/20 font-bold text-amber-200"
                                  : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700"
                              }`}
                            >
                              {sec}sn
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Theme & Visuals */}
                <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-zinc-300">
                    <Palette className="h-4 w-4 text-amber-300" />
                    <span>Arka Plan Teması & 3D Çiçek Yoğunluğu</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {THEMES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({ ...prev, theme: t.id }))
                        }
                        className={`flex flex-col items-center gap-1.5 rounded-lg border p-2 text-xs transition ${
                          form.theme === t.id
                            ? "border-amber-400 bg-amber-400/15 text-amber-200"
                            : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700"
                        }`}
                      >
                        <span
                          className={`h-5 w-full rounded bg-gradient-to-r ${t.swatch}`}
                        />
                        <span className="text-[11px]">{t.label}</span>
                      </button>
                    ))}
                  </div>

                  <div className="flex gap-2 pt-1">
                    {(
                      [
                        { id: "light", label: "Hafif Çiçek" },
                        { id: "normal", label: "Normal" },
                        { id: "dense", label: "Bol Çiçek" },
                      ] as Array<{ id: FlowerDensity; label: string }>
                    ).map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({ ...prev, flowerDensity: d.id }))
                        }
                        className={`flex-1 rounded-lg border py-1.5 text-xs transition ${
                          form.flowerDensity === d.id
                            ? "border-amber-400 bg-amber-400/20 font-medium text-amber-200"
                            : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700"
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Extra Toggles */}
                <div className="grid gap-2.5 sm:grid-cols-3">
                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/60 px-3 py-2.5">
                    <span className="flex items-center gap-1.5 text-xs text-zinc-300">
                      <Volume2 className="h-3.5 w-3.5 text-zinc-400" />
                      Sesler
                    </span>
                    <input
                      type="checkbox"
                      checked={form.enableSound}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          enableSound: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-amber-400"
                    />
                  </label>

                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/60 px-3 py-2.5">
                    <span className="text-xs text-zinc-300">
                      Dokun Girişi
                    </span>
                    <input
                      type="checkbox"
                      checked={form.requireTapToStart}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          requireTapToStart: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-amber-400"
                    />
                  </label>

                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/60 px-3 py-2.5">
                    <span className="text-xs text-zinc-300">
                      Tekrar İzle
                    </span>
                    <input
                      type="checkbox"
                      checked={form.showReplayButton}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          showReplayButton: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-amber-400"
                    />
                  </label>
                </div>

                {/* Admin PIN */}
                <div className="space-y-1.5 border-t border-zinc-800 pt-4">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                    <Lock className="h-3.5 w-3.5 text-zinc-400" />
                    Yönetim PIN Kodu (Varsayılan: 1234)
                  </label>
                  <input
                    type="password"
                    required
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    placeholder="PIN kodunu girin (1234)"
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 font-mono text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                {statusMsg && (
                  <div
                    className={`rounded-lg border px-3.5 py-2.5 text-xs ${
                      statusMsg.type === "success"
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                        : "border-red-500/30 bg-red-500/10 text-red-300"
                    }`}
                  >
                    {statusMsg.text}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-amber-300 disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  {saving
                    ? "Kaydediliyor..."
                    : "Kaydet (Site + APK Otomatik Güncellensin)"}
                </button>
              </>
            )}
          </form>

          {/* Right Column: Live Mobile Preview + Personalized Link */}
          <div className="min-w-0 space-y-5 lg:sticky lg:top-6">
            {/* Live Mobile Preview */}
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
              <p className="mb-3 text-xs font-medium text-zinc-400">
                Canlı Mobil Önizleme
              </p>
              <div className="mx-auto flex aspect-[9/16] max-h-[380px] flex-col overflow-hidden rounded-3xl border-4 border-zinc-800 bg-black shadow-2xl">
                {form.enablePrank && (
                  <div className="border-b border-red-500/40 bg-black px-3 py-2 text-center font-mono text-[9px] text-red-400">
                    1. Aşama: {form.transferSeconds + 5}sn Virüs Şakası Aktif
                  </div>
                )}
                <div
                  className={`${previewThemeClass} relative flex flex-1 flex-col items-center justify-center px-4 text-center`}
                >
                  <p className="font-serif text-xl font-semibold leading-snug text-amber-950">
                    {form.title || "Başlık"}
                  </p>
                  {form.subtitle && (
                    <p className="mt-2 font-handwriting text-sm text-rose-900/80">
                      {form.subtitle}
                    </p>
                  )}
                  {form.showReplayButton && (
                    <span className="absolute bottom-3 right-3 rounded-full bg-white/35 px-2 py-0.5 text-[9px] text-amber-950/70">
                      Tekrar İzle
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Shareable Personalized Link Box */}
            <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Kişiye Özel Link
                </h2>
                <p className="text-xs text-zinc-400">
                  İstediğiniz kişiye doğrudan bu ayarlarla link gönderin
                </p>
              </div>

              <div className="flex min-w-0 items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2">
                <code className="min-w-0 flex-1 truncate text-xs text-amber-200/90">
                  {personalizedUrl}
                </code>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md bg-zinc-800 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Kopyalandı
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Kopyala
                    </>
                  )}
                </button>
                <a
                  href={personalizedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-400/15 px-2.5 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-400/25"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Aç
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
