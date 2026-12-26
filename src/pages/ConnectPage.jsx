import { useEffect, useState } from "react";
import { apiBase, askDocuments, createWidgetKey, fetchWidgetKeyStatus } from "../api.js";
import { DOCUMENT_ANSWER_PROMPT, siteKeyExample } from "../prompt.js";

async function copyText(value) {
  await navigator.clipboard.writeText(value);
}

export default function ConnectPage() {
  const [prefix, setPrefix] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const [question, setQuestion] = useState("What do you know about me?");
  const [answer, setAnswer] = useState(null);

  useEffect(() => {
    document.title = "Site key · OmniResolve";
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchWidgetKeyStatus()
      .then((status) => {
        if (!cancelled) setPrefix(status?.prefix || "");
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Could not load the site key.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function onCreate() {
    setBusy(true);
    setError("");
    setCopied("");
    setAnswer(null);
    try {
      const created = await createWidgetKey();
      setApiKey(created.api_key);
      setPrefix(created.prefix);
    } catch (err) {
      setError(err.message || "Could not create a site key.");
    } finally {
      setBusy(false);
    }
  }

  async function onCopy(label, value) {
    try {
      await copyText(value);
      setCopied(label);
    } catch {
      setError("Could not copy. Select the text and copy it yourself.");
    }
  }

  async function onAsk(event) {
    event.preventDefault();
    if (!apiKey) {
      setError("Create a site key first. The full key is shown only once.");
      return;
    }
    setBusy(true);
    setError("");
    setAnswer(null);
    try {
      setAnswer(await askDocuments(apiKey, question.trim()));
    } catch (err) {
      setError(err.message || "Could not ask that question.");
    } finally {
      setBusy(false);
    }
  }

  const example = siteKeyExample(apiBase(), apiKey);

  return (
    <section>
      <h1>Site key</h1>
      <p className="lede">
        Use this key from your website or mobile app. Visitors ask a question, and the answer comes
        only from the PDFs you have published.
      </p>

      {loading ? <p className="muted">Loading key…</p> : null}
      {error ? (
        <p className="error banner" role="alert">
          {error}
        </p>
      ) : null}

      <div className="panel-grid">
      <section className="card ticket">
        <h2>Key</h2>
        {prefix ? <p className="hint">Active key starts with {prefix}</p> : <p className="hint">No key yet.</p>}
        {apiKey ? (
          <>
            <pre className="code">{apiKey}</pre>
            <p className="hint">Copy it now. The full key is not shown again.</p>
            <button type="button" className="ghost" onClick={() => onCopy("key", apiKey)}>
              {copied === "key" ? "Copied" : "Copy key"}
            </button>
          </>
        ) : null}
        <button type="button" className="approve inline" disabled={busy} onClick={onCreate}>
          {busy ? "Working…" : prefix ? "Replace site key" : "Create site key"}
        </button>
      </section>

      <section className="card ticket">
        <h2>Prompt</h2>
        <p className="hint">
          Published excerpts are sent to the model with this instruction, plus the visitor’s question.
        </p>
        <pre className="code">{DOCUMENT_ANSWER_PROMPT}</pre>
        <button type="button" className="ghost" onClick={() => onCopy("prompt", DOCUMENT_ANSWER_PROMPT)}>
          {copied === "prompt" ? "Copied" : "Copy prompt"}
        </button>
      </section>

      <section className="card ticket">
        <h2>Connect</h2>
        <pre className="code">{example}</pre>
        <button type="button" className="ghost" onClick={() => onCopy("example", example)}>
          {copied === "example" ? "Copied" : "Copy request"}
        </button>
      </section>
      </div>

      <form className="card ticket" onSubmit={onAsk}>
        <h2>Try a question</h2>
        <label htmlFor="question">Question</label>
        <textarea
          id="question"
          name="question"
          rows={3}
          required
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
        />
        <button type="submit" className="approve inline" disabled={busy || !apiKey}>
          Ask
        </button>
        {!apiKey ? <p className="hint">Create a key in this session before trying a question.</p> : null}
        {answer ? (
          <div className="answer">
            <p>{answer.answer}</p>
            {answer.filename ? (
              <p className="hint">
                {answer.filename}
                {answer.page ? `, page ${answer.page}` : ""}
                {answer.source ? ` · ${answer.source}` : ""}
              </p>
            ) : null}
          </div>
        ) : null}
      </form>
    </section>
  );
}
