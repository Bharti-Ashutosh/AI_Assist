import { useContext, useRef } from "react";
import { assets } from "../../assets/assets";
import "./main.css";
import { Context } from "../../context/Context";

const Main = () => {
  const fileInputRef = useRef(null);
  const {
    onSent,
    recentPrompt,
    showResults,
    loading,
    resultData,
    setInput,
    input,
    documents,
    ragEnabled,
    setRagEnabled,
    isIndexing,
    ragStatus,
    retrievedSources,
    uploadDocuments,
  } = useContext(Context);

  const handleCardClick = (promptText) => {
    setInput(promptText);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSent();
  };

  const handleFileChange = async (e) => {
    if (e.target.files?.length) {
      await uploadDocuments(e.target.files);
      e.target.value = "";
    }
  };

  return (
    <div className="main">
      <div className="nav">
        <p>AI Assist</p>
        <div className="nav-right">
          {documents.length > 0 && (
            <button
              type="button"
              className={`rag-pill ${ragEnabled ? "active" : ""}`}
              onClick={() => setRagEnabled((prev) => !prev)}
              title="Toggle RAG document retrieval"
            >
              {ragEnabled
                ? `RAG On (${documents.length} doc${documents.length > 1 ? "s" : ""})`
                : `RAG Off (${documents.length} doc${documents.length > 1 ? "s" : ""})`}
            </button>
          )}
          <img src={assets.user} alt="" />
        </div>
      </div>

      <div className="main-container">
        {!showResults ? (
          <>
            <div className="greet">
              <p>
                <span>Hi Sir, </span>
              </p>
              <p>How Can i Help You Today?</p>
            </div>
            <div className="cards">
              <div
                className="card"
                onClick={() =>
                  handleCardClick("Suggest Some Place To visit in Noida")
                }
              >
                <p>Suggest Some Place To visit in Noida</p>
                <img src={assets.compass_icon} alt="" />
              </div>
              <div
                className="card"
                onClick={() =>
                  handleCardClick("What to do in my free time?")
                }
              >
                <p>What to do in my free time? </p>
                <img src={assets.message_icon} alt="" />
              </div>
              <div
                className="card"
                onClick={() =>
                  handleCardClick("How to make paneer tikka masala")
                }
              >
                <p>How to make paneer tikka masala?</p>
                <img src={assets.bulb_icon} alt="" />
              </div>
              <div
                className="card"
                onClick={() => {
                  handleCardClick(
                    "Create a Simple landing page for a youtuber "
                  );
                }}
              >
                <p>Create a Simple landing landing page for a youtuber</p>
                <img src={assets.code_icon} alt="" />
              </div>
            </div>

            <div className="cards">
              <div
                className="card"
                onClick={() => handleCardClick("I am feeling bored")}
              >
                <p>I am feeling bored</p>
                <img src={assets.compass_icon} alt="" />
              </div>
              <div
                className="card"
                onClick={() => handleCardClick("Who is Virat Kohli?")}
              >
                <p>Who is Virat Kohli?</p>
                <img src={assets.message_icon} alt="" />
              </div>
              <div
                className="card"
                onClick={() => handleCardClick("What is a LLM Model in AI?")}
              >
                <p>What is a LLM Model in AI</p>
                <img src={assets.bulb_icon} alt="" />
              </div>
              <div
                className="card"
                onClick={() => {
                  handleCardClick("What is 200+200*55?");
                }}
              >
                <p>What is 200+200*55?</p>
                <img src={assets.code_icon} alt="" />
              </div>
            </div>
          </>
        ) : (
          <div className="result">
            <div className="result-title">
              <img src={assets.user} alt="" />
              <p>{recentPrompt}</p>
            </div>
            <div className="result-data">
              <img src={assets.gemini_icon} alt="" />
              {loading ? (
                <div className="loader">
                  <hr />
                  <hr />
                  <hr />
                </div>
              ) : (
                <div className="result-body">
                  <p dangerouslySetInnerHTML={{ __html: resultData }}></p>
                  {retrievedSources.length > 0 && (
                    <div className="rag-sources">
                      <span className="rag-sources-label">Sources used:</span>
                      {retrievedSources.map((src) => (
                        <span key={src.id} className="rag-source-chip">
                          {src.docName} ({Math.round(src.score * 100)}%)
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="main-bottom">
          {ragStatus && <div className="rag-status-bar">{ragStatus}</div>}
          <form onSubmit={handleSubmit}>
            <div className="search-box">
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
                className="upload-btn"
                disabled={isIndexing}
                onClick={() => fileInputRef.current?.click()}
                title="Upload documents for RAG (.txt, .md, .pdf, .json, .csv)"
              >
                <img src={assets.plus_icon} alt="Upload" />
              </button>
              <input
                className="prompt-input"
                onChange={(e) => {
                  setInput(e.target.value);
                }}
                value={input}
                type="text"
                placeholder={
                  documents.length > 0 && ragEnabled
                    ? "Ask about your uploaded documents or anything else..."
                    : "Enter the Prompt Here"
                }
              />
              <div>
                <button type="submit" disabled={loading || isIndexing}>
                  <img src={assets.send_icon} alt="Send" />
                </button>
              </div>
            </div>
          </form>
          <div className="bottom-info">
            <p>Info may be false, use with caution</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Main;
