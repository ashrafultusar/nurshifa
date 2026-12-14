import { NextRequest, NextResponse } from "next/server";
import { connectMongo } from "@/db/mongodb";
import { DEVICE_COOKIE_NAME } from "@/lib/device-fingerprint";
import { placeOrderCore, type PlaceOrderInput } from "@/lib/place-order";
import { getCachedCheckoutValidationData } from "@/lib/queries";

async function warmOrderPipeline() {
  await Promise.allSettled([connectMongo(), getCachedCheckoutValidationData()]);
}

export async function HEAD() {
  await warmOrderPipeline();
  return new NextResponse(null, {
    status: 204,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET() {
  await warmOrderPipeline();
  return NextResponse.json(
    { ok: true },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: NextRequest) {
  let body: PlaceOrderInput;
  try {
    body = (await req.json()) as PlaceOrderInput;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const result = await placeOrderCore({
    input: body,
    deviceCookieValue: req.cookies.get(DEVICE_COOKIE_NAME)?.value,
    forwardedFor: req.headers.get("x-forwarded-for"),
    realIp: req.headers.get("x-real-ip"),
    sourceUrl: req.headers.get("referer") ?? undefined,
  });

  const response = NextResponse.json(
    {
      ok: result.ok,
      order: result.order,
      error: result.error,
      blockedReason: result.blockedReason,
    },
    {
      status: result.ok ? 200 : 400,
      headers: { "Cache-Control": "no-store" },
    }
  );

  if (result.deviceCookie) {
    response.cookies.set(result.deviceCookie.name, result.deviceCookie.value, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: result.deviceCookie.maxAge,
    });
  }

  return response;
}
