import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { initStore, search } from "@/lib/vector-store";
import { NOVACORP_POLICY } from "@/lib/novacorp-document";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

async function getRagAnswer(question: string, chunks: Array<{ text: string }>) {
  const context = chunks.map((c, i) => `[Chunk ${i + 1}]: ${c.text}`).join("\n\n");
  const resp = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content:
          "You are NovaCorp's HR assistant. Answer the question using only the provided context. Be specific and concise. If the context does not contain the answer, say so.",
      },
      {
        role: "user",
        content: `Context:\n${context}\n\nQuestion: ${question}`,
      },
    ],
    max_tokens: 300,
  });
  return resp.choices[0].message.content || "";
}

async function evalFaithfulness(answer: string, context: string): Promise<number> {
  const resp = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `Extract claims from the answer and check each one against the context.
Return JSON: { "score": 0-1, "faithful_claims": number, "total_claims": number }`,
      },
      { role: "user", content: `Context: ${context}\n\nAnswer: ${answer}` },
    ],
    response_format: { type: "json_object" },
    max_tokens: 200,
  });
  const data = JSON.parse(resp.choices[0].message.content || '{"score":0}');
  return typeof data.score === "number" ? Math.min(1, Math.max(0, data.score)) : 0;
}

async function evalAnswerRelevancy(question: string, answer: string): Promise<number> {
  // Generate 3 questions from answer, embed, compute similarity
  const genResp = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `Generate 3 questions this answer would be a response to. Return JSON: { "questions": ["q1","q2","q3"] }`,
      },
      { role: "user", content: `Answer: ${answer}` },
    ],
    response_format: { type: "json_object" },
    max_tokens: 200,
  });
  const genData = JSON.parse(genResp.choices[0].message.content || '{"questions":[]}');
  const genQs: string[] = genData.questions || [];
  if (genQs.length === 0) return 0;

  const embResp = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: [question, ...genQs],
  });
  const [qEmb, ...gEmbs] = embResp.data.map((e) => e.embedding);
  const sims = gEmbs.map((e) => cosineSimilarity(qEmb, e));
  return sims.reduce((a, b) => a + b, 0) / sims.length;
}

async function evalContextPrecision(
  question: string,
  chunks: Array<{ text: string }>
): Promise<number> {
  const chunksText = chunks.map((c, i) => `[${i + 1}]: ${c.text}`).join("\n\n");
  const resp = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `For each chunk, is it useful for answering the question? Return JSON: { "relevance": [true/false, ...] }`,
      },
      { role: "user", content: `Question: ${question}\n\nChunks:\n${chunksText}` },
    ],
    response_format: { type: "json_object" },
    max_tokens: 200,
  });
  const data = JSON.parse(resp.choices[0].message.content || '{"relevance":[]}');
  const rel: boolean[] = data.relevance || [];
  if (rel.length === 0) return 0;
  return rel.filter(Boolean).length / rel.length;
}

async function evalContextRecall(
  groundTruth: string,
  chunks: Array<{ text: string }>
): Promise<number> {
  if (!groundTruth || !groundTruth.trim()) return 0.5; // unknown
  const chunksText = chunks.map((c, i) => `[${i + 1}]: ${c.text}`).join("\n\n");
  const resp = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `Check if each sentence from the ground truth can be found in the retrieved chunks.
Return JSON: { "score": 0-1 }`,
      },
      {
        role: "user",
        content: `Ground Truth: ${groundTruth}\n\nChunks:\n${chunksText}`,
      },
    ],
    response_format: { type: "json_object" },
    max_tokens: 150,
  });
  const data = JSON.parse(resp.choices[0].message.content || '{"score":0}');
  return typeof data.score === "number" ? Math.min(1, Math.max(0, data.score)) : 0;
}

function scoreToGrade(score: number): string {
  if (score >= 0.9) return "A+";
  if (score >= 0.8) return "A";
  if (score >= 0.7) return "B";
  if (score >= 0.6) return "C";
  if (score >= 0.5) return "D";
  return "F";
}

export async function POST(req: NextRequest) {
  try {
    const { question, groundTruth = "", topK = 5 } = await req.json();

    await initStore(NOVACORP_POLICY);
    const chunks = await search(question, topK);
    const answer = await getRagAnswer(question, chunks);

    const contextText = chunks.map((c) => c.text).join("\n\n");

    const [faithfulness, answerRelevancy, contextPrecision, contextRecall] =
      await Promise.all([
        evalFaithfulness(answer, contextText),
        evalAnswerRelevancy(question, answer),
        evalContextPrecision(question, chunks),
        evalContextRecall(groundTruth, chunks),
      ]);

    const overall =
      (faithfulness + answerRelevancy + contextPrecision + contextRecall) / 4;

    return NextResponse.json({
      question,
      answer,
      chunks: chunks.map((c) => ({ text: c.text, score: c.score })),
      scores: {
        faithfulness: Math.round(faithfulness * 100) / 100,
        answerRelevancy: Math.round(answerRelevancy * 100) / 100,
        contextPrecision: Math.round(contextPrecision * 100) / 100,
        contextRecall: Math.round(contextRecall * 100) / 100,
        overall: Math.round(overall * 100) / 100,
      },
      grade: scoreToGrade(overall),
    });
  } catch (error) {
    console.error("Full RAGAS API error:", error);
    return NextResponse.json(
      { error: "Failed to run RAGAS evaluation. Check your API key." },
      { status: 500 }
    );
  }
}
