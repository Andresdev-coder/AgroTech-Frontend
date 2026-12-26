import API from "./api";

export const authService = {
  login: async (email, password) => {
    try {
      const response = await API.post("/api/auth/login", {
        correo: email,
        contrasena: password,
      });

      return {
        token: response.data.access_token,
        user: response.data.user,
      };
    } catch (error) {
      const message =
        error?.response?.data?.detail ||
        error?.response?.data?.message ||
        "No fue posible validar el acceso.";

      throw new Error(message, { cause: error });
    }
  },
};

export const dashboardService = {
  getDashboardData: async () => {
    const response = await API.get("/api/dashboard");
    return response.data;
  },
};
