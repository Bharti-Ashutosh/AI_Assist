import "./sidebar.css";
import { assets } from "../../assets/assets";
import { useContext, useRef, useState } from "react";
import { Context } from "../../context/Context";

const Sidebar = () => {
  const [extended, setExtended] = useState(false);
  const fileInputRef = useRef(null);
  const {
    onSent,
    prevPrompts,
    setRecentPrompt,
    newChat,
    documents,
    ragEnabled,
    setRagEnabled,
    isIndexing,
    uploadDocuments,
    removeDocument,
    clearKnowledgeBase,
  } = useContext(Context);

  const loadPreviousPrompt = async (prompt) => {
    setRecentPrompt(prompt);
    await onSent(prompt);
  };

  const handleFileChange = async (e) => {
    if (e.target.files?.length) {
      await uploadDocuments(e.target.files);
      e.target.value = "";
    }
  };

  return (
    <div className="sidebar">
      <div className="top">
        <img
          src={assets.menu_icon}
          className="menu"
          alt="menu-icon"
          onClick={() => {
            setExtended((prev) => !prev);
          }}
        />
        <div className="new-chat" onClick={() => newChat()}>
          <img src={assets.plus_icon} alt="" />
          {extended ? <p>New Chat</p> : null}
        </div>

        {extended ? (
          <div className="kb-section">
            <div className="kb-header">
              <p className="kb-title">Knowledge Base</p>
              <label className="rag-toggle" title="Toggle RAG retrieval">
                <input
                  type="checkbox"
                  checked={ragEnabled}
                  onChange={(e) => setRagEnabled(e.target.checked)}
                />
                <span>{ragEnabled ? "RAG On" : "RAG Off"}</span>
              </label>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".txt,.md,.pdf,.json,.csv"
              onChange={handleFileChange}
              style={{ display: "none" }}
            />

            <button
              type="button"
              className="kb-upload-btn"
              disabled={isIndexing}
              onClick={() => fileInputRef.current?.click()}
            >
              {isIndexing ? "Indexing..." : "+ Upload Docs"}
            </button>

            {documents.length > 0 ? (
              <div className="kb-list">
                {documents.map((doc) => (
                  <div key={doc.id} className="kb-item">
                    <div className="kb-item-info" title={doc.name}>
                      <span className="kb-item-name">{doc.name}</span>
                      <span className="kb-item-meta">
                        {doc.chunkCount} chunks
                      </span>
                    </div>
                    <button
                      type="button"
                      className="kb-delete-btn"
                      title="Remove document"
                      onClick={() => removeDocument(doc.id)}
                    >
                      ×
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="kb-clear-btn"
                  onClick={clearKnowledgeBase}
                >
                  Clear All
                </button>
              </div>
            ) : (
              <p className="kb-empty">No documents uploaded</p>
            )}
          </div>
        ) : null}

        {extended ? (
          <div className="recent">
            <p className="recent-title">Recent</p>
            {prevPrompts.map((item, index) => {
              return (
                <div
                  key={index}
                  onClick={() => {
                    loadPreviousPrompt(item);
                  }}
                  className="recent-entry"
                >
                  <img src={assets.message_icon} alt="" />
                  <p>{item.slice(0, 18)}...</p>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default Sidebar;
