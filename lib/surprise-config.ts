import { promises as fs } from "fs";
import path from "path";

export type SurpriseTheme = "sunrise" | "rose" | "dawn";
export type FlowerDensity = "light" | "normal" | "dense";

export interface SurpriseConfig {
  name: string;
  title: string;
  subtitle: string;
  enablePrank: boolean;
  prankHeadline: string;
  transferMessage: string;
  transferSeconds: number;
  requireTapToStart: boolean;
  theme: SurpriseTheme;
  flowerDensity: FlowerDensity;
  enableSound: boolean;
  showReplayButton: boolean;
  updatedAt: string;
}

export const DEFAULT_SURPRISE_CONFIG: SurpriseConfig = {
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
  updatedAt: new Date(0).toISOString(),
};

const REDIS_KEY = "gunaydin_surprise_config";
const LOCAL_CONFIG_PATH = path.join(
  process.cwd(),
  "data",
  "surprise-config.json"
);

function getRedisCredentials(): { url: string; token: string } | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (url && token) {
    return { url: url.replace(/\/$/, ""), token };
  }
  return null;
}

export function getStorageMode(): "redis" | "local" {
  return getRedisCredentials() ? "redis" : "local";
}

function sanitizeConfig(raw: Partial<SurpriseConfig>): SurpriseConfig {
  const transfer = Number(raw.transferSeconds);
  const clampedTransfer = Number.isFinite(transfer)
    ? Math.max(3, Math.min(60, Math.round(transfer)))
    : DEFAULT_SURPRISE_CONFIG.transferSeconds;

  const validThemes: SurpriseTheme[] = ["sunrise", "rose", "dawn"];
  const validDensities: FlowerDensity[] = ["light", "normal", "dense"];

  return {
    name: typeof raw.name === "string" ? raw.name.slice(0, 60) : "",
    title:
      typeof raw.title === "string" && raw.title.trim().length > 0
        ? raw.title.slice(0, 140)
        : DEFAULT_SURPRISE_CONFIG.title,
    subtitle:
      typeof raw.subtitle === "string"
        ? raw.subtitle.slice(0, 180)
        : DEFAULT_SURPRISE_CONFIG.subtitle,
    enablePrank:
      typeof raw.enablePrank === "boolean"
        ? raw.enablePrank
        : DEFAULT_SURPRISE_CONFIG.enablePrank,
    prankHeadline:
      typeof raw.prankHeadline === "string" &&
      raw.prankHeadline.trim().length > 0
        ? raw.prankHeadline.slice(0, 120)
        : DEFAULT_SURPRISE_CONFIG.prankHeadline,
    transferMessage:
      typeof raw.transferMessage === "string" &&
      raw.transferMessage.trim().length > 0
        ? raw.transferMessage.slice(0, 140)
        : DEFAULT_SURPRISE_CONFIG.transferMessage,
    transferSeconds: clampedTransfer,
    requireTapToStart:
      typeof raw.requireTapToStart === "boolean"
        ? raw.requireTapToStart
        : DEFAULT_SURPRISE_CONFIG.requireTapToStart,
    theme: validThemes.includes(raw.theme as SurpriseTheme)
      ? (raw.theme as SurpriseTheme)
      : DEFAULT_SURPRISE_CONFIG.theme,
    flowerDensity: validDensities.includes(raw.flowerDensity as FlowerDensity)
      ? (raw.flowerDensity as FlowerDensity)
      : DEFAULT_SURPRISE_CONFIG.flowerDensity,
    enableSound:
      typeof raw.enableSound === "boolean"
        ? raw.enableSound
        : DEFAULT_SURPRISE_CONFIG.enableSound,
    showReplayButton:
      typeof raw.showReplayButton === "boolean"
        ? raw.showReplayButton
        : DEFAULT_SURPRISE_CONFIG.showReplayButton,
    updatedAt:
      typeof raw.updatedAt === "string"
        ? raw.updatedAt
        : new Date().toISOString(),
  };
}

export async function getSurpriseConfig(): Promise<SurpriseConfig> {
  const redis = getRedisCredentials();

  if (redis) {
    try {
      const res = await fetch(`${redis.url}/get/${REDIS_KEY}`, {
        headers: { Authorization: `Bearer ${redis.token}` },
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as { result?: string | null };
        if (data.result) {
          let parsed: unknown = JSON.parse(data.result);
          if (typeof parsed === "string") {
            parsed = JSON.parse(parsed);
          }
          if (parsed && typeof parsed === "object") {
            return sanitizeConfig(parsed as Partial<SurpriseConfig>);
          }
        }
      }
    } catch {
      // Fallback to default on transient network error
    }
    return DEFAULT_SURPRISE_CONFIG;
  }

  try {
    const raw = await fs.readFile(LOCAL_CONFIG_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<SurpriseConfig>;
    return sanitizeConfig(parsed);
  } catch {
    return DEFAULT_SURPRISE_CONFIG;
  }
}

export async function saveSurpriseConfig(
  input: Partial<SurpriseConfig>
): Promise<{ ok: true; config: SurpriseConfig } | { ok: false; error: string }> {
  const nextConfig = sanitizeConfig({
    ...input,
    updatedAt: new Date().toISOString(),
  });

  const redis = getRedisCredentials();

  if (redis) {
    try {
      const res = await fetch(redis.url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${redis.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(["SET", REDIS_KEY, JSON.stringify(nextConfig)]),
        cache: "no-store",
      });
      if (!res.ok) {
        return {
          ok: false,
          error: `Redis kayıt hatası (${res.status}).`,
        };
      }
      return { ok: true, config: nextConfig };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error ? err.message : "Redis bağlantısı başarısız.",
      };
    }
  }

  // Local dev filesystem fallback
  try {
    await fs.mkdir(path.dirname(LOCAL_CONFIG_PATH), { recursive: true });
    await fs.writeFile(
      LOCAL_CONFIG_PATH,
      JSON.stringify(nextConfig, null, 2),
      "utf-8"
    );
    return { ok: true, config: nextConfig };
  } catch {
    return {
      ok: false,
      error:
        "Vercel ortamında kalıcı kayıt için Upstash Redis (KV_REST_API_URL / KV_REST_API_TOKEN) bağlanmalıdır.",
    };
  }
}
