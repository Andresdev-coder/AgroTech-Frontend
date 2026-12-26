import axios from "axios";

// Instancia centralizada de Axios apuntando a tu FastAPI
const API = axios.create({
  baseURL: "http://localhost:8000", // Aquí va la URL de tu backend de las capturas
  headers: {
    "Content-Type": "application/json",
  },
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Si la sesión venció, vuelve al login en lugar de dejar la pantalla con errores.
API.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLogin = error.config?.url?.includes("/api/auth/login");
    if (error.response?.status === 401 && !isLogin) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.replace("/login");
    }
    return Promise.reject(error);
  },
);

export default API;
