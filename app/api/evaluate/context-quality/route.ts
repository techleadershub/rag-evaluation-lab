import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const { question, retrievedChunks, groundTruthAnswer } = await req.json();

    const chunksText = (retrievedChunks as string[])
      .map((c: string, i: number) => `[Chunk ${i + 1}]: ${c}`)
      .join("\n\n");

    // Run precision and recall in parallel
    const [precisionResp, recallResp] = await Promise.all([
      // Context Precision: for each chunk, is it useful for the question?
      openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are a RAG evaluation judge evaluating context precision.
For each retrieved chunk, determine if it is useful and relevant for answering the given question.
A chunk is useful if it contains information that helps answer the question.
Return JSON: {
  "chunks": [
    { "useful": true/false, "reason": "brief explanation" }
  ]
}
The array must have exactly one entry per chunk, in the same order.`,
          },
          {
            role: "user",
            content: `Question: ${question}\n\nRetrieved Chunks:\n${chunksText}`,
          },
        ],
        response_format: { type: "json_object" },
        max_tokens: 600,
      }),

      // Context Recall: for each sentence in ground truth, can it be attributed to chunks?
      openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are a RAG evaluation judge evaluating context recall.
Split the ground truth answer into individual factual sentences.
For each sentence, determine if it can be attributed to (supported by) the retrieved chunks.
Return JSON: {
  "sentences": [
    { "text": "the sentence", "covered": true/false, "reason": "brief explanation" }
  ]
}`,
          },
          {
            role: "user",
            content: `Ground Truth Answer: ${groundTruthAnswer}\n\nRetrieved Chunks:\n${chunksText}`,
          },
        ],
        response_format: { type: "json_object" },
        max_tokens: 600,
      }),
    ]);

    const precisionData = JSON.parse(
      precisionResp.choices[0].message.content || '{"chunks":[]}'
    );
    const recallData = JSON.parse(
      recallResp.choices[0].message.content || '{"sentences":[]}'
    );

    // Compute precision score
    const chunkResults: Array<{ text: string; useful: boolean; reason: string }> =
      (precisionData.chunks || []).map(
        (r: { useful: boolean; reason: string }, i: number) => ({
          text: (retrievedChunks as string[])[i] || "",
          useful: r.useful === true,
          reason: r.reason || "",
        })
      );

    const usefulCount = chunkResults.filter((c) => c.useful).length;
    const precisionScore =
      chunkResults.length > 0 ? usefulCount / chunkResults.length : 0;

    // Compute recall score
    const sentenceResults: Array<{
      text: string;
      covered: boolean;
      reason: string;
    }> = (recallData.sentences || []).map(
      (s: { text: string; covered: boolean; reason: string }) => ({
        text: s.text || "",
        covered: s.covered === true,
        reason: s.reason || "",
      })
    );

    const coveredCount = sentenceResults.filter((s) => s.covered).length;
    const recallScore =
      sentenceResults.length > 0 ? coveredCount / sentenceResults.length : 0;

    return NextResponse.json({
      precision: {
        chunks: chunkResults,
        score: Math.round(precisionScore * 100) / 100,
      },
      recall: {
        sentences: sentenceResults,
        score: Math.round(recallScore * 100) / 100,
      },
    });
  } catch (error) {
    console.error("Context quality API error:", error);
    return NextResponse.json(
      { error: "Failed to evaluate context quality. Check your API key." },
      { status: 500 }
    );
  }
}
