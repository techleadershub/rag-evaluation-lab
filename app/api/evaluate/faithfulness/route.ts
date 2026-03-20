import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const { question, context, answer } = await req.json();

    // Step 1: Extract claims from the answer
    const claimsResp = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are a RAG evaluation assistant. Extract every distinct factual claim from the given answer.
Return a JSON array of claim strings. Each claim should be a single atomic fact or statement.
Return JSON: { "claims": ["claim1", "claim2", ...] }`,
        },
        {
          role: "user",
          content: `Question: ${question}\n\nAnswer: ${answer}`,
        },
      ],
      response_format: { type: "json_object" },
      max_tokens: 500,
    });

    const claimsData = JSON.parse(
      claimsResp.choices[0].message.content || '{"claims":[]}'
    );
    const claims: string[] = claimsData.claims || [];

    if (claims.length === 0) {
      return NextResponse.json({
        claims: [],
        score: 0,
        error: "No claims could be extracted from the answer.",
      });
    }

    // Step 2: For each claim, verify faithfulness against context
    const verifiedClaims = await Promise.all(
      claims.map(async (claimText) => {
        const verifyResp = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: `You are a RAG faithfulness judge. Determine if the given claim can be directly inferred from the provided context.
Answer YES if the claim is supported by or directly inferable from the context.
Answer NO if the claim is not supported, contradicts the context, or goes beyond what the context says.
Return JSON: { "faithful": true/false, "explanation": "brief one-sentence reason" }`,
            },
            {
              role: "user",
              content: `Context:\n${context}\n\nClaim: ${claimText}`,
            },
          ],
          response_format: { type: "json_object" },
          max_tokens: 150,
        });

        const verifyData = JSON.parse(
          verifyResp.choices[0].message.content || '{"faithful":false,"explanation":""}'
        );

        return {
          text: claimText,
          faithful: verifyData.faithful === true,
          explanation: verifyData.explanation || "",
        };
      })
    );

    const faithfulCount = verifiedClaims.filter((c) => c.faithful).length;
    const score = claims.length > 0 ? faithfulCount / claims.length : 0;

    return NextResponse.json({
      claims: verifiedClaims,
      score: Math.round(score * 100) / 100,
    });
  } catch (error) {
    console.error("Faithfulness API error:", error);
    return NextResponse.json(
      { error: "Failed to evaluate faithfulness. Check your API key." },
      { status: 500 }
    );
  }
}
