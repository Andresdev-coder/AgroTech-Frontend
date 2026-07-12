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

export default API;
