const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  max = 10,
  message = "Too many requests. Please try again later.",
} = {}) => {
  const bucket = new Map();

  return (req, res, next) => {
    const key = `${req.ip}:${req.method}:${req.baseUrl}${req.path}`;
    const now = Date.now();
    const entry = bucket.get(key);

    if (!entry || now - entry.startedAt > windowMs) {
      bucket.set(key, { count: 1, startedAt: now });
      return next();
    }

    if (entry.count >= max) {
      return res.status(429).json({
        success: false,
        message,
      });
    }

    entry.count += 1;
    bucket.set(key, entry);
    return next();
  };
};

module.exports = { createRateLimiter };
