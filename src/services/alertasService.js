import API from "./api";

export const alertasService = {
  getAlertas: async () => {
    const response = await API.get("/api/alertas");
    return response.data;
  },
};
