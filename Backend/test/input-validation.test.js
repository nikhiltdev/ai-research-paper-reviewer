import assert from "node:assert/strict";
import test from "node:test";
import {
  isValidObjectId,
  validateLoginInput,
  validateRegistrationInput,
} from "../src/utils/validation.js";

test("normalizes registration and login email addresses", () => {
  const registration = validateRegistrationInput({
    fullname: "  Researcher  ",
    email: "  PERSON@EXAMPLE.COM ",
    password: "secure-pass",
  });
  const login = validateLoginInput({
    email: " PERSON@EXAMPLE.COM ",
    password: "secure-pass",
  });

  assert.equal(registration.fullname, "Researcher");
  assert.equal(registration.email, "person@example.com");
  assert.equal(login.email, "person@example.com");
});

test("rejects incomplete or out-of-range auth input", () => {
  assert.equal(
    validateRegistrationInput({
      fullname: "A",
      email: "not-an-email",
      password: "short",
    }),
    null,
  );
  assert.equal(
    validateLoginInput({ email: "invalid", password: "valid-password" }),
    null,
  );
});

test("accepts only 24-character hexadecimal document IDs", () => {
  assert.equal(isValidObjectId("507f1f77bcf86cd799439011"), true);
  assert.equal(isValidObjectId("0123456789ab"), false);
  assert.equal(isValidObjectId("not-an-id"), false);
});
