import api from "./api";

export const inventarioService = {
  // Obtener todos los insumos del inventario
  getInsumos: async () => {
    try {
      const response = await api.get("/api/insumos/");
      return response.data;
    } catch (error) {
      console.error("Error al obtener el inventario:", error);
      throw error;
    }
  },

  // Crear un nuevo insumo agrícola
  createInsumo: async (insumoData) => {
    try {
      const response = await api.post("/api/insumos", insumoData);
      return response.data;
    } catch (error) {
      console.error("Error al crear insumo:", error);
      throw error;
    }
  },
};
