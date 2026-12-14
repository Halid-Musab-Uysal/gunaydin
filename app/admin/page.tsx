"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  Database,
  ExternalLink,
  Lock,
  Save,
  Sparkles,
  Wand2,
} from "lucide-react";
import type { SurpriseConfig } from "@/lib/surprise-config";

const DEFAULT_FORM: SurpriseConfig = {
  name: "",
  title: "Günaydın günümün güneşi ☀️",
  subtitle: "Korktun mu? Sadece kalbini çaldım :)",
  transferSeconds: 20,
  requireTapToStart: true,
  updatedAt: "",
};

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
          if (data.config) setForm(data.config);
          if (data.storageMode) setStorageMode(data.storageMode);
        }
      )
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const applyNameToTitle = (customName?: string) => {
    const targetName = (customName ?? form.name).trim();
    if (!targetName) return;
    setForm((prev) => ({
      ...prev,
      title: `Günaydın ${targetName} ☀️`,
    }));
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
    return `${origin}/?${params.toString()}`;
  }, [origin, form.name, form.title, form.subtitle, form.transferSeconds]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(personalizedUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="fixed inset-0 h-dvh w-screen overflow-y-auto bg-zinc-950 px-4 py-8 text-zinc-100 select-text">
      <div className="mx-auto max-w-xl space-y-6 pb-12">
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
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

        {/* Cloud DB info if running without Redis env vars */}
        {storageMode === "local" && (
          <div className="rounded-xl border border-amber-500/25 bg-amber-950/20 p-4 text-xs leading-relaxed text-amber-200/90">
            <p className="font-semibold text-amber-300">
              Vercel&apos;de kalıcı kayıt için (1 dakikalık kurulum):
            </p>
            <p className="mt-1 text-amber-200/80">
              Vercel Dashboard → Projeniz → <strong>Storage</strong> →{" "}
              <strong>Upstash Redis</strong> oluşturup projeye bağlayın (veya{" "}
              <code className="rounded bg-black/40 px-1 py-0.5">
                UPSTASH_REDIS_REST_URL
              </code>{" "}
              ve{" "}
              <code className="rounded bg-black/40 px-1 py-0.5">
                UPSTASH_REDIS_REST_TOKEN
              </code>{" "}
              ekleyin). Bağladığınız an panelden kaydettiğiniz isim tüm APK ve
              web ziyaretçilerine anında yansır.
            </p>
          </div>
        )}

        {/* Main Form */}
        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 shadow-xl"
        >
          {loading ? (
            <div className="py-10 text-center text-sm text-zinc-400">
              Mevcut ayarlar yükleniyor...
            </div>
          ) : (
            <>
              {/* Target Name */}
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
                    placeholder="Örn: Zeynep, Sevgilim..."
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => applyNameToTitle()}
                    disabled={!form.name.trim()}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-400/15 px-3 py-2 text-xs font-medium text-amber-200 transition hover:bg-amber-400/25 disabled:opacity-40"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    Başlığa Ekle
                  </button>
                </div>
              </div>

              {/* Main Greeting Title */}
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
                  placeholder="Günaydın günümün güneşi ☀️"
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              {/* Subtitle */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-300">
                  Alt Not
                </label>
                <input
                  type="text"
                  value={form.subtitle}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, subtitle: e.target.value }))
                  }
                  placeholder="Korktun mu? Sadece kalbini çaldım :)"
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              {/* Transfer Duration */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-zinc-300">
                    Sahte Veri Aktarım Süresi
                  </label>
                  <span className="font-mono text-xs font-semibold text-amber-300">
                    {form.transferSeconds} saniye
                  </span>
                </div>
                <div className="flex gap-2">
                  {[5, 10, 15, 20, 30].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, transferSeconds: sec }))
                      }
                      className={`flex-1 rounded-lg border py-2 font-mono text-xs transition ${
                        form.transferSeconds === sec
                          ? "border-amber-400 bg-amber-400/20 font-bold text-amber-200"
                          : "border-zinc-700 bg-zinc-950 text-zinc-400 hover:border-zinc-600"
                      }`}
                    >
                      {sec}sn
                    </button>
                  ))}
                </div>
              </div>

              {/* Tap to Start Toggle */}
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/60 px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-zinc-200">
                    &quot;Görüntülemek için dokun&quot; Girişi
                  </p>
                  <p className="text-xs text-zinc-500">
                    Web tarayıcısında tam ekran ve ses için önerilir (APK için
                    kapatabilirsiniz)
                  </p>
                </div>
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

              {/* Admin PIN */}
              <div className="space-y-1.5 border-t border-zinc-800 pt-4">
                <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                  <Lock className="h-3.5 w-3.5 text-zinc-400" />
                  Yönetim PIN Kodu (Varsayılan: 1234 — ADMIN_PIN ile
                  değiştirilebilir)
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

        {/* Shareable Personalized Link Box */}
        <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Kişiye Özel Doğrudan Link
              </h2>
              <p className="text-xs text-zinc-400">
                Veritabanı olmadan da bu linkle istediğiniz ismi gönderebilirsiniz
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2">
            <code className="flex-1 truncate text-xs text-amber-200/90">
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
  );
}
