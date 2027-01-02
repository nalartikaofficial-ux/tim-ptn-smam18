import { NextResponse } from "next/server";

type JalurArsip = "SNBP" | "SNBT" | "Mandiri";
type ArchiveMode = "SHEET" | "DRIVE";

interface ArchiveRequestBody {
  mode?: string;
  jalur?: string;
  ringkasan?: Record<string, unknown>;
  rawData?: Record<string, unknown>;
}

const VALID_JALUR: readonly JalurArsip[] = ["SNBP", "SNBT", "Mandiri"];
const VALID_MODES: readonly ArchiveMode[] = ["SHEET", "DRIVE"];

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
      { status: 503 }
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

  const modeRaw =
    body.mode === undefined ||
    body.mode === null ||
    String(body.mode).trim() === ""
      ? "SHEET"
      : String(body.mode).trim().toUpperCase();
  if (!VALID_MODES.includes(modeRaw as ArchiveMode)) {
    return NextResponse.json(
      { ok: false, error: "Mode arsip harus SHEET atau DRIVE." },
      { status: 400 }
    );
  }
  const mode = modeRaw as ArchiveMode;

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
        mode,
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
            (mode === "DRIVE"
              ? "Gagal menyimpan arsip Final ke Google Drive & Sheets."
              : "Gagal menyimpan riwayat konsultasi ke Google Sheet."),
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
