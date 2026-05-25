import { useState } from "react";

function App() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("apologetic");
  const [copied, setCopied] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const res = await fetch("/api/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong.");
      } else {
        setResult(data);
      }
    } catch {
      setError("Network error. Is the server running?");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(""), 2000);
  };

  const tabs = [
    { key: "apologetic", label: "Apologetic" },
    { key: "solution", label: "Solution-Focused" },
    { key: "decline", label: "Diplomatic Decline" },
  ];

  return (
    <div className="container">
      <header>
        <h1>Customer Support Email Responder</h1>
        <p>Paste a customer complaint email and get 3 AI-generated response variants.</p>
      </header>

      <form onSubmit={handleSubmit}>
        <textarea
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Paste the customer complaint email here..."
          rows={10}
          disabled={loading}
        />
        <button type="submit" disabled={loading || !email.trim()}>
          {loading ? "Generating..." : "Generate Responses"}
        </button>
      </form>

      {error && <div className="error">{error}</div>}

      {loading && <div className="spinner" />}

      {result && (
        <div className="results">
          <div className="tabs">
            {tabs.map(({ key, label }) => (
              <button
                key={key}
                className={`tab ${activeTab === key ? "active" : ""}`}
                onClick={() => setActiveTab(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="tab-content">
            <div className="response-header">
              <span className="response-label">
                {tabs.find((t) => t.key === activeTab)?.label} Response
              </span>
              <button
                className="copy-btn"
                onClick={() => handleCopy(result[activeTab], activeTab)}
              >
                {copied === activeTab ? "Copied!" : "Copy"}
              </button>
            </div>
            <div className="response-text">{result[activeTab]}</div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
