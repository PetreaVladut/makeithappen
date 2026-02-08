import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { API_BASE } from "./Auth/Utilities/contants.js";

export default function EuvtDev() {
  const navigate = useNavigate();
  const [payload, setPayload] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pasteToken, setPasteToken] = useState("");

  const decodeToken = async (token) => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/euvt-decode/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: token.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setPayload(data);
      } else {
        setError(data.detail || data.error || "Decode failed");
        setPayload(null);
      }
    } catch (err) {
      setError(err.message || "Request failed");
      setPayload(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const stored = sessionStorage.getItem("euvt_dev_token");
    if (stored) {
      sessionStorage.removeItem("euvt_dev_token");
      decodeToken(stored);
    }
  }, []);

  const handleDecodePaste = () => {
    if (!pasteToken.trim()) return;
    decodeToken(pasteToken);
  };

  return (
    <div style={{ padding: 24, fontFamily: "monospace", fontSize: 14 }}>
      <h1>euvtdev</h1>
      <p>Raw arguments from e-uvt (JWT payload). Nothing is stored in the database.</p>

      <div style={{ marginTop: 16 }}>
        <a href="/redirect-uvt?next=euvtdev">Login with e-uvt and show raw payload</a>
      </div>

      <div style={{ marginTop: 24 }}>
        <div>Or paste token and decode:</div>
        <textarea
          value={pasteToken}
          onChange={(e) => setPasteToken(e.target.value)}
          placeholder="Paste e-uvt JWT here"
          rows={4}
          style={{ width: "100%", maxWidth: 600, marginTop: 8, padding: 8 }}
        />
        <br />
        <button type="button" onClick={handleDecodePaste} disabled={loading || !pasteToken.trim()}>
          {loading ? "Decoding..." : "Decode"}
        </button>
      </div>

      {error && <div style={{ marginTop: 16, color: "red" }}>{error}</div>}

      {payload && (
        <pre style={{ marginTop: 24, whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
          {JSON.stringify(payload, null, 2)}
        </pre>
      )}
    </div>
  );
}
