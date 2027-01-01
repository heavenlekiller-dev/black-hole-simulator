import { NextResponse } from "next/server";
import { deriveQuantities, type BHParams } from "@/lib/physics";
import { localGrokReply } from "@/lib/grokLocal";
import {
  MAX_GROK_MESSAGE_LENGTH,
  GROK_UPSTREAM_TIMEOUT_MS,
  GROK_MAX_TOKENS,
  GROK_SERVICE_BUSY_FR,
  GROK_GENERIC_ERROR_FR,
  checkGrokRateLimit,
  checkAndIncrementGlobalGrokLimit,
  clientIpFromRequest,
} from "@/lib/grokApiLimits";

type Body = {
  message: string;
  params?: BHParams;
};

function logUpstreamFailure(context: string, detail: string) {
  console.error(`[api/grok] ${context}: ${detail}`);
}

export async function POST(req: Request) {
  const ip = clientIpFromRequest(req);
  const rate = checkGrokRateLimit(ip);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error:
          "Trop de requêtes. Patientez avant d'envoyer un autre message.",
      },
      {
        status: 429,
        headers: rate.retryAfterSec
          ? { "Retry-After": String(rate.retryAfterSec) }
          : undefined,
      },
    );
  }

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json(
      { error: GROK_GENERIC_ERROR_FR },
      { status: 400 },
    );
  }

  const message = (body.message ?? "").trim();
  if (!message) {
    return NextResponse.json(
      { error: GROK_GENERIC_ERROR_FR },
      { status: 400 },
    );
  }
  if (message.length > MAX_GROK_MESSAGE_LENGTH) {
    return NextResponse.json(
      {
        error: `Message trop long (maximum ${MAX_GROK_MESSAGE_LENGTH} caractères).`,
      },
      { status: 400 },
    );
  }

  const params: BHParams = body.params ?? {
    mass: 10,
    spin: 0.7,
    inclination: 65,
  };
  const derived = deriveQuantities(params);

  const apiKey = process.env.XAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      reply: localGrokReply(message, params, derived),
      source: "local",
    });
  }

  const global = checkAndIncrementGlobalGrokLimit();
  if (!global.allowed) {
    return NextResponse.json(
      { error: GROK_SERVICE_BUSY_FR },
      {
        status: 503,
        headers: global.retryAfterSec
          ? { "Retry-After": String(global.retryAfterSec) }
          : undefined,
      },
    );
  }

  try {
    const system = `You are Grok, embedded in Photon Sphere — an interactive Kerr black-hole observatory.
Be concise, scientifically accurate, and tie answers to the live simulation state when relevant.
Current parameters: M=${params.mass} M☉, a*=${params.spin}, inclination=${params.inclination}°.
Derived: rₛ=${derived.rsKm} km, T_H=${derived.hawkingK} K, r_ph=${derived.photonSphereKm} km (${derived.photonSphereRM} M), ISCO=${derived.iscoKm} km (${derived.iscoRM} M).`;

    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => controller.abort(),
      GROK_UPSTREAM_TIMEOUT_MS,
    );

    let res: Response;
    try {
      res = await fetch("https://api.x.ai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "grok-2-latest",
          messages: [
            { role: "system", content: system },
            { role: "user", content: message },
          ],
          temperature: 0.5,
          max_tokens: GROK_MAX_TOKENS,
        }),
        signal: controller.signal,
      });
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        logUpstreamFailure("timeout", "upstream aborted after deadline");
        return NextResponse.json({
          reply: localGrokReply(message, params, derived),
          source: "local-fallback",
        });
      }
      const msg = err instanceof Error ? err.message : "unknown";
      logUpstreamFailure("network", msg);
      return NextResponse.json({
        reply: localGrokReply(message, params, derived),
        source: "local-fallback",
      });
    } finally {
      clearTimeout(timeoutId);
    }

    if (!res.ok) {
      const bodyText = await res.text();
      logUpstreamFailure(
        "upstream_http",
        `status=${res.status} bodyLen=${bodyText.length}`,
      );
      return NextResponse.json({
        reply: localGrokReply(message, params, derived),
        source: "local-fallback",
      });
    }

    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const reply =
      data.choices?.[0]?.message?.content?.trim() ||
      localGrokReply(message, params, derived);

    return NextResponse.json({ reply, source: "grok" });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "unknown";
    logUpstreamFailure("handler", msg);
    return NextResponse.json({
      reply: localGrokReply(message, params, derived),
      source: "local-fallback",
    });
  }
}