import API from "./api";

export const climaService = {
  getClima: async (params = {}) => {
    const response = await API.get("/api/clima", { params });
    return response.data;
  },
};
