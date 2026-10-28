import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Boxes,
  FileDown,
  Gauge,
  Loader2,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "react-hot-toast";
import { proyeccionesService } from "../services/proyeccionesService";
import { downloadExcelHtml, openPrintableReport } from "../utils/exportReports";

function StatCard({ title, value, subtitle, icon, tone = "emerald" }) {
  const tones = {
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    red: "bg-red-50 text-red-600",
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

function ProgressBar({ value }) {
  const width = Math.max(0, Math.min(100, value));

  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
      <div
        className="h-full rounded-full bg-emerald-500 transition-all"
        style={{ width: `${width}%` }}
      />
    </div>
  );
}

export default function Proyecciones() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const response = await proyeccionesService.getProyecciones();
        setData(response);
      } catch (error) {
        console.error(error);
        toast.error("No se pudieron cargar las proyecciones.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const resumen = data?.resumen || {
    productos_evaluados: 0,
    stock_total: 0,
    demanda_estimada_30_dias: 0,
    productos_en_riesgo: 0,
  };

  const proyecciones = useMemo(() => data?.proyecciones || [], [data?.proyecciones]);

  const maxDays = useMemo(() => {
    const values = proyecciones
      .map((item) => item.dias_cobertura)
      .filter((value) => Number.isFinite(value) && value !== null);
    return values.length ? Math.max(...values) : 0;
  }, [proyecciones]);

  const estadoChartData = useMemo(() => {
    const buckets = {
      "Crítico": 0,
      Alerta: 0,
      Moderado: 0,
      Seguro: 0,
      "Sin historial": 0,
    };

    proyecciones.forEach((item) => {
      if (buckets[item.estado] !== undefined) {
        buckets[item.estado] += 1;
      }
    });

    return [
      { name: "Crítico", value: buckets["Crítico"], color: "#ef4444" },
      { name: "Alerta", value: buckets.Alerta, color: "#f59e0b" },
      { name: "Moderado", value: buckets.Moderado, color: "#64748b" },
      { name: "Seguro", value: buckets.Seguro, color: "#10b981" },
      { name: "Sin historial", value: buckets["Sin historial"], color: "#94a3b8" },
    ].filter((item) => item.value > 0);
  }, [proyecciones]);

  const topRiskProducts = useMemo(() => {
    return [...proyecciones]
      .filter((item) => item.estado !== "Seguro")
      .slice(0, 6)
      .map((item) => ({
        name: item.producto,
        stock: item.stock_actual,
        demanda: item.proyeccion_30_dias,
      }));
  }, [proyecciones]);

  const exportRows = proyecciones.map((item) => [
    item.producto,
    item.categoria,
    item.stock_actual,
    item.vendido_30_dias,
    item.vendido_90_dias,
    item.proyeccion_30_dias,
    item.proyeccion_90_dias,
    item.dias_cobertura ?? "Sin dato",
    item.calidad_historial,
    item.dias_con_ventas_90,
    item.estado,
  ]);

  const handleExportExcel = () => {
    downloadExcelHtml({
      filename: "proyecciones-agronova.xls",
      title: "Proyecciones AgroNova",
      subtitle: "Estimaciones de referencia con ventas ponderadas de los últimos 90 días.",
      headers: [
        "Producto",
        "Categoria",
        "Stock",
        "Vendidos 30d",
        "Vendidos 90d",
        "Proyeccion 30d",
        "Proyeccion 90d",
        "Cobertura",
        "Calidad del historial",
        "Días con ventas (90d)",
        "Estado",
      ],
      rows: exportRows,
    });
  };

  const handleExportPdf = () => {
    openPrintableReport({
      title: "Proyecciones AgroNova",
      subtitle: "Estimaciones de referencia con ventas ponderadas de los últimos 90 días.",
      headers: [
        "Producto",
        "Categoria",
        "Stock",
        "Vendidos 30d",
        "Vendidos 90d",
        "Proyeccion 30d",
        "Proyeccion 90d",
        "Cobertura",
        "Calidad del historial",
        "Días con ventas (90d)",
        "Estado",
      ],
      rows: exportRows,
    });
  };

  if (loading) {
    return (
      <div className="h-[70vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-10 w-10 animate-spin text-emerald-600" />
        <p className="text-sm font-semibold text-slate-500 animate-pulse">
          Cargando proyecciones comerciales...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-700">
            <TrendingUp className="h-3.5 w-3.5" />
            Planeacion comercial
          </div>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-800">
            Proyecciones
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-500">
            Estimación de demanda y cobertura a partir de las ventas registradas para orientar reposiciones.
          </p>
        </div>

        <div className="bg-white border border-slate-200/60 px-4 py-3 rounded-xl text-xs font-semibold text-slate-600 shadow-xs flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          Promedio ponderado de 30 y 90 días
        </div>
      </div>

      <div className="rounded-2xl border border-blue-100 bg-blue-50/60 px-4 py-3 text-sm text-blue-900">
        La estimación combina el ritmo de los últimos 30 días (65%) con el de los 60 días anteriores (35%).
        Revisa los días con ventas: con poco historial, el resultado es orientativo y no contempla estacionalidad.
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleExportExcel}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-xs transition hover:bg-slate-50"
        >
          <FileDown className="h-4 w-4" />
          Excel
        </button>
        <button
          type="button"
          onClick={handleExportPdf}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-xs transition hover:bg-slate-50"
        >
          <FileDown className="h-4 w-4" />
          PDF
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-4">
        <StatCard
          title="Productos evaluados"
          value={resumen.productos_evaluados}
          subtitle="Inventario registrado"
          icon={<Boxes className="h-5 w-5" />}
          tone="slate"
        />
        <StatCard
          title="Stock total"
          value={resumen.stock_total}
          subtitle="Unidades disponibles"
          icon={<Gauge className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          title="Demanda 30 dias"
          value={resumen.demanda_estimada_30_dias}
          subtitle="Consumo estimado"
          icon={<ArrowUpRight className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          title="En riesgo"
          value={resumen.productos_en_riesgo}
          subtitle="Alertas de cobertura"
          icon={<AlertTriangle className="h-5 w-5" />}
          tone="red"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="bg-white rounded-2xl border border-slate-100 shadow-xs p-5">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-800">
              Estado de cobertura
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Distribución según cobertura estimada e historial disponible.
            </p>
          </div>

          <div className="mt-5 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={estadoChartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={92}
                  paddingAngle={3}
                >
                  {estadoChartData.map((entry, index) => (
                    <Cell key={`estado-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-slate-100 shadow-xs p-5">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-800">
              Top productos en seguimiento
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Comparación entre stock disponible y demanda estimada a 30 días.
            </p>
          </div>

          <div className="mt-5 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topRiskProducts}
                margin={{ top: 10, right: 8, left: 0, bottom: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11 }}
                  angle={-12}
                  textAnchor="end"
                  height={60}
                  interval={0}
                />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="stock" fill="#10b981" radius={[8, 8, 0, 0]} name="Stock" />
                <Bar dataKey="demanda" fill="#f59e0b" radius={[8, 8, 0, 0]} name="Demanda 30d" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[0.85fr_1.15fr]">
        <section className="bg-white rounded-2xl border border-slate-100 shadow-xs p-5">
          <h2 className="text-lg font-bold tracking-tight text-slate-800">
            Lectura ejecutiva
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Una vista rapida para detectar cuando un producto se quedara corto segun su ritmo de venta.
          </p>

          <div className="mt-5 space-y-3">
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-700">
                Cobertura mas extensa
              </p>
              <p className="mt-1 text-2xl font-black text-slate-800">
                {maxDays ? `${maxDays} dias` : "Sin datos"}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Horizonte maximo de inventario disponible.
              </p>
            </div>

            <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-700">
                Productos en seguimiento
              </p>
              <p className="mt-1 text-2xl font-black text-slate-800">
                {proyecciones.filter((item) => item.estado !== "Seguro").length}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Requieren revision de compra o reposicion.
              </p>
            </div>
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-slate-100 shadow-xs p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-slate-800">
                Proyeccion por producto
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Cobertura estimada y detalle del historial utilizado.
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-600">
              {proyecciones.length} items
            </span>
          </div>

          <div className="mt-5 space-y-3">
            {proyecciones.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-400">
                No hay datos suficientes para proyectar inventario.
              </div>
            ) : (
              proyecciones.map((item) => {
                const porcentajeCobertura =
                  maxDays && item.dias_cobertura
                    ? Math.min(100, (item.dias_cobertura / maxDays) * 100)
                    : 0;

                const severityStyle =
                  item.estado === "Crítico"
                    ? "bg-red-50 text-red-700 border-red-100"
                    : item.estado === "Alerta"
                      ? "bg-amber-50 text-amber-700 border-amber-100"
                      : item.estado === "Moderado"
                        ? "bg-slate-50 text-slate-700 border-slate-200"
                        : "bg-emerald-50 text-emerald-700 border-emerald-100";

                return (
                  <div
                    key={item.id_producto}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-black text-slate-900 truncate">
                            {item.producto}
                          </p>
                          <span
                            className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] ${severityStyle}`}
                          >
                            {item.estado}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {item.categoria} · Stock actual {item.stock_actual}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Historial {item.calidad_historial?.toLowerCase() || "sin datos"} · {item.dias_con_ventas_90} días con ventas en 90 días
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-slate-500 lg:min-w-[300px]">
                        <div className="rounded-xl bg-slate-50 px-3 py-2">
                          <span className="block text-[10px] uppercase tracking-[0.18em] text-slate-400">
                            30 dias
                          </span>
                          {item.proyeccion_30_dias}
                        </div>
                        <div className="rounded-xl bg-slate-50 px-3 py-2">
                          <span className="block text-[10px] uppercase tracking-[0.18em] text-slate-400">
                            Cobertura
                          </span>
                          {item.dias_cobertura ? `${item.dias_cobertura} dias` : "Sin consumo"}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                        <span>Disponibilidad relativa</span>
                        <span>{porcentajeCobertura.toFixed(0)}%</span>
                      </div>
                      <ProgressBar value={porcentajeCobertura} />
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-2 text-xs text-slate-500 sm:grid-cols-3">
                      <div className="rounded-xl bg-slate-50 px-3 py-2">
                        <span className="block text-[10px] uppercase tracking-[0.18em] text-slate-400">
                          Vendido 30d
                        </span>
                        {item.vendido_30_dias}
                      </div>
                      <div className="rounded-xl bg-slate-50 px-3 py-2">
                        <span className="block text-[10px] uppercase tracking-[0.18em] text-slate-400">
                          Vendido 90d
                        </span>
                        {item.vendido_90_dias}
                      </div>
                      <div className="rounded-xl bg-slate-50 px-3 py-2">
                        <span className="block text-[10px] uppercase tracking-[0.18em] text-slate-400">
                          Estimación 90d
                        </span>
                        {item.proyeccion_90_dias}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
