import apiClient from "../../../api/apiClient.js";

export async function register({fullname , email , password}) {
  const { data } = await apiClient.post("/auth/register", {
    fullname,
    email,
    password,
  });

  return data;
}

export async function login({email , password}) {
  const { data } = await apiClient.post("/auth/login", { email, password });

  return data;
}

export async function getCurrentUser() {
  const { data } = await apiClient.get("/auth/getme");
  return data.user;
}

export async function updateProfile({ fullname }) {
  const { data } = await apiClient.patch("/auth/profile", { fullname });
  return data;
}

export async function logoutRequest() {
  const { data } = await apiClient.post("/auth/logout");

  return data;
}