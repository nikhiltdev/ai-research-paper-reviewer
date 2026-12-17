import assert from "node:assert/strict";
import test from "node:test";
import { validateEnvironment } from "../src/config/env.js";

const validEnvironment = {
  NODE_ENV: "production",
  MONGO_URL: "mongodb://localhost/test",
  JWT_SECRET: "a-valid-test-secret-with-at-least-thirty-two-characters",
  FRONTEND_ORIGINS: "https://reviewer.example.com",
  IMAGEKIT_PRIVATE_KEY: "placeholder",
  IMAGEKIT_PUBLIC_KEY: "placeholder",
  IMAGEKIT_URL_ENDPOINT: "https://ik.imagekit.io/example",
  GEMINI_API_KEY: "placeholder",
  PINECONE_API_KEY: "placeholder",
  PINECONE_INDEX_NAME: "test-index",
};

test("validates all required service configuration without exposing values", () => {
  assert.equal(validateEnvironment(validEnvironment).port, 3000);
});

test("rejects production configuration without an allowed frontend origin", () => {
  assert.throws(
    () =>
      validateEnvironment({
        ...validEnvironment,
        FRONTEND_ORIGINS: "",
      }),
    /FRONTEND_ORIGINS/,
  );
});

test("rejects wildcard and non-HTTPS production frontend origins", () => {
  assert.throws(
    () =>
      validateEnvironment({
        ...validEnvironment,
        FRONTEND_ORIGINS: "*",
      }),
    /unsafe origin/,
  );
  assert.throws(
    () =>
      validateEnvironment({
        ...validEnvironment,
        FRONTEND_ORIGINS: "http://reviewer.example.com",
      }),
    /unsafe origin/,
  );
});
