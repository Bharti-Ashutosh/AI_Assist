import { createContext, useEffect, useRef, useState } from "react";
import runChat from "../config/Gemini";
import {
  clearAllDocuments,
  deleteDocument,
  getAllDocuments,
  indexFile,
  retrieveRelevantChunks,
} from "../utils/rag";

export const Context = createContext();

const ContextProvider = (props) => {
  const [input, setInput] = useState("");
  const [recentPrompt, setRecentPrompt] = useState("");
  const [prevPrompts, setPrevPrompts] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resultData, setResultData] = useState("");

  const [documents, setDocuments] = useState([]);
  const [ragEnabled, setRagEnabled] = useState(true);
  const [isIndexing, setIsIndexing] = useState(false);
  const [ragStatus, setRagStatus] = useState("");
  const [retrievedSources, setRetrievedSources] = useState([]);

  const timersRef = useRef([]);

  const clearTypingTimers = () => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    getAllDocuments()
      .then((docs) => setDocuments(docs))
      .catch((err) => console.error("Failed to load RAG documents:", err));
    return () => clearTypingTimers();
  }, []);

  const delayPara = (index, nextWord) => {
    const id = setTimeout(() => {
      setResultData((prev) => prev + nextWord);
    }, 10 * index);
    timersRef.current.push(id);
  };

  const newChat = () => {
    clearTypingTimers();
    setLoading(false);
    setShowResults(false);
    setResultData("");
    setRetrievedSources([]);
  };

  const uploadDocuments = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    setIsIndexing(true);
    setRagStatus(`Indexing ${files.length} file(s)...`);

    try {
      const added = [];
      for (const file of files) {
        const doc = await indexFile(file);
        added.push(doc);
      }
      const updated = await getAllDocuments();
      setDocuments(updated);
      setRagEnabled(true);
      setRagStatus(
        `Indexed ${added.map((d) => `${d.name} (${d.chunkCount} chunks)`).join(", ")}`
      );
    } catch (error) {
      console.error("Indexing error:", error);
      setRagStatus(error?.message || "Failed to index document.");
    } finally {
      setIsIndexing(false);
    }
  };

  const removeDocument = async (docId) => {
    try {
      await deleteDocument(docId);
      const updated = await getAllDocuments();
      setDocuments(updated);
      setRagStatus("");
    } catch (error) {
      console.error("Delete document error:", error);
    }
  };

  const clearKnowledgeBase = async () => {
    try {
      await clearAllDocuments();
      setDocuments([]);
      setRetrievedSources([]);
      setRagStatus("Knowledge base cleared.");
    } catch (error) {
      console.error("Clear knowledge base error:", error);
    }
  };

  const onSent = async (prompt) => {
    const activePrompt = prompt !== undefined ? prompt : input;
    if (!activePrompt.trim()) return;

    clearTypingTimers();
    setResultData("");
    setRetrievedSources([]);
    setLoading(true);
    setShowResults(true);

    if (prompt !== undefined) {
      setRecentPrompt(prompt);
    } else {
      setPrevPrompts((prev) => [...prev, activePrompt]);
      setRecentPrompt(activePrompt);
    }

    try {
      let contextChunks = [];
      if (ragEnabled && documents.length > 0) {
        contextChunks = await retrieveRelevantChunks(activePrompt);
        setRetrievedSources(contextChunks);
      }

      const response = await runChat(activePrompt, contextChunks);

      const responseArray = response.split("**");
      let newResponse = "";
      for (let i = 0; i < responseArray.length; i++) {
        if (i === 0 || i % 2 !== 1) {
          newResponse += responseArray[i];
        } else {
          newResponse += "<b>" + responseArray[i] + "</b>";
        }
      }
      const newResponse2 = newResponse.split("*").join("<br/>");
      const newResponseArray = newResponse2.split("");
      for (let i = 0; i < newResponseArray.length; i++) {
        delayPara(i, newResponseArray[i]);
      }
    } catch (error) {
      console.error("Error while running chat:", error);
      setResultData("Something went wrong.");
    } finally {
      setLoading(false);
      setInput("");
    }
  };

  const contextValue = {
    prevPrompts,
    setPrevPrompts,
    onSent,
    setRecentPrompt,
    recentPrompt,
    input,
    setInput,
    showResults,
    loading,
    resultData,
    newChat,
    documents,
    ragEnabled,
    setRagEnabled,
    isIndexing,
    ragStatus,
    retrievedSources,
    uploadDocuments,
    removeDocument,
    clearKnowledgeBase,
  };

  return (
    <Context.Provider value={contextValue}>{props.children}</Context.Provider>
  );
};

export default ContextProvider;
