import { useCallback, useEffect, useState } from "react";
import { fetchDocuments, publishDocument, unpublishDocument, uploadDocument } from "../api.js";

function statusLabel(document) {
  if (document.widget_enabled) return "Published";
  if (document.status === "ready") return "Ready";
  if (document.status === "failed") return "Failed";
  return "Processing";
}

export default function DocumentsPage() {
  const [documents, setDocuments] = useState([]);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const rows = await fetchDocuments();
    setDocuments(Array.isArray(rows) ? rows : []);
    setError("");
  }, []);

  useEffect(() => {
    document.title = "Documents · OmniResolve";
  }, []);

  useEffect(() => {
    let cancelled = false;
    load()
      .catch((err) => {
        if (!cancelled) setError(err.message || "Could not load documents.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [load]);

  const stillWorking = documents.some((item) => item.status === "processing");
  useEffect(() => {
    if (!stillWorking) return undefined;
    const timer = setInterval(() => {
      load().catch((err) => setError(err.message || "Could not refresh documents."));
    }, 3000);
    return () => clearInterval(timer);
  }, [stillWorking, load]);

  async function onUpload(event) {
    event.preventDefault();
    if (!file) {
      setError("Choose a PDF first.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await uploadDocument(file);
      setFile(null);
      event.target.reset();
      await load();
    } catch (err) {
      setError(err.message || "Could not upload that PDF.");
    } finally {
      setBusy(false);
    }
  }

  async function toggle(document) {
    setBusy(true);
    setError("");
    try {
      if (document.widget_enabled) await unpublishDocument(document.id);
      else await publishDocument(document.id);
      await load();
    } catch (err) {
      setError(err.message || "Could not update that document.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h1>Documents</h1>
      <p className="lede">
        Drop a PDF. Publish it when it is ready, and the site key will answer from that file.
      </p>

      <form className="card ticket" onSubmit={onUpload}>
        <label htmlFor="pdf">PDF</label>
        <input
          id="pdf"
          name="pdf"
          type="file"
          accept="application/pdf,.pdf"
          onChange={(event) => setFile(event.target.files?.[0] || null)}
        />
        <button type="submit" className="approve inline" disabled={busy}>
          {busy ? "Working…" : "Upload"}
        </button>
      </form>

      {error ? (
        <p className="error banner" role="alert">
          {error}
        </p>
      ) : null}
      {loading ? <p className="muted">Loading documents…</p> : null}

      {!loading && documents.length === 0 ? (
        <section className="card empty">
          <h2>No documents</h2>
          <p className="muted">Upload a PDF to answer questions about it.</p>
        </section>
      ) : null}

      <div className="list doc-grid">
        {documents.map((item) => (
          <article className="card ticket" key={item.id}>
            <header className="ticket-head">
              <p className="ticket-id">{item.filename}</p>
              <p className="status">{statusLabel(item)}</p>
            </header>
            <p className="hint">Version {item.version}</p>
            {item.error ? <p className="error">{item.error}</p> : null}
            {item.status === "ready" ? (
              <button
                type="button"
                className={item.widget_enabled ? "reject inline" : "approve inline"}
                disabled={busy}
                onClick={() => toggle(item)}
              >
                {item.widget_enabled ? "Unpublish" : "Publish"}
              </button>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}
