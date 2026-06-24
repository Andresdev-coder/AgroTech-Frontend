import api from "./api";

export const movimientosService = {
  // Registrar una nueva salida de inventario
  registrarSalida: async (movimientoData) => {
    try {
      const response = await api.post("/api/movimientos/", {
        id_lote: parseInt(movimientoData.id_lote),
        cantidad_retirada: parseInt(movimientoData.cantidad_retirada),
        destino: movimientoData.destino,
        encargado: movimientoData.encargado,
      });
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || "Error al registrar el movimiento";
    }
  },
};
