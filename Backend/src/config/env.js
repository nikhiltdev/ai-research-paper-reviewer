export function validateEnvironment(env = process.env) {
  const required = [
    "MONGO_URL",
    "JWT_SECRET",
    "IMAGEKIT_PRIVATE_KEY",
    "IMAGEKIT_PUBLIC_KEY",
    "IMAGEKIT_URL_ENDPOINT",
    "GEMINI_API_KEY",
    "PINECONE_API_KEY",
    "PINECONE_INDEX_NAME",
  ];
  const missing = required.filter(
    (name) => typeof env[name] !== "string" || !env[name].trim(),
  );

  if (env.NODE_ENV === "production" && !env.FRONTEND_ORIGINS?.trim()) {
    missing.push("FRONTEND_ORIGINS");
  }

  const frontendOrigins = (env.FRONTEND_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  for (const origin of frontendOrigins) {
    if (origin === "*") {
      throw new Error("FRONTEND_ORIGINS contains an unsafe origin.");
    }

    let parsedOrigin;
    try {
      parsedOrigin = new URL(origin);
    } catch {
      throw new Error("FRONTEND_ORIGINS must contain valid origin URLs.");
    }

    if (
      parsedOrigin.origin !== origin ||
      (env.NODE_ENV === "production" && parsedOrigin.protocol !== "https:")
    ) {
      throw new Error("FRONTEND_ORIGINS contains an unsafe origin.");
    }
  }

  if (typeof env.JWT_SECRET === "string" && env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must contain at least 32 characters.");
  }

  const trustProxyHops = Number(env.TRUST_PROXY_HOPS || 0);
  if (
    !Number.isInteger(trustProxyHops) ||
    trustProxyHops < 0 ||
    trustProxyHops > 10
  ) {
    throw new Error("TRUST_PROXY_HOPS must be an integer from 0 to 10.");
  }

  if (env.IMAGEKIT_URL_ENDPOINT) {
    let parsedEndpoint;
    try {
      parsedEndpoint = new URL(env.IMAGEKIT_URL_ENDPOINT);
    } catch {
      throw new Error("IMAGEKIT_URL_ENDPOINT must be a valid URL.");
    }

    if (parsedEndpoint.protocol !== "https:") {
      throw new Error("IMAGEKIT_URL_ENDPOINT must use HTTPS.");
    }
  }

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  return {
    port: Number(env.PORT) || 3000,
    trustProxyHops,
    frontendOrigins,
  };
}
