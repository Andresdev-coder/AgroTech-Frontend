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
  CheckCircle2,
  Loader2,
  Plus,
  ShoppingBag,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Link } from "react-router-dom";
import { dashboardService } from "../services/dashboardServices";
import { climaService } from "../services/climaService";
import { getCurrentRole } from "../utils/session";

const ICON_MAP = { Boxes, Layers, AlertTriangle, DollarSign };

// A dónde lleva cada tarjeta y qué roles pueden abrirla
const KPI_LINKS = {
  "Total Insumos": { to: "/inventario", roles: ["admin", "bodeguero"] },
  "Stock Total": { to: "/inventario", roles: ["admin", "bodeguero"] },
  "Lotes Críticos": { to: "/alertas", roles: ["admin", "bodeguero"] },
  "Ventas del Mes": { to: "/ventas", roles: ["admin", "ventas"] },
};

const currency = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});
const compact = new Intl.NumberFormat("es-CO", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const formatDay = (iso, options) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("es-CO", options);

const CARD = "bg-white rounded-2xl border border-slate-100 shadow-xs p-5";

function SalesTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const { fecha, total } = payload[0].payload;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-lg">
      <p className="text-xs text-slate-500">
        {formatDay(fecha, { weekday: "long", day: "numeric", month: "long" })}
      </p>
      <p className="text-sm font-bold text-slate-800">{currency.format(total)}</p>
    </div>
  );
}

