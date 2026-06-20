import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:8000/api', // Apunta directamente al prefijo de tus routers
  headers: {
    'Content-Type': 'application/json',
  },
});

export const authService = {
  // Simulación de validación profesional de login en la API
  login: async (email, password) => {
    // En el campo real aquí se hace un POST enviando las credenciales
    // const response = await API.post('/auth/login', { email, password });
    // return response.data;
    
    // Simulación inmediata para desarrollo:
    if (email === "admin@agrotech.com" && password === "admin123") {
      return { token: "fake-jwt-token-agrotech-2026", user: "Admin" };
    }
    throw new Error("Credenciales incorrectas");
  }
};

export const dashboardService = {
  // Trae el objeto consolidado que armamos en tu FastAPI (DashboardResponse)
  getDashboardData: async () => {
    const response = await API.get('/dashboard');
    return response.data;
  }
};
