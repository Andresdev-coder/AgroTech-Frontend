import axios from "axios";

const API_URL = "http://localhost:8000/api/lotes";

export const lotesService = {
  // Obtener todos los lotes de un producto específico (Mapeado por ID)
  getLotesPorProducto: async (idProducto) => {
    try {
      const response = await axios.get(`${API_URL}/${idProducto}`);
      return response.data;
    } catch (error) {
      console.error(`Error al obtener los lotes del producto ${idProducto}:`, error);
      throw error;
    }
  },

  // Registrar un nuevo lote en el backend
  crearLote: async (loteData) => {
    try {
      const response = await axios.post(`${API_URL}/`, loteData);
      return response.data;
    } catch (error) {
      console.error("Error al registrar el nuevo lote:", error);
      throw error;
    }
  },
};