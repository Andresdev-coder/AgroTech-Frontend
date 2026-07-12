import API from "./api";

export const ventasService = {
  getVentas: async () => {
    const response = await API.get("/api/ventas/");
    return response.data;
  },

  createVenta: async (ventaData) => {
    const response = await API.post("/api/ventas/", {
      id_lote: parseInt(ventaData.id_lote, 10),
      cantidad: parseInt(ventaData.cantidad, 10),
      precio_unitario: Number(ventaData.precio_unitario),
    });

    return response.data;
  },

  createFactura: async (payload) => {
    const response = await API.post("/api/ventas/factura", {
      cliente_nombre: payload.cliente_nombre || null,
      cliente_nit: payload.cliente_nit || null,
      descuento_porcentaje: Number(payload.descuento_porcentaje || 0),
      iva_porcentaje: Number(payload.iva_porcentaje || 19),
      items: (payload.items || []).map((item) => ({
        id_lote: parseInt(item.id_lote, 10),
        cantidad: parseInt(item.cantidad, 10),
        precio_unitario: Number(item.precio_unitario),
      })),
    });

    return response.data;
  },
};
