export function cosineSimilarity(left, right) {
  if (
    !Array.isArray(left) ||
    !Array.isArray(right) ||
    left.length === 0 ||
    left.length !== right.length ||
    !left.every(Number.isFinite) ||
    !right.every(Number.isFinite)
  ) {
    return 0;
  }

  let dotProduct = 0;
  let leftMagnitude = 0;
  let rightMagnitude = 0;
  for (let index = 0; index < left.length; index += 1) {
    dotProduct += left[index] * right[index];
    leftMagnitude += left[index] ** 2;
    rightMagnitude += right[index] ** 2;
  }

  if (leftMagnitude === 0 || rightMagnitude === 0) return 0;
  return dotProduct / (Math.sqrt(leftMagnitude) * Math.sqrt(rightMagnitude));
}

export function rankRelevantChunks({
  queryEmbedding,
  chunks,
  limit = 5,
  minimumSimilarity = 0.25,
}) {
  if (!Array.isArray(chunks)) return [];

  return chunks
    .map((chunk) => ({
      chunk,
      similarity: cosineSimilarity(queryEmbedding, chunk.embeddings),
    }))
    .filter((match) => match.similarity >= minimumSimilarity)
    .sort((left, right) => right.similarity - left.similarity)
    .slice(0, limit);
}

export function parseIncidentSolution(responseText) {
  if (typeof responseText !== "string" || responseText.trim() === "") {
    throw new Error("Gemini returned an empty incident solution.");
  }

  let result;
  try {
    result = JSON.parse(responseText);
  } catch {
    throw new Error("Gemini returned an invalid incident solution format.");
  }
  if (
    !result ||
    typeof result.explanation !== "string" ||
    result.explanation.trim() === "" ||
    !Array.isArray(result.solution) ||
    result.solution.length === 0 ||
    !result.solution.every(
      (step) => typeof step === "string" && step.trim() !== "",
    ) ||
    !Array.isArray(result.sourceReferences) ||
    !result.sourceReferences.every(
      (source) => typeof source === "string" && /^S\d+$/.test(source),
    )
  ) {
    throw new Error("Gemini returned an incomplete incident solution.");
  }

  return {
    explanation: result.explanation.trim(),
    solution: result.solution.map((step) => step.trim()),
    sourceReferences: [...new Set(result.sourceReferences)],
  };
}
