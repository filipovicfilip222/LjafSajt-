import { NextResponse } from "next/server";

/* Da li je Ljaf uživo na Kicku, preko zvaničnog API-ja.
   Traži KICK_CLIENT_ID i KICK_CLIENT_SECRET (kick.com → Settings → Developer).
   Bez njih, ili kad Kick ne odgovori, vraća live: null i sajt ne tvrdi ništa. */

export const dynamic = "force-dynamic";

let token: { value: string; until: number } | null = null;

async function getToken(id: string, secret: string) {
  if (token && token.until > Date.now()) return token.value;
  const res = await fetch("https://id.kick.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: secret }),
    cache: "no-store",
    signal: AbortSignal.timeout(4000),
  });
  if (!res.ok) throw new Error(`token ${res.status}`);
  const j = (await res.json()) as { access_token: string; expires_in: number };
  token = { value: j.access_token, until: Date.now() + (Number(j.expires_in) - 120) * 1000 };
  return token.value;
}

const reply = (body: object, seconds: number) =>
  NextResponse.json(body, {
    headers: { "Cache-Control": `public, max-age=0, s-maxage=${seconds}, stale-while-revalidate=30` },
  });

export async function GET() {
  const id = process.env.KICK_CLIENT_ID?.trim();
  const secret = process.env.KICK_CLIENT_SECRET?.trim();
  if (!id || !secret) return reply({ live: null }, 3600);
  try {
    const res = await fetch("https://api.kick.com/public/v1/channels?slug=ljaf", {
      headers: { Authorization: `Bearer ${await getToken(id, secret)}` },
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (res.status === 401) token = null;
    if (!res.ok) throw new Error(`kanal ${res.status}`);
    const { data } = (await res.json()) as {
      data?: { stream_title?: string; stream?: { is_live?: boolean; viewer_count?: number } }[];
    };
    const c = data?.[0];
    if (typeof c?.stream?.is_live !== "boolean") throw new Error("nepoznat odgovor");
    return reply(
      { live: c.stream.is_live, gledaoci: c.stream.viewer_count ?? null, naslov: c.stream_title ?? null },
      60,
    );
  } catch (e) {
    console.error("Kick status:", e instanceof Error ? e.message : e);
    return reply({ live: null }, 30);
  }
}