function SalesChart({ data }) {
  const total = data.reduce((sum, day) => sum + day.total, 0);

  return (
    <section className={`${CARD} flex min-w-0 flex-col lg:col-span-2`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-slate-800">Ventas de los últimos 14 días</h2>
          <p className="mt-0.5 text-xs text-slate-500">Total facturado por día, IVA incluido</p>
        </div>
        <p className="text-xl font-extrabold tracking-tight text-slate-800">{currency.format(total)}</p>
      </div>
      {total === 0 ? (
        <p className="grid flex-1 place-items-center py-16 text-sm text-slate-500">
          No hay ventas registradas en este periodo.
        </p>
      ) : (
        <div className="mt-4 h-60 w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
              <XAxis
                dataKey="fecha"
                tickFormatter={(iso) => formatDay(iso, { day: "numeric", month: "short" })}
                tick={{ fontSize: 12, fill: "var(--chart-text)" }}
                tickLine={false}
                axisLine={false}
                minTickGap={28}
              />
              <YAxis
                tickFormatter={(value) => compact.format(value)}
                tick={{ fontSize: 12, fill: "var(--chart-text)" }}
                tickLine={false}
                axisLine={false}
                width={52}
              />
              <Tooltip content={<SalesTooltip />} cursor={{ stroke: "var(--chart-text)", strokeWidth: 1 }} />
              <Area
                type="linear"
                dataKey="total"
                stroke="#0d9488"
                strokeWidth={2}
                fill="#0d9488"
                fillOpacity={0.12}
                activeDot={{ r: 5 }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [weather, setWeather] = useState(null);
  const [weatherError, setWeatherError] = useState(false);

  useEffect(() => {
    let active = true;

    climaService
      .getClima()
      .then((response) => { if (active) setWeather(response); })
      .catch(() => { if (active) setWeatherError(true); });

    dashboardService
      .getDashboardData()
      .then((response) => { if (active) setData(response); })
      .catch((err) => {
        console.error("Error conectando con la API de AgroNova:", err);
        if (active) setError("No pudimos conectar con el servidor. Revisa que esté encendido e inténtalo de nuevo.");
      })
      .finally(() => { if (active) setLoading(false); });

    return () => { active = false; };
  }, []);

  if (loading) {
    return (
      <div className="h-[70vh] w-full flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-10 w-10 text-teal-600 animate-spin" />
        <p className="text-sm font-semibold text-slate-500">Cargando el resumen...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 p-6 rounded-2xl text-center max-w-md mx-auto mt-12">
        <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-3" />
        <h1 className="text-base font-bold text-red-800">No se pudo cargar el dashboard</h1>
        <p className="text-sm text-red-700 mt-1">{error}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold text-sm rounded-xl transition"
        >
          Reintentar
        </button>
      </div>
    );
  }

  const role = getCurrentRole();
  const canSell = ["admin", "ventas"].includes(role);
  const canManageStock = ["admin", "bodeguero"].includes(role);
  const kpis = data?.kpis || [];
  const ingresos = data?.movimientos || [];
  const lotesCriticos = data?.lotes_criticos || [];
  const estado = data?.estado_lotes || {};
  const totalLotes = estado.total || 0;
  const pieData = [
    { name: "Lotes seguros", value: estado.verde || 0, color: "#10b981" },
    { name: "Próximos a vencer", value: estado.amarillo || 0, color: "#f59e0b" },
    { name: "Críticos o sin stock", value: estado.rojo || 0, color: "#ef4444" },
  ];
  const actual = weather?.actual;

  return (
    <div className="space-y-5 lg:space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 tracking-tight">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">
            Resumen de tu gestión agrícola al{" "}
            {new Date().toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>
        <div className="flex gap-2">
          {canManageStock && (
            <Link
              to="/inventario?nuevo=1"
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 transition hover:bg-slate-50 sm:flex-none"
            >
              <Plus className="h-4 w-4" />
              Nuevo insumo
            </Link>
          )}
          {canSell && (
            <Link
              to="/ventas"
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-teal-700 px-4 text-sm font-bold text-white transition hover:bg-teal-800 sm:flex-none"
            >
              <ShoppingBag className="h-4 w-4" />
              Nueva venta
            </Link>
          )}
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = ICON_MAP[kpi.icon] || Boxes;
          const link = KPI_LINKS[kpi.title];
          const isLink = link?.roles.includes(role);
          const Card = isLink ? Link : "div";
          return (
            <Card
              key={kpi.title}
              {...(isLink ? { to: link.to } : {})}
              className={`bg-white p-4 sm:p-5 rounded-2xl border border-slate-100 shadow-xs min-w-0 transition ${isLink ? "hover:border-teal-200 hover:shadow-md" : ""}`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs sm:text-sm font-bold text-slate-500">{kpi.title}</p>
                <span className={`shrink-0 rounded-xl p-2 sm:p-2.5 ${kpi.iconBg || "bg-slate-50 text-slate-600"}`}>
                  <Icon className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.2]" />
                </span>
              </div>
              <p className="mt-2 text-xl sm:text-2xl font-extrabold text-slate-800 tracking-tight">
                {kpi.title === "Ventas del Mes" ? currency.format(Number(kpi.value || 0)) : kpi.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{kpi.subtitle}</p>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3 lg:gap-6">
        <SalesChart data={data?.ventas_diarias || []} />

        <section className={`${CARD} flex flex-col`}>
          <h2 className="text-sm font-bold text-slate-800">Estado de lotes</h2>
          <p className="text-xs text-slate-500 mt-0.5">Según vencimiento y existencias</p>
          <div className="relative my-auto flex h-48 w-full shrink-0 items-center justify-center">
            {totalLotes > 0 && (
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <PieChart>
                  <Pie
                    data={pieData.filter((item) => item.value > 0)}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={totalLotes > Math.max(...pieData.map((item) => item.value)) ? 3 : 0}
                    dataKey="value"
                    stroke="none"
                    isAnimationActive={false}
                  >
                    {pieData.filter((item) => item.value > 0).map((item) => (
                      <Cell key={item.name} fill={item.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    wrapperStyle={{ zIndex: 10 }}
                    contentStyle={{ background: "var(--chart-surface)", border: "1px solid var(--chart-grid)", borderRadius: 12, fontSize: 13 }}
                    itemStyle={{ color: "var(--chart-text)" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
            <div className="pointer-events-none absolute text-center">
              <p className="text-2xl font-black text-slate-800 tracking-tight">{totalLotes}</p>
              <p className="text-xs text-slate-500">lotes</p>
            </div>
          </div>
          <ul className="space-y-2 border-t border-slate-100 pt-3">
            {pieData.map((item) => (
              <li key={item.name} className="flex items-center justify-between text-xs font-medium">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  {item.name}
                </span>
                <strong className="text-slate-800">{item.value}</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3 lg:gap-6">
        <section className={`${CARD} lg:col-span-2`}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800">
              Lotes críticos
              {estado.rojo > 0 && (
                <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">{estado.rojo}</span>
              )}
            </h2>
            {canManageStock && lotesCriticos.length > 0 && (
              <Link to="/alertas" className="py-1 text-xs font-semibold text-teal-700 hover:underline">
                Ver todos
              </Link>
            )}
          </div>
          {lotesCriticos.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-12 text-center">
              <CheckCircle2 className="h-8 w-8 text-emerald-500" />
              <p className="text-sm text-slate-500">No hay lotes vencidos ni agotados.</p>
            </div>
          ) : (
            <ul className="mt-2 divide-y divide-slate-100">
              {lotesCriticos.map((lote) => (
                <li key={lote.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-800">{lote.nombre}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {lote.id.replace("Lote: ", "")} · {lote.fecha}
                    </p>
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-lg shrink-0 ${lote.badgeStyle}`}>
                    {lote.estado}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <Link to="/clima" className={`${CARD} flex flex-col justify-between gap-4 transition hover:border-teal-200 hover:shadow-md`}>
          <div>
            <h2 className="text-sm font-bold text-slate-800">Clima en {weather?.ubicacion?.ciudad || "Yopal"}</h2>
            <div className="mt-4 flex items-center justify-between">
              <div>
                <p className="text-4xl font-black text-slate-800 tracking-tighter">
                  {actual ? `${Math.round(actual.temperatura)}°C` : "—"}
                </p>
                <p className="mt-1 text-xs text-slate-500 first-letter:uppercase">
                  {actual?.descripcion || (weatherError ? "Clima no disponible" : "Consultando clima…")}
                </p>
              </div>
              <div className="h-16 w-16 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-500">
                <CloudSun className="h-10 w-10 stroke-[1.8]" />
              </div>
            </div>
          </div>
          {weather?.recomendacion && (
            <p className="rounded-xl bg-teal-50 px-3 py-2.5 text-xs font-medium text-teal-800">{weather.recomendacion}</p>
          )}
          <dl className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center">
            {[
              { label: "Humedad", value: actual && `${actual.humedad}%`, Icon: Droplets, tone: "text-blue-500" },
              { label: "Viento", value: actual && `${Math.round(actual.viento * 3.6)} km/h`, Icon: Wind, tone: "text-slate-400" },
              { label: "Presión", value: actual && `${actual.presion} hPa`, Icon: Gauge, tone: "text-emerald-500" },
            ].map(({ label, value, Icon, tone }) => (
              <div key={label} className="flex flex-col items-center">
                <Icon className={`h-4 w-4 mb-1 ${tone}`} />
                <dd className="text-xs font-bold text-slate-700">{value || "—"}</dd>
                <dt className="text-xs text-slate-500">{label}</dt>
              </div>
            ))}
          </dl>
        </Link>
      </div>

      <section className={CARD}>
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
              <ArrowRightLeft className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-bold text-slate-800">Ingresos recientes</h2>
          </div>
          {canManageStock && (
            <Link to="/inventario" className="py-1 text-xs font-semibold text-teal-700 hover:underline">
              Ver inventario
            </Link>
          )}
        </div>
        {ingresos.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">Todavía no se han registrado lotes.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 text-xs text-slate-500">
              <tr>
                <th className="pb-2.5 font-semibold">Insumo</th>
                <th className="hidden pb-2.5 font-semibold sm:table-cell">Lote</th>
                <th className="pb-2.5 text-right font-semibold">Cantidad</th>
                <th className="pb-2.5 pl-4 text-right font-semibold">Fecha</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ingresos.map((mov) => (
                <tr key={mov.lote}>
                  <td className="py-3 font-bold text-slate-800">
                    {mov.producto}
                    <span className="block text-xs font-normal text-slate-500 sm:hidden">{mov.lote}</span>
                  </td>
                  <td className="hidden py-3 text-slate-500 sm:table-cell">{mov.lote}</td>
                  <td className="py-3 text-right font-bold tabular-nums text-emerald-600">{mov.cantidad}</td>
                  <td className="py-3 pl-4 text-right text-xs tabular-nums text-slate-500 sm:text-sm">
                    {mov.fecha.split(" ")[0]}
                    <span className="hidden sm:inline"> {mov.fecha.split(" ")[1]}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
