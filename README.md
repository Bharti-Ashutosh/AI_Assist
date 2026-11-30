# AI Assist — Gemini RAG Chatbot

A client-side **Retrieval-Augmented Generation (RAG)** AI chatbot built with **React**, **Vite**, and the **Google Gemini API (`@google/genai`)**. Upload documents directly in the browser, index them into **IndexedDB** using Gemini embeddings, and chat with grounded answers and source citations.

---

## Features

- **Client-Side Document Ingestion**: Upload `.pdf`, `.txt`, `.md`, `.json`, and `.csv` files directly from the chat bar or sidebar.
- **PDF Text Extraction**: Uses `pdfjs-dist` with a bundled web worker to extract text from PDFs in the browser.
- **Semantic Search (RAG)**:
  - Splits documents into overlapping chunks (`800` characters, `150`-character overlap) respecting paragraph/sentence boundaries.
  - Generates `768`-dimensional embeddings via `gemini-embedding-001` (`RETRIEVAL_DOCUMENT` / `RETRIEVAL_QUERY`).
  - Stores documents and vectors persistently in browser **IndexedDB** (`ai_assist_rag_db`).
  - Retrieves top-K (`4`) relevant chunks via cosine similarity (`minScore = 0.25`) and displays **Sources used** with relevance percentages.
- **Knowledge Base Management**: Toggle RAG On/Off, view indexed document chunk counts, delete individual files, or clear the knowledge base from the sidebar.
- **Resilient Model Fallback**: Automatically falls back across Gemini Flash models (`gemini-flash-lite-latest`, `gemini-3-flash-preview`, `gemini-3.1-flash-lite-preview`, `gemini-3.8-flash`) with a `12s` request timeout.

---

## Tech Stack

- **Frontend**: React 18, Vite 5, CSS
- **AI SDK**: `@google/genai` (`^2.11.0`)
- **PDF Parsing**: `pdfjs-dist`
- **Vector Storage**: Browser IndexedDB

---

## Project Structure

```text
src/
├── assets/                 # Icons and images
├── components/
│   ├── main/               # Chat UI, prompt bar, file upload, source citations
│   └── sidebar/            # Recent prompts & Knowledge Base manager
├── config/
│   └── Gemini.js           # Gemini chat & embedding client with fallback + timeout
├── context/
│   └── Context.jsx         # Global chat & RAG state management
├── utils/
│   └── rag.js              # File parsing, chunking, IndexedDB store & cosine similarity
├── App.jsx
└── main.jsx
```

---

## Getting Started

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd AI_Assist
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root and add your Gemini API key:

```env
VITE_GEMINI_API_KEY=your_gemini_api_key_here
```

> **Note:** Since this is a client-side Vite app, `VITE_GEMINI_API_KEY` is exposed in the browser bundle. For production deployments, proxy API requests through a backend server.

### 4. Run the development server

```bash
npm run dev
```

### 5. Build for production

```bash
npm run build
```

---

## How RAG Works in This App

1. **Upload**: Click the `+` button in the prompt bar or **+ Upload Docs** in the sidebar to select `.pdf`, `.txt`, `.md`, `.json`, or `.csv` files.
2. **Index**: The app extracts text, chunks it, generates embeddings with `gemini-embedding-001`, and saves the vectors in IndexedDB.
3. **Retrieve & Answer**: When **RAG On** is active, your question is embedded with `RETRIEVAL_QUERY`, matched against stored chunks using cosine similarity, and the top excerpts are passed to Gemini as context.
4. **Cite**: Gemini answers using the retrieved context and displays the matched source filenames and relevance scores below the response.
