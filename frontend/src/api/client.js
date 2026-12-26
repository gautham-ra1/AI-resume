import axios from "axios";
import { getStoredToken } from "../utils/storage";

const RAW_API_URL = import.meta.env.VITE_API_URL || "http://localhost:5001/api";
const API_URL = RAW_API_URL.replace(/\/+$/, "");

const api = axios.create({
  baseURL: API_URL,
  timeout: 60000
});

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else {
    delete config.headers.Authorization;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const reqUrl = error.config?.url || "";
    const isAuthRoute = reqUrl.includes("/auth/login") || reqUrl.includes("/auth/register");

    if (status === 401 && !isAuthRoute && typeof unauthorizedHandler === "function") {
      unauthorizedHandler("Your session has expired. Please login again.");
    }
    return Promise.reject(error);
  }
);

export async function extractErrorMessage(error, fallback = "Something went wrong.") {
  const data = error?.response?.data;
  if (data instanceof Blob) {
    try {
      const text = await data.text();
      const parsed = JSON.parse(text);
      if (parsed?.message) return parsed.message;
    } catch {
      // ignore parse failure
    }
  }
  return data?.message || error?.message || fallback;
}

export async function downloadResumeFile(resumeId, originalName = "Resume.pdf") {
  const response = await api.get(`/resume/download/${resumeId}`, {
    responseType: "blob"
  });

  const url = window.URL.createObjectURL(
    new Blob([response.data], { type: "application/pdf" })
  );

  const link = document.createElement("a");
  link.href = url;
  link.download = originalName || "Resume.pdf";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export default api;
