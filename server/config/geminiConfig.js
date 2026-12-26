import { GoogleGenAI } from "@google/genai";

const genai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function generateEmbedding(chunk) {
  if (typeof chunk !== "string" || chunk.trim() === "") {
    throw new Error("Embedding input must be a non-empty string.");
  }

  const response = await genai.models.embedContent({
    model: "gemini-embedding-001",
    contents: chunk,
    config: { outputDimensionality: 768 },
  });

  const values = response.embeddings?.[0]?.values;
  if (
    !Array.isArray(values) ||
    values.length === 0 ||
    !values.every(Number.isFinite)
  ) {
    throw new Error("The embedding service returned an invalid vector.");
  }
  return values;
}
