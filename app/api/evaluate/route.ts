import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { initStore, search } from "@/lib/vector-store";
import { NOVACORP_POLICY } from "@/lib/novacorp-document";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function getRagAnswer(question: string, chunks: Array<{ text: string; score: number }>) {
  const context = chunks.map((c, i) => `[Chunk ${i + 1}]: ${c.text}`).join("\n\n");
  const resp = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: "You are NovaCorp's HR assistant. Answer only using the context provided. Be specific and concise." },
      { role: "user", content: `Context:\n${context}\n\nQuestion: ${question}` },
    ],
    max_tokens: 300,
  });
  return resp.choices[0].message.content || "";
}

async function scoreFaithfulness(answer: string, contexts: string[]): Promise<{ score: number; reasoning: string; sentences: Array<{ text: string; grounded: boolean; source?: string }> }> {
  const contextText = contexts.map((c, i) => `[${i + 1}] ${c}`).join("\n");
  const resp = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `You are a RAG evaluation judge. Evaluate each sentence in the answer for faithfulness to the context.
Return JSON: { "score": 0-1, "reasoning": "brief explanation", "sentences": [{ "text": "sentence", "grounded": true/false, "source": "which chunk supports this or null" }] }`,
      },
      { role: "user", content: `Context:\n${contextText}\n\nAnswer: ${answer}` },
    ],
    response_format: { type: "json_object" },
    max_tokens: 500,
  });
  return JSON.parse(resp.choices[0].message.content || "{}");
}

async function scoreAnswerRelevancy(question: string, answer: string): Promise<{ score: number; reasoning: string; sentences: Array<{ text: string; relevance: "high" | "medium" | "low" }> }> {
  const resp = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `You are a RAG evaluation judge. Evaluate how well the answer addresses the question.
Return JSON: { "score": 0-1, "reasoning": "brief explanation", "sentences": [{ "text": "sentence", "relevance": "high|medium|low" }] }`,
      },
      { role: "user", content: `Question: ${question}\n\nAnswer: ${answer}` },
    ],
    response_format: { type: "json_object" },
    max_tokens: 500,
  });
  return JSON.parse(resp.choices[0].message.content || "{}");
}

async function scoreContextPrecision(question: string, chunks: Array<{ text: string; score: number }>): Promise<{ score: number; reasoning: string; chunkRelevance: Array<{ relevant: boolean; reason: string }> }> {
  const chunksText = chunks.map((c, i) => `[Chunk ${i + 1}]: ${c.text}`).join("\n\n");
  const resp = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `You are a RAG evaluation judge. For each retrieved chunk, decide if it is relevant to answering the question.
Return JSON: { "score": 0-1, "reasoning": "brief explanation", "chunkRelevance": [{ "relevant": true/false, "reason": "why" }] }`,
      },
      { role: "user", content: `Question: ${question}\n\n${chunksText}` },
    ],
    response_format: { type: "json_object" },
    max_tokens: 500,
  });
  return JSON.parse(resp.choices[0].message.content || "{}");
}

async function scoreContextRecall(question: string, groundTruth: string, chunks: Array<{ text: string }>): Promise<{ score: number; reasoning: string; needed: string[]; found: string[]; missing: string[] }> {
  const chunksText = chunks.map((c, i) => `[Chunk ${i + 1}]: ${c.text}`).join("\n\n");
  const resp = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `You are a RAG evaluation judge. Extract key facts needed from the ground truth, then check which were found in the retrieved chunks.
Return JSON: { "score": 0-1, "reasoning": "brief explanation", "needed": ["fact1", "fact2"], "found": ["fact1"], "missing": ["fact2"] }`,
      },
      { role: "user", content: `Question: ${question}\nGround Truth: ${groundTruth}\n\nRetrieved Chunks:\n${chunksText}` },
    ],
    response_format: { type: "json_object" },
    max_tokens: 600,
  });
  return JSON.parse(resp.choices[0].message.content || "{}");
}

export async function POST(req: NextRequest) {
  const { question, groundTruth, topK = 5 } = await req.json();
  await initStore(NOVACORP_POLICY);
  const chunks = await search(question, topK);
  const answer = await getRagAnswer(question, chunks);
  const [faithfulness, answerRelevancy, contextPrecision, contextRecall] = await Promise.all([
    scoreFaithfulness(answer, chunks.map((c) => c.text)),
    scoreAnswerRelevancy(question, answer),
    scoreContextPrecision(question, chunks),
    scoreContextRecall(question, groundTruth || "", chunks),
  ]);
  const overall = (faithfulness.score + answerRelevancy.score + contextPrecision.score + contextRecall.score) / 4;
  return NextResponse.json({
    question,
    answer,
    chunks: chunks.map((c) => ({ text: c.text, score: c.score })),
    scores: {
      faithfulness: faithfulness.score,
      answerRelevancy: answerRelevancy.score,
      contextPrecision: contextPrecision.score,
      contextRecall: contextRecall.score,
      overall,
    },
    details: { faithfulness, answerRelevancy, contextPrecision, contextRecall },
  });
}
