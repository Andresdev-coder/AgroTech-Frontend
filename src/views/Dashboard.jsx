import { useState, useEffect } from "react";
import {
  Boxes,
  Layers,
  AlertTriangle,
  DollarSign,
  CloudSun,
  Droplets,
  Wind,
  Gauge,
  ArrowRightLeft,
  Loader2,
} from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { Link } from "react-router-dom";
import { dashboardService } from "../services/dashboardServices";
import { climaService } from "../services/climaService";

// Mapeo dinámico para convertir los strings del backend en componentes de Lucide reales
const ICON_MAP = {
  Boxes: Boxes,
  Layers: Layers,
  AlertTriangle: AlertTriangle,
  DollarSign: DollarSign,
};

export default function Dashboard() {
  // Estados reactivos reales alimentados por FastAPI
  const [data, setData] = useState(null);
  const [pieData, setPieData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [weather, setWeather] = useState(null);
  const [weatherError, setWeatherError] = useState(false);

  useEffect(() => {
    let active = true;
    climaService
      .getClima()
      .then((response) => {
        if (active) setWeather(response);
      })
      .catch(() => {
        if (active) setWeatherError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const response = await dashboardService.getDashboardData();

        const dashboardData = response?.kpis
          ? response
          : response?.data || response;

        setData(dashboardData);

        // EXTRAEMOS LOS VALORES REALES DE NUESTRA SEMAFORIZACIÓN DE FASTAPI
        const verdes = dashboardData?.estado_lotes?.verde || 0;
        const amarillos = dashboardData?.estado_lotes?.amarillo || 0;
        const rojos = dashboardData?.estado_lotes?.rojo || 0;

        // Formateamos la estructura limpia y corporativa para Recharts
        setPieData([
          { name: "Lotes Seguros", value: verdes, color: "#10b981" },
          { name: "Próximos a Vencer", value: amarillos, color: "#f59e0b" },
          { name: "Críticos / Sin Stock", value: rojos, color: "#ef4444" },
        ]);

        setError(null);
      } catch (err) {
        console.error("Error conectando con la API de AgroNova:", err);
        setError(
          "No se pudo obtener sincronización con el servidor de AgroNova.",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="h-[70vh] w-full flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-10 w-10 text-emerald-600 animate-spin" />
        <p className="text-sm font-semibold text-slate-500 animate-pulse">
          Consultando API de AgroNova...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 p-6 rounded-2xl text-center max-w-md mx-auto mt-12">
        <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-3" />
        <h3 className="text-base font-bold text-red-800">
          Error de Integración
        </h3>
        <p className="text-xs text-red-600/80 mt-1">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl transition"
        >
          Reintentar Sincronización
        </button>
      </div>
    );
  }

  // Extraemos las propiedades usando valores por defecto para que NADA rompa la app
  const kpis = data?.kpis || [];
  const movimientos = data?.movimientos || [];

  // Como FastAPI aún no los devuelve, creamos fallbacks estáticos para que la interfaz se vea genial
  const lotes_criticos = data?.lotes_criticos || [
    {
      id: "LOT-2026-01",
      nombre: "Fertilizante NPK - Lote A",
      fecha: "Vence en 3 días",
      estado: "Crítico",
      badgeStyle: "bg-red-50 text-red-600 border border-red-100",
    },
    {
      id: "LOT-2026-04",
      nombre: "Semillas de Maíz Certificadas",
      fecha: "Stock bajo (5 kg)",
      estado: "Alerta",
      badgeStyle: "bg-amber-50 text-amber-600 border border-amber-100",
    },
  ];

  const clima = weather?.actual
    ? {
        temperatura: `${weather.actual.temperatura}°C`,
        condicion: weather.actual.descripcion,
        humedad: `${weather.actual.humedad}%`,
        viento: `${Math.round(weather.actual.viento * 3.6)} km/h`,
        presion: `${weather.actual.presion} hPa`,
      }
    : {
        temperatura: "—",
        condicion: weatherError ? "Clima no disponible" : "Consultando clima…",
        humedad: "—",
        viento: "—",
        presion: "—",
      };
  const weatherPlace = weather?.ubicacion
    ? `${weather.ubicacion.ciudad}${weather.ubicacion.estado ? `, ${weather.ubicacion.estado}` : ""}`
    : "Yopal, Casanare";

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 tracking-tight">
            Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Resumen general de tu gestión agrícola
          </p>
        </div>
        <div className="bg-white border border-slate-200/60 px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 shadow-xs flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          {new Date().toLocaleDateString("es-CO", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </div>
      </div>

      {/* Grid de Tarjetas KPI dinámicas desde Backend */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {kpis.map((kpi, index) => {
          const IconComponent = ICON_MAP[kpi.icon] || Boxes;
          const displayValue = kpi.title === "Ventas del Mes"
            ? new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(Number(kpi.value || 0))
            : kpi.value;
          return (
            <div
              key={index}
              className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex items-start justify-between transition-all duration-200 hover:shadow-md"
            >
              <div className="space-y-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  {kpi.title}
                </span>
                <h3 className="text-2xl font-extrabold text-slate-800 tracking-tight">
                  {displayValue}
                </h3>
                <p className="text-xs text-slate-400 font-medium">
                  {kpi.subtitle}
                </p>
              </div>
              <div
                className={`p-3 rounded-xl ${kpi.iconBg || "bg-slate-50 text-slate-600"} flex items-center justify-center`}
              >
                <IconComponent className="h-6 w-6 stroke-[2.2]" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Sección Central */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gráfica Estado de Lotes */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-800">
              Estado de Lotes
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Distribución de alertas de stock
            </p>
          </div>
          <div className="h-44 w-full relative flex items-center justify-center my-2">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={75}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute text-center select-none">
              <span className="text-xl font-black text-slate-800 tracking-tight">
                {data?.estado_lotes?.total || 0}
              </span>
              <p className="text-[10px] text-slate-400 font-medium leading-none">
                Total Lotes
              </p>
            </div>
          </div>
          <div className="space-y-1.5 border-t border-slate-50 pt-3">
            {pieData.map((item, index) => (
              <div
                key={index}
                className="flex items-center justify-between text-xs font-medium"
              >
                <div className="flex items-center gap-2 text-slate-500">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.name}
                </div>
                <span className="text-slate-700 font-bold">{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Lista de Lotes Críticos Dinámica */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-800">
                Lotes Críticos
              </h3>
              <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                {lotes_criticos.length}
              </span>
            </div>
            <button className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 transition">
              Ver todos
            </button>
          </div>

          {/* SE MODIFICÓ ESTA LÍNEA: Se añadió el truco inline para ocultar el scrollbar manteniendo el scroll activo */}
          <div
            className="space-y-2 flex-1 overflow-y-auto max-h-64 pr-0.5"
            style={{
              scrollbarWidth: "none",
              msOverflowStyle: "none",
            }}
          >
            {/* Inyección de estilo para navegadores basados en Webkit (Chrome, Safari, Edge actual) */}
            <style>{`
              div::-webkit-scrollbar {
              display: none;
              }
            `}</style>

            {lotes_criticos.map((lote, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-2.5 rounded-xl border border-slate-50 hover:bg-slate-50/50 transition"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800 truncate">
                    {lote.nombre}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] font-medium text-slate-400">
                      {lote.id}
                    </span>
                    <span className="text-[10px] font-medium text-slate-400">
                      •
                    </span>
                    <span className="text-[10px] font-medium text-slate-400">
                      {lote.fecha}
                    </span>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-md shrink-0 ${lote.badgeStyle}`}
                >
                  {lote.estado}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Clima de Yopal Dinámico desde API */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
              <CloudSun className="h-4 w-4 text-amber-500" />
              <span>Clima Actual</span>
            </div>
            <h4 className="text-sm font-bold text-slate-700 mt-0.5">
              {weatherPlace}
            </h4>
          </div>
          <div className="flex items-center justify-between py-2">
            <div>
              <h2 className="text-4xl font-black text-slate-800 tracking-tighter">
                {clima.temperatura}
              </h2>
              <p className="text-xs text-slate-400 font-medium mt-0.5">
                {clima.condicion}
              </p>
            </div>
            <div className="h-16 w-16 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-500">
              <CloudSun className="h-10 w-10 stroke-[1.8]" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 border-t border-slate-50 pt-3 text-center">
            <div className="flex flex-col items-center">
              <Droplets className="h-4 w-4 text-blue-500 mb-1" />
              <span className="text-[11px] font-bold text-slate-700">
                {clima.humedad}
              </span>
              <span className="text-[9px] font-medium text-slate-400 uppercase tracking-wider">
                Humedad
              </span>
            </div>
            <div className="flex flex-col items-center">
              <Wind className="h-4 w-4 text-slate-400 mb-1" />
              <span className="text-[11px] font-bold text-slate-700">
                {clima.viento}
              </span>
              <span className="text-[9px] font-medium text-slate-400 uppercase tracking-wider">
                Viento
              </span>
            </div>
            <div className="flex flex-col items-center">
              <Gauge className="h-4 w-4 text-emerald-500 mb-1" />
              <span className="text-[11px] font-bold text-slate-700">
                {clima.presion}
              </span>
              <span className="text-[9px] font-medium text-slate-400 uppercase tracking-wider">
                Presión
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabla de lotes recibidos recientemente */}
      <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
              <ArrowRightLeft className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Ingresos recientes
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Lotes registrados recientemente
              </p>
            </div>
          </div>
          <Link to="/inventario" className="text-xs font-semibold text-teal-700 hover:text-teal-800 transition">
            Ver inventario
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="pb-3 pl-2">Tipo</th>
                <th className="pb-3">Producto / Insumo</th>
                <th className="pb-3">Lote Interno</th>
                <th className="pb-3 text-right">Cantidad</th>
                <th className="pb-3 pl-8">Operador</th>
                <th className="pb-3 text-right pr-2">Fecha / Hora</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-xs font-medium text-slate-600">
              {movimientos.map((mov, index) => (
                <tr key={index} className="hover:bg-slate-50/40 transition">
                  <td className="py-3 pl-2">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-md font-bold text-[10px] ${
                        mov.tipo === "Venta" || mov.tipo === "Salida"
                          ? "bg-red-50 text-red-600"
                          : "bg-emerald-50 text-emerald-600"
                      }`}
                    >
                      {mov.tipo}
                    </span>
                  </td>
                  <td className="py-3 font-bold text-slate-800">
                    {mov.producto}
                  </td>
                  <td className="py-3 font-mono text-slate-400 text-[11px]">
                    {mov.lote}
                  </td>
                  <td
                    className={`py-3 text-right font-bold tabular-nums ${
                      mov.cantidad.toString().startsWith("-")
                        ? "text-red-500"
                        : "text-emerald-600"
                    }`}
                  >
                    {mov.cantidad}
                  </td>
                  <td className="py-3 pl-8 text-slate-500">{mov.usuario}</td>
                  <td className="py-3 text-right pr-2 text-slate-400 tabular-nums">
                    {mov.fecha}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
