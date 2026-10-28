import API from "./api";

const CACHE_DURATION_MS = 10 * 60 * 1000;
const CACHE_KEY = "agronova:weather:yopal-co";
let pendingRequest = null;

function readCache() {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
    return cached?.data && Date.now() - cached.savedAt < CACHE_DURATION_MS
      ? cached.data
      : null;
  } catch {
    return null;
  }
}

export const climaService = {
  getClima: async () => {
    const cached = readCache();
    if (cached) return cached;
    if (pendingRequest) return pendingRequest;

    pendingRequest = API.get("/api/clima")
      .then((response) => {
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify({ data: response.data, savedAt: Date.now() }));
        } catch {
          // El clima sigue disponible aunque el navegador no permita guardar caché.
        }
        return response.data;
      })
      .finally(() => {
        pendingRequest = null;
      });

    return pendingRequest;
  },
};
