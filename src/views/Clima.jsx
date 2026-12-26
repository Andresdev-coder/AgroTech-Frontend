import { useEffect, useMemo, useState } from "react";
import {
  CloudRain,
  CloudSun,
  Droplets,
  Gauge,
  Loader2,
  MapPin,
  Wind,
  Waves,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { climaService } from "../services/climaService";

export default function Clima() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    climaService.getClima()
      .then((response) => { if (active) setData(response); })
      .catch((error) => {
        if (!active) return;
        console.error(error);
        toast.error(error?.response?.data?.detail || "No se pudo cargar el clima de Yopal.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const actual = data?.actual || {
    temperatura: 0,
    sensacion: 0,
    descripcion: "Sin datos",
    icono: "01d",
    humedad: 0,
    viento: 0,
    presion: 0,
    nubosidad: 0,
    temp_min: 0,
    temp_max: 0,
    actualizado_en: null,
  };

  const ubicacion = data?.ubicacion || {
    ciudad: "Yopal",
    pais: "CO",
    estado: "",
  };
  const nombreUbicacion = [ubicacion.ciudad, ubicacion.estado, ubicacion.pais === "CO" ? "Colombia" : ubicacion.pais].filter(Boolean).join(", ");

  const isDay = useMemo(() => actual.icono?.endsWith("d"), [actual.icono]);

  if (loading) {
    return (
      <div className="h-[70vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-10 w-10 animate-spin text-emerald-600" />
        <p className="text-sm font-semibold text-slate-500 animate-pulse">
          Cargando condiciones del clima...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-800">
            Clima
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-500">
            Condiciones de Yopal para planear riego, aplicaciones y labores de campo. Se actualizan automáticamente cada 10 minutos.
          </p>
        </div>

        <div className="bg-white border border-slate-200/60 px-4 py-3 rounded-xl text-xs font-semibold text-slate-600 shadow-xs flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${isDay ? "bg-amber-500" : "bg-slate-500"}`} />
          {nombreUbicacion}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <section className="bg-gradient-to-br from-emerald-600 via-emerald-500 to-cyan-500 rounded-3xl p-6 text-white shadow-xl shadow-emerald-500/20 overflow-hidden relative">
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_right,_white,_transparent_35%)]" />
          <div className="relative flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-white/80">
                  <MapPin className="h-4 w-4" />
          {nombreUbicacion}
                </div>
                <h2 className="mt-2 text-4xl font-black tracking-tight">
                  {actual.temperatura}°C
                </h2>
                <p className="mt-1 text-sm text-white/85 capitalize">
                  {actual.descripcion}
                </p>
              </div>

              <div className="grid h-20 w-20 place-items-center rounded-2xl bg-white/15 backdrop-blur-sm">
                <CloudSun className="h-11 w-11" />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
                <p className="text-[11px] uppercase tracking-[0.18em] text-white/70">
                  Sensación
                </p>
                <p className="mt-1 text-xl font-black">{actual.sensacion}°C</p>
              </div>
              <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
                <p className="text-[11px] uppercase tracking-[0.18em] text-white/70">
                  Min / Max
                </p>
                <p className="mt-1 text-xl font-black">
                  {actual.temp_min}° / {actual.temp_max}°
                </p>
              </div>
              <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
                <p className="text-[11px] uppercase tracking-[0.18em] text-white/70">
                  Actualizado
                </p>
                <p className="mt-1 text-sm font-bold">
                  {actual.actualizado_en ? new Date(actual.actualizado_en).toLocaleString() : "N/D"}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-white rounded-3xl border border-slate-100 shadow-xs p-5">
          <h2 className="text-lg font-bold tracking-tight text-slate-800">
            Recomendación operativa
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Sugerencia basada en temperatura, humedad, nubosidad y viento.
          </p>

          <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50 p-5">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                <Waves className="h-5 w-5" />
              </div>
              <p className="text-base font-bold text-slate-800">
                {data?.recomendacion || "Sin recomendación disponible."}
              </p>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-white p-4 border border-slate-100">
                <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-[0.18em]">
                  <Droplets className="h-4 w-4 text-blue-500" />
                  Humedad
                </div>
                <p className="mt-2 text-2xl font-black text-slate-800">{actual.humedad}%</p>
              </div>
              <div className="rounded-2xl bg-white p-4 border border-slate-100">
                <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-[0.18em]">
                  <Wind className="h-4 w-4 text-slate-500" />
                  Viento
                </div>
                <p className="mt-2 text-2xl font-black text-slate-800">{actual.viento} m/s</p>
              </div>
              <div className="rounded-2xl bg-white p-4 border border-slate-100">
                <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-[0.18em]">
                  <Gauge className="h-4 w-4 text-emerald-500" />
                  Presión
                </div>
                <p className="mt-2 text-2xl font-black text-slate-800">{actual.presion} hPa</p>
              </div>
              <div className="rounded-2xl bg-white p-4 border border-slate-100">
                <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-[0.18em]">
                  <CloudRain className="h-4 w-4 text-amber-500" />
                  Nubosidad
                </div>
                <p className="mt-2 text-2xl font-black text-slate-800">{actual.nubosidad}%</p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
