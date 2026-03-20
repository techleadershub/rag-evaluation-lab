import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0,
    normA = 0,
    normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export async function POST(req: NextRequest) {
  try {
    const { question, answer } = await req.json();

    // Step 1: Generate 3 reverse questions from the answer
    const genResp = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are a RAG evaluation assistant. Given an answer, generate 3 questions that this answer would be a good response to.
These should be natural questions that someone might ask, that the given answer addresses.
Return JSON: { "questions": ["question1", "question2", "question3"] }`,
        },
        {
          role: "user",
          content: `Answer: ${answer}`,
        },
      ],
      response_format: { type: "json_object" },
      max_tokens: 300,
    });

    const genData = JSON.parse(
      genResp.choices[0].message.content || '{"questions":[]}'
    );
    const generatedQuestions: string[] = genData.questions || [];

    if (generatedQuestions.length === 0) {
      return NextResponse.json({
        generatedQuestions: [],
        score: 0,
        error: "Could not generate questions from the answer.",
      });
    }

    // Step 2: Embed original question + generated questions
    const allTexts = [question, ...generatedQuestions];
    const embeddingResp = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: allTexts,
    });

    const [questionEmbedding, ...generatedEmbeddings] = embeddingResp.data.map(
      (e) => e.embedding
    );

    // Step 3: Compute cosine similarity
    const similarities = generatedEmbeddings.map((emb) =>
      cosineSimilarity(questionEmbedding, emb)
    );

    const averageScore =
      similarities.reduce((a, b) => a + b, 0) / similarities.length;

    const generatedQuestionsWithScores = generatedQuestions.map((q, i) => ({
      text: q,
      similarity: Math.round(similarities[i] * 100) / 100,
    }));

    return NextResponse.json({
      generatedQuestions: generatedQuestionsWithScores,
      score: Math.round(averageScore * 100) / 100,
    });
  } catch (error) {
    console.error("Answer relevancy API error:", error);
    return NextResponse.json(
      { error: "Failed to evaluate answer relevancy. Check your API key." },
      { status: 500 }
    );
  }
}
