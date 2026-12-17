import axios from "axios";

function getApiBaseUrl() {
  const configuredUrl = import.meta.env.VITE_API_BASE_URL?.trim();
  const fallbackUrl = import.meta.env.PROD
    ? "https://ai-research-paper-reviewer-fnhf.onrender.com/api"
    : "http://localhost:3000/api";
  const baseUrl = (configuredUrl || fallbackUrl).replace(/\/+$/, "");

  return baseUrl.endsWith("/api") ? baseUrl : `${baseUrl}/api`;
}

const apiClient = axios.create({
  baseURL: getApiBaseUrl(),
  withCredentials: true,
});

export default apiClient;
