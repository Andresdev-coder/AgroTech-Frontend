import API from "./api";

export const proyeccionesService = {
  getProyecciones: async () => {
    const response = await API.get("/api/proyecciones");
    return response.data;
  },
};
