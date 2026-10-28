import API from "./api";

export const usuariosService = {
  list: async () => (await API.get("/api/usuarios/")).data,
  create: async (payload) => (await API.post("/api/usuarios/", payload)).data,
  update: async (id, payload) => (await API.put(`/api/usuarios/${id}`, payload)).data,
  remove: async (id) => API.delete(`/api/usuarios/${id}`),
  changeOwnPassword: async (actual, nueva) =>
    (await API.put("/api/usuarios/me/contrasena", { actual, nueva })).data,
  resetPassword: async (id, nueva) =>
    (await API.put(`/api/usuarios/${id}/contrasena`, { nueva })).data,
};
