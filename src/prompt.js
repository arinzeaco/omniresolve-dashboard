// Same instruction the API uses when a site visitor asks about a published PDF.
export const DOCUMENT_ANSWER_PROMPT =
  "You answer a visitor using only the document excerpts below. " +
  "If the excerpts do not contain the answer, say you could not find it in the documents. " +
  "Do not use outside knowledge. Reply in one or two short sentences.";

export function siteKeyExample(apiBase, apiKey) {
  const base = (apiBase || "http://localhost:8000").replace(/\/$/, "");
  const key = apiKey || "YOUR_SITE_KEY";
  return [
    `POST ${base}/widget/chat`,
    `X-API-Key: ${key}`,
    "Content-Type: application/json",
    "",
    '{"message": "What do you know about me?"}',
  ].join("\n");
}
