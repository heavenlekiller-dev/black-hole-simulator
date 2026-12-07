import { NextResponse } from "next/server";
import { deriveQuantities, type BHParams } from "@/lib/physics";
import { localGrokReply } from "@/lib/grokLocal";

type Body = {
  message: string;
  params?: BHParams;
};

export async function POST(req: Request) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const message = (body.message ?? "").trim();
  if (!message) {
    return NextResponse.json({ error: "Empty message" }, { status: 400 });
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

  try {
    const system = `You are Grok, embedded in Photon Sphere — an interactive Kerr black-hole observatory.
Be concise, scientifically accurate, and tie answers to the live simulation state when relevant.
Current parameters: M=${params.mass} M☉, a*=${params.spin}, inclination=${params.inclination}°.
Derived: rₛ=${derived.rsKm} km, T_H=${derived.hawkingK} K, r_ph=${derived.photonSphereKm} km (${derived.photonSphereRM} M), ISCO=${derived.iscoKm} km (${derived.iscoRM} M).`;

    const res = await fetch("https://api.x.ai/v1/chat/completions", {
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
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      return NextResponse.json({
        reply: `${localGrokReply(message, params, derived)}\n\n(Grok API fallback: ${res.status} ${text.slice(0, 120)})`,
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
  } catch {
    return NextResponse.json({
      reply: localGrokReply(message, params, derived),
      source: "local-fallback",
    });
  }
}
