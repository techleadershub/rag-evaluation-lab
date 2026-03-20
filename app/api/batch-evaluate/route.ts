import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { initStore, search } from "@/lib/vector-store";
import { NOVACORP_POLICY } from "@/lib/novacorp-document";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function evaluateOne(question: string, groundTruth: string) {
  const chunks = await search(question, 5);
  const context = chunks.map((c, i) => `[${i + 1}] ${c.text}`).join("\n\n");
  const ansResp = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: "You are NovaCorp's HR assistant. Answer only using the context provided. Be specific." },
      { role: "user", content: `Context:\n${context}\n\nQuestion: ${question}` },
    ],
    max_tokens: 250,
  });
  const answer = ansResp.choices[0].message.content || "";

  const evalResp = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `Evaluate this RAG result on 4 metrics, each 0-1.
Return JSON: { "faithfulness": 0-1, "answerRelevancy": 0-1, "contextPrecision": 0-1, "contextRecall": 0-1 }`,
      },
      {
        role: "user",
        content: `Question: ${question}\nGround Truth: ${groundTruth}\nAnswer: ${answer}\nContext: ${context}`,
      },
    ],
    response_format: { type: "json_object" },
    max_tokens: 200,
  });
  const scores = JSON.parse(evalResp.choices[0].message.content || "{}");
  return { question, answer, scores };
}

export async function POST(req: NextRequest) {
  const { questions } = await req.json();
  await initStore(NOVACORP_POLICY);
  const results = await Promise.all(
    questions.map((q: { question: string; groundTruth: string }) =>
      evaluateOne(q.question, q.groundTruth)
    )
  );
  const avg = (key: string) =>
    results.reduce((s, r) => s + (r.scores[key] || 0), 0) / results.length;
  return NextResponse.json({
    results,
    aggregate: {
      faithfulness: avg("faithfulness"),
      answerRelevancy: avg("answerRelevancy"),
      contextPrecision: avg("contextPrecision"),
      contextRecall: avg("contextRecall"),
      overall: (avg("faithfulness") + avg("answerRelevancy") + avg("contextPrecision") + avg("contextRecall")) / 4,
    },
  });
}
