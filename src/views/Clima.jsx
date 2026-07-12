import { useEffect, useMemo, useState } from "react";
import {
  CloudRain,
  CloudSun,
  Droplets,
  Gauge,
  Loader2,
  MapPin,
  Search,
  ThermometerSun,
  Wind,
  Waves,
  Sparkles,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { climaService } from "../services/climaService";

function StatCard({ title, value, subtitle, icon, tone = "emerald" }) {
  const tones = {
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    blue: "bg-blue-50 text-blue-600",
    slate: "bg-slate-50 text-slate-600",
  };

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex items-start gap-4">
      <div className={`grid h-12 w-12 place-items-center rounded-xl ${tones[tone]}`}>
        {icon}
      </div>
      <div>
        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
          {title}
        </p>
        <h3 className="mt-1 text-2xl font-extrabold text-slate-800 tracking-tight">
          {value}
        </h3>
        <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
      </div>
    </div>
  );
}

export default function Clima() {
  const [city, setCity] = useState("Yopal");
  const [country, setCountry] = useState("CO");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadWeather = async (silent = false) => {
    try {
      silent ? setRefreshing(true) : setLoading(true);
      const response = await climaService.getClima({ city, country });
      setData(response);
    } catch (error) {
      console.error(error);
      toast.error(
        error?.response?.data?.detail ||
          "No se pudo cargar el clima. Revisa la API key y la ubicacion.",
      );
    } finally {
      silent ? setRefreshing(false) : setLoading(false);
    }
  };

  useEffect(() => {
    loadWeather();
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
    ciudad: city,
    pais: country,
    estado: "",
  };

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
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-blue-700">
            <CloudSun className="h-3.5 w-3.5" />
            OpenWeather en vivo
          </div>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-800">
            Clima
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-500">
            Consulta el clima de tu zona para planear riego, aplicaciones y labores de campo.
          </p>
        </div>

        <div className="bg-white border border-slate-200/60 px-4 py-3 rounded-xl text-xs font-semibold text-slate-600 shadow-xs flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${isDay ? "bg-amber-500" : "bg-slate-500"}`} />
          {ubicacion.ciudad}, {ubicacion.pais}
        </div>
      </div>

      <section className="bg-white rounded-2xl border border-slate-100 shadow-xs p-5">
        <div className="grid gap-3 md:grid-cols-[1fr_auto_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white"
              placeholder="Ciudad o municipio"
            />
          </div>
          <input
            value={country}
            onChange={(e) => setCountry(e.target.value.toUpperCase())}
            maxLength={2}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white md:w-24"
            placeholder="CO"
          />
          <button
            type="button"
            onClick={() => loadWeather(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm shadow-emerald-500/20 transition hover:bg-emerald-700"
          >
            {refreshing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Consultar
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <section className="bg-gradient-to-br from-emerald-600 via-emerald-500 to-cyan-500 rounded-3xl p-6 text-white shadow-xl shadow-emerald-500/20 overflow-hidden relative">
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_right,_white,_transparent_35%)]" />
          <div className="relative flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-white/80">
                  <MapPin className="h-4 w-4" />
                  {ubicacion.ciudad}, {ubicacion.pais}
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
                  Sensacion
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
            Recomendacion operativa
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
                {data?.recomendacion || "Sin recomendacion disponible."}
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
                  Presion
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

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <StatCard
          title="Temperatura"
          value={`${actual.temperatura}°C`}
          subtitle="Condicion actual"
          icon={<ThermometerSun className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          title="Humedad"
          value={`${actual.humedad}%`}
          subtitle="Contenido de agua en el aire"
          icon={<Droplets className="h-5 w-5" />}
          tone="blue"
        />
        <StatCard
          title="Viento"
          value={`${actual.viento} m/s`}
          subtitle="Velocidad de aire"
          icon={<Wind className="h-5 w-5" />}
          tone="slate"
        />
      </div>
    </div>
  );
}
