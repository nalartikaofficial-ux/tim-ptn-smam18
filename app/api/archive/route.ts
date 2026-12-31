import { NextResponse } from "next/server";

type JalurArsip = "SNBP" | "SNBT" | "Mandiri";

interface ArchiveRequestBody {
  jalur?: string;
  ringkasan?: Record<string, unknown>;
  rawData?: Record<string, unknown>;
}

const VALID_JALUR: readonly JalurArsip[] = ["SNBP", "SNBT", "Mandiri"];

export async function POST(req: Request) {
  const appsScriptUrl = (process.env.APPS_SCRIPT_URL || "").trim();
  const secretToken = (process.env.ARCHIVE_SECRET_TOKEN || "").trim();

  if (!appsScriptUrl || !secretToken) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Konfigurasi arsip server belum diisi. Atur APPS_SCRIPT_URL dan ARCHIVE_SECRET_TOKEN pada environment server (.env.local atau Vercel).",
      },
      { status: 500 }
    );
  }

  let body: ArchiveRequestBody;
  try {
    body = (await req.json()) as ArchiveRequestBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format data permintaan tidak valid." },
      { status: 400 }
    );
  }

  const jalur = String(body.jalur || "").trim() as JalurArsip;
  if (!VALID_JALUR.includes(jalur)) {
    return NextResponse.json(
      { ok: false, error: "Jalur arsip harus SNBP, SNBT, atau Mandiri." },
      { status: 400 }
    );
  }

  const ringkasan = body.ringkasan || {};
  const namaSiswa = String(ringkasan.nama || "").trim();
  if (!namaSiswa) {
    return NextResponse.json(
      { ok: false, error: "Nama siswa wajib diisi sebelum mengarsipkan." },
      { status: 400 }
    );
  }

  try {
    const upstreamRes = await fetch(appsScriptUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token: secretToken,
        jalur,
        ringkasan,
        rawData: body.rawData || {},
      }),
      redirect: "follow",
      cache: "no-store",
    });

    const rawText = await upstreamRes.text();
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Respons Apps Script bukan JSON valid. Pastikan Web App sudah di-deploy dengan akses Anyone.",
        },
        { status: 502 }
      );
    }

    if (!upstreamRes.ok || parsed.ok !== true) {
      return NextResponse.json(
        {
          ok: false,
          error:
            String(parsed.error || "") ||
            "Gagal menyimpan arsip ke Google Sheets & Drive.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json(parsed, { status: 200 });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Tidak dapat menghubungi Google Apps Script. Periksa APPS_SCRIPT_URL dan koneksi server.",
      },
      { status: 502 }
    );
  }
}
