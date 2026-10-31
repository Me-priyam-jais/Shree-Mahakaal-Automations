const tryParseJson = (value) => {
  if (typeof value !== "string") {
    return null;
  }

  try {
    return JSON.parse(value);
  } catch (error) {
    return null;
  }
};

const normalizeStringArray = (value) => {
  if (!value) {
    return [];
  }

  if (Array.isArray(value)) {
    return value
      .map((item) =>
        typeof item === "string" ? item.trim() : String(item || "").trim(),
      )
      .filter(Boolean);
  }

  const parsed = tryParseJson(value);
  if (Array.isArray(parsed)) {
    return normalizeStringArray(parsed);
  }

  if (typeof value === "string") {
    return value
      .split(/\r?\n|,/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
};

const normalizeImageArray = (value) => {
  if (!value) {
    return [];
  }

  const parsed = Array.isArray(value)
    ? value
    : tryParseJson(value) || (typeof value === "string" ? value.split(/\r?\n|,/) : []);

  if (!Array.isArray(parsed)) {
    return [];
  }

  return parsed
    .map((item) => {
      if (typeof item === "string") {
        const url = item.trim();
        return url ? { url } : null;
      }

      if (item && typeof item === "object") {
        const url = String(item.url || item.src || "").trim();
        const publicId = String(item.public_id || "").trim();

        if (!url) {
          return null;
        }

        return publicId ? { public_id: publicId, url } : { url };
      }

      return null;
    })
    .filter(Boolean);
};

const normalizeImageObject = (value) => normalizeImageArray(value)[0];

const normalizeSpecifications = (value) => {
  if (!value) {
    return {};
  }

  if (typeof value === "object" && !Array.isArray(value)) {
    return Object.fromEntries(
      Object.entries(value)
        .map(([key, item]) => [String(key).trim(), String(item ?? "").trim()])
        .filter(([key, item]) => key && item),
    );
  }

  const parsed = tryParseJson(value);
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    return normalizeSpecifications(parsed);
  }

  if (typeof value === "string") {
    return value
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .reduce((accumulator, line) => {
        const [key, ...rest] = line.split(":");
        const parsedKey = key?.trim();
        const parsedValue = rest.join(":").trim();

        if (parsedKey && parsedValue) {
          accumulator[parsedKey] = parsedValue;
        }

        return accumulator;
      }, {});
  }

  return {};
};

module.exports = {
  normalizeImageArray,
  normalizeImageObject,
  normalizeSpecifications,
  normalizeStringArray,
};
