import { NextRequest, NextResponse } from "next/server";
import {
  getStorageMode,
  getSurpriseConfig,
  saveSurpriseConfig,
  type SurpriseConfig,
} from "@/lib/surprise-config";

export async function GET() {
  const config = await getSurpriseConfig();
  return NextResponse.json(
    {
      config,
      storageMode: getStorageMode(),
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      pin?: string;
      config?: Partial<SurpriseConfig>;
    };

    const expectedPin = process.env.ADMIN_PIN || "1234";
    if (!body.pin || body.pin !== expectedPin) {
      return NextResponse.json(
        { ok: false, error: "Geçersiz yönetim PIN kodu." },
        { status: 401 }
      );
    }

    if (!body.config) {
      return NextResponse.json(
        { ok: false, error: "Ayar verisi eksik." },
        { status: 400 }
      );
    }

    const result = await saveSurpriseConfig(body.config);
    if (!result.ok) {
      return NextResponse.json(
        { ok: false, error: result.error },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      config: result.config,
      storageMode: getStorageMode(),
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Geçersiz istek formatı." },
      { status: 400 }
    );
  }
}
