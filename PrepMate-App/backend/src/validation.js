function validateBody({ requiredStrings = [], maxStringLength = 30000, arrayFields = [] } = {}) {
  return (req, res, next) => {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({ error: { code: "invalid-argument", message: "A JSON request body is required." } });
    }
    for (const field of requiredStrings) {
      const value = req.body[field];
      if (typeof value !== "string" || !value.trim() || value.length > maxStringLength) {
        return res.status(400).json({ error: { code: "invalid-argument", message: `${field} must be a non-empty string within the allowed length.` } });
      }
    }
    for (const field of arrayFields) {
      if (!Array.isArray(req.body[field])) {
        return res.status(400).json({ error: { code: "invalid-argument", message: `${field} must be an array.` } });
      }
    }
    return next();
  };
}

module.exports = { validateBody };
