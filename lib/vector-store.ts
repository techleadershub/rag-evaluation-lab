import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export interface Chunk {
  id: number;
  text: string;
  embedding?: number[];
}

let store: Chunk[] = [];
let initialized = false;

export function chunkText(text: string, size = 300, overlap = 40): string[] {
  const chunks: string[] = [];
  let i = 0;
  while (i < text.length) {
    chunks.push(text.slice(i, i + size));
    i += size - overlap;
  }
  return chunks;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export async function initStore(docText: string) {
  if (initialized) return;
  const chunks = chunkText(docText, 300, 40);
  const res = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: chunks,
  });
  store = chunks.map((text, i) => ({
    id: i,
    text,
    embedding: res.data[i].embedding,
  }));
  initialized = true;
}

export async function search(query: string, topK = 5): Promise<Array<Chunk & { score: number }>> {
  const res = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: query,
  });
  const qEmb = res.data[0].embedding;
  return store
    .map((c) => ({ ...c, score: cosineSimilarity(qEmb, c.embedding!) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

export function getStore() { return store; }
export function resetStore() { initialized = false; store = []; }
