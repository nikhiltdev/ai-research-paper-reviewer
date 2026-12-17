export function isValidObjectId(value) {
  return typeof value === "string" && /^[a-f\d]{24}$/i.test(value);
}

function isValidEmail(email) {
  return (
    typeof email === "string" &&
    email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  );
}

function isValidPassword(password) {
  return (
    typeof password === "string" &&
    password.length >= 8 &&
    password.length <= 128
  );
}

export function validateRegistrationInput(body) {
  const fullname =
    typeof body?.fullname === "string" ? body.fullname.trim() : "";
  const email =
    typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = body?.password;

  if (
    fullname.length < 2 ||
    fullname.length > 100 ||
    !isValidEmail(email) ||
    !isValidPassword(password)
  ) {
    return null;
  }

  return { fullname, email, password };
}

export function validateLoginInput(body) {
  const email =
    typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = body?.password;

  if (!isValidEmail(email) || !isValidPassword(password)) return null;
  return { email, password };
}
