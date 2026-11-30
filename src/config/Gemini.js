import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: import.meta.env.VITE_GEMINI_API_KEY,
});

const CHAT_MODELS = [
  "gemini-flash-lite-latest",
  "gemini-3-flash-preview",
  "gemini-3.1-flash-lite-preview",
  "gemini-3.8-flash",
];
const EMBEDDING_MODELS = ["gemini-embedding-001", "gemini-embedding-2"];
const EMBED_BATCH_SIZE = 10;
const REQUEST_TIMEOUT_MS = 12000;

function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timed out after ${ms / 1000}s`)), ms)
    ),
  ]);
}

async function embedBatch(contents, taskType) {
  let lastError;
  for (const model of EMBEDDING_MODELS) {
    try {
      const response = await withTimeout(
        ai.models.embedContent({
          model,
          contents,
          config: {
            taskType,
            outputDimensionality: 768,
          },
        }),
        REQUEST_TIMEOUT_MS,
        `Embedding (${model})`
      );
      if (response?.embeddings?.length) {
        return response.embeddings.map((e) => e.values);
      }
    } catch (error) {
      lastError = error;
      const msg = error?.message || "";
      const isNotFound = msg.includes("404") || msg.includes("NOT_FOUND");
      if (!isNotFound) {
        throw error;
      }
    }
  }
  throw lastError || new Error("Failed to generate embeddings.");
}

export async function embedTexts(texts, taskType = "RETRIEVAL_DOCUMENT") {
  if (!texts || texts.length === 0) return [];
  const allEmbeddings = [];
  for (let i = 0; i < texts.length; i += EMBED_BATCH_SIZE) {
    const batch = texts.slice(i, i + EMBED_BATCH_SIZE);
    const batchVectors = await embedBatch(batch, taskType);
    allEmbeddings.push(...batchVectors);
  }
  return allEmbeddings;
}

async function runChat(prompt, contextChunks = []) {
  let contents = prompt;
  if (contextChunks.length > 0) {
    const formattedContext = contextChunks
      .map(
        (chunk, idx) =>
          `[${idx + 1}] (Source: ${chunk.docName}, Relevance: ${(
            chunk.score * 100
          ).toFixed(1)}%)\n${chunk.text}`
      )
      .join("\n\n---\n\n");

    contents = `You are a helpful AI assistant. Use the following retrieved document excerpts to answer the user's question accurately. Cite the source file name(s) when referencing information from the documents. If the provided context does not contain the answer, clearly state that it was not found in the uploaded documents before answering from general knowledge.

Retrieved Context:
${formattedContext}

User Question: ${prompt}`;
  }

  let lastError;
  for (const model of CHAT_MODELS) {
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents,
        }),
        REQUEST_TIMEOUT_MS,
        `Chat (${model})`
      );
      if (response?.text) {
        return response.text;
      }
    } catch (error) {
      lastError = error;
      console.warn(`Model ${model} failed:`, error?.message || error);
    }
  }

  console.error("Gemini Error:", lastError);
  return `Unable to get a response right now (${lastError?.message || "API unavailable"}). Please try again in a moment.`;
}

export default runChat;
