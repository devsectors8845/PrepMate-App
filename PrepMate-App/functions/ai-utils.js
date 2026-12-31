function safeText(value, max = 30000) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function cleanDocumentText(text) {
  return text
    .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, "[email removed]")
    .replace(/(?:\+?\d[\d\s().-]{7,}\d)/g, "[phone removed]")
    .replace(/https?:\/\/(?:www\.)?linkedin\.com\/in\/[^\s)]+/gi, "[profile link removed]")
    .replace(/\b(?:\d{1,6}\s+)[\w .'-]{2,40}\s(?:street|st\.?|road|rd\.?|avenue|ave\.?|lane|ln\.?|drive|dr\.?|boulevard|blvd\.?)\b[^\n]*/gi, "[address removed]")
    .replace(/\u0000/g, "")
    .slice(0, 70000);
}

function parseProviderJson(text) {
  const parsed = JSON.parse(typeof text === "string" ? text : "");
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Provider response must be a JSON object.");
  return parsed;
}

function isRetryableStatus(status) {
  return [429, 500, 502, 503, 504].includes(Number(status));
}

module.exports = { cleanDocumentText, isRetryableStatus, parseProviderJson, safeText };
