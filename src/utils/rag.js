import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { embedTexts } from "../config/Gemini";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const DB_NAME = "ai_assist_rag_db";
const DB_VERSION = 1;
const DOC_STORE = "documents";
const CHUNK_STORE = "chunks";

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(DOC_STORE)) {
        db.createObjectStore(DOC_STORE, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(CHUNK_STORE)) {
        const chunkStore = db.createObjectStore(CHUNK_STORE, { keyPath: "id" });
        chunkStore.createIndex("docId", "docId", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function getAllDocuments() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DOC_STORE, "readonly");
    const req = tx.objectStore(DOC_STORE).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

export async function getAllChunks() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(CHUNK_STORE, "readonly");
    const req = tx.objectStore(CHUNK_STORE).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

async function saveDocumentWithChunks(doc, chunks) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([DOC_STORE, CHUNK_STORE], "readwrite");
    tx.objectStore(DOC_STORE).put(doc);
    const chunkStore = tx.objectStore(CHUNK_STORE);
    for (const chunk of chunks) {
      chunkStore.put(chunk);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteDocument(docId) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([DOC_STORE, CHUNK_STORE], "readwrite");
    tx.objectStore(DOC_STORE).delete(docId);
    const chunkStore = tx.objectStore(CHUNK_STORE);
    const index = chunkStore.index("docId");
    const cursorReq = index.openKeyCursor(IDBKeyRange.only(docId));
    cursorReq.onsuccess = () => {
      const cursor = cursorReq.result;
      if (cursor) {
        chunkStore.delete(cursor.primaryKey);
        cursor.continue();
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearAllDocuments() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([DOC_STORE, CHUNK_STORE], "readwrite");
    tx.objectStore(DOC_STORE).clear();
    tx.objectStore(CHUNK_STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function extractTextFromPdf(file) {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items.map((item) => item.str).join(" ");
    if (pageText.trim()) {
      pages.push(pageText.trim());
    }
  }
  return pages.join("\n\n");
}

export async function extractTextFromFile(file) {
  const ext = file.name.split(".").pop()?.toLowerCase();
  if (ext === "pdf") {
    return extractTextFromPdf(file);
  }
  const raw = await file.text();
  if (ext === "json") {
    try {
      const parsed = JSON.parse(raw);
      return JSON.stringify(parsed, null, 2);
    } catch {
      return raw;
    }
  }
  return raw;
}

export function chunkText(text, chunkSize = 800, overlap = 150) {
  const cleaned = text.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (!cleaned) return [];
  if (cleaned.length <= chunkSize) return [cleaned];

  const chunks = [];
  let start = 0;

  while (start < cleaned.length) {
    let end = Math.min(start + chunkSize, cleaned.length);
    if (end < cleaned.length) {
      const lastBreak = Math.max(
        cleaned.lastIndexOf("\n\n", end),
        cleaned.lastIndexOf(". ", end),
        cleaned.lastIndexOf(" ", end)
      );
      if (lastBreak > start + chunkSize * 0.5) {
        end = lastBreak + 1;
      }
    }

    const slice = cleaned.slice(start, end).trim();
    if (slice) {
      chunks.push(slice);
    }

    if (end >= cleaned.length) break;
    start = Math.max(end - overlap, start + 1);
  }

  return chunks;
}

function cosineSimilarity(vecA, vecB) {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

export async function indexFile(file) {
  const text = await extractTextFromFile(file);
  const textChunks = chunkText(text);
  if (textChunks.length === 0) {
    throw new Error(`No readable text found in "${file.name}".`);
  }

  const embeddings = await embedTexts(textChunks, "RETRIEVAL_DOCUMENT");
  const docId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const doc = {
    id: docId,
    name: file.name,
    size: file.size,
    chunkCount: textChunks.length,
    addedAt: Date.now(),
  };

  const chunkRecords = textChunks.map((chunkStr, idx) => ({
    id: `${docId}-${idx}`,
    docId,
    docName: file.name,
    index: idx,
    text: chunkStr,
    embedding: embeddings[idx],
  }));

  await saveDocumentWithChunks(doc, chunkRecords);
  return doc;
}

export async function retrieveRelevantChunks(query, topK = 4, minScore = 0.25) {
  const chunks = await getAllChunks();
  if (chunks.length === 0) return [];

  const [queryEmbedding] = await embedTexts([query], "RETRIEVAL_QUERY");
  if (!queryEmbedding) return [];

  const scored = chunks
    .map((chunk) => ({
      id: chunk.id,
      docName: chunk.docName,
      text: chunk.text,
      score: cosineSimilarity(queryEmbedding, chunk.embedding),
    }))
    .filter((item) => item.score >= minScore)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, topK);
}
