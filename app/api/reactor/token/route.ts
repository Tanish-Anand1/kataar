import { NextRequest, NextResponse } from "next/server";

const TOKEN_LIFETIME_SECONDS = 6 * 60 * 60;

export const dynamic = "force-dynamic";

async function mintToken(model: string | null) {
  const apiKey = process.env.REACTOR_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "REACTOR_API_KEY is not set on the server" },
      {
        status: 500,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  console.log("[Kataar] minting Reactor token", { model: model ?? "default" });
  const res = await fetch("https://api.reactor.inc/tokens", {
    method: "POST",
    headers: {
      "Reactor-API-Key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ expires_after: TOKEN_LIFETIME_SECONDS }),
    cache: "no-store",
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: `Reactor /tokens returned ${res.status}` },
      {
        status: 502,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  const { jwt } = (await res.json()) as {
    jwt: string;
  };

  return NextResponse.json(
    { jwt, model },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}

export async function GET(request: NextRequest) {
  return mintToken(request.nextUrl.searchParams.get("model"));
}

export async function POST(request: NextRequest) {
  return mintToken(request.nextUrl.searchParams.get("model"));
}
