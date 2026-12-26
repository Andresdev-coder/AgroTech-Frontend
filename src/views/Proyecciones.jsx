import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Boxes,
  FileDown,
  Gauge,
  Loader2,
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

function StatCard({ title, value, icon, tone = "brand" }) {
  const tones = {
    brand: "bg-brand-50 text-brand-600",
    amber: "bg-amber-50 text-amber-600",
    red: "bg-red-50 text-red-600",
    slate: "bg-slate-50 text-slate-600",
  };

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-3 shadow-xs sm:p-4">
      <div className={`hidden h-10 w-10 shrink-0 place-items-center rounded-xl sm:grid ${tones[tone]}`}>
        {icon}
      </div>
      <div>
        <p className="text-xs font-semibold text-slate-500">
          {title}
        </p>
        <h3 className="text-xl font-extrabold text-slate-800 tracking-tight">
          {value}
        </h3>
      </div>
    </div>
  );
}

const ESTADO_STYLES = {
  "Crítico": "bg-red-50 text-red-600",
  Alerta: "bg-amber-50 text-amber-700",
  Moderado: "bg-sky-50 text-sky-700",
  Seguro: "bg-emerald-50 text-emerald-700",
};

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
      { name: "Moderado", value: buckets.Moderado, color: "#0ea5e9" },
      { name: "Seguro", value: buckets.Seguro, color: "#10b981" },
      { name: "Sin historial", value: buckets["Sin historial"], color: "#94a3b8" },
    ].filter((item) => item.value > 0);
  }, [proyecciones]);

  const topRiskProducts = useMemo(() => {
    return [...proyecciones]
      .sort((a, b) => (a.dias_cobertura ?? 1e9) - (b.dias_cobertura ?? 1e9))
      .slice(0, 5)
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
        <Loader2 className="h-10 w-10 animate-spin text-brand-600" />
        <p className="text-sm font-semibold text-slate-500 animate-pulse">
          Cargando proyecciones comerciales...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800">
            Proyecciones
          </h1>
          <p className="text-sm text-slate-500">
            Demanda estimada con las ventas de los últimos 90 días. Con poco historial, es solo orientativa.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleExportExcel}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-slate-700 shadow-xs transition hover:bg-slate-50"
        >
          <FileDown className="h-4 w-4" />
          Excel
        </button>
        <button
          type="button"
          onClick={handleExportPdf}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-slate-700 shadow-xs transition hover:bg-slate-50"
        >
          <FileDown className="h-4 w-4" />
          PDF
        </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          title="Productos evaluados"
          value={resumen.productos_evaluados}
          icon={<Boxes className="h-5 w-5" />}
          tone="slate"
        />
        <StatCard
          title="Stock total"
          value={resumen.stock_total}
          icon={<Gauge className="h-5 w-5" />}
          tone="brand"
        />
        <StatCard
          title="Demanda 30 días"
          value={resumen.demanda_estimada_30_dias}
          icon={<ArrowUpRight className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          title="En riesgo"
          value={resumen.productos_en_riesgo}
          icon={<AlertTriangle className="h-5 w-5" />}
          tone="red"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="bg-white rounded-2xl border border-slate-100 shadow-xs p-4">
          <div>
            <h2 className="text-sm font-bold text-slate-800">
              Estado de cobertura
            </h2>
          </div>

          <div className="mt-2 h-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={estadoChartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  stroke="none"
                  innerRadius={42}
                  outerRadius={62}
                  paddingAngle={estadoChartData.length > 1 ? 3 : 0}
                  isAnimationActive={false}
                >
                  {estadoChartData.map((entry, index) => (
                    <Cell key={`estado-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend formatter={(value) => <span className="text-sm text-slate-600">{value}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-slate-100 shadow-xs p-4">
          <div>
            <h2 className="text-sm font-bold text-slate-800">
              Stock frente a la demanda de 30 días
            </h2>
          </div>

          <div className="mt-2 h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topRiskProducts} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }} barGap={2}>
                <CartesianGrid horizontal={false} stroke="var(--chart-grid)" />
                <XAxis type="number" tick={{ fontSize: 12, fill: "var(--chart-text)" }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 12, fill: "var(--chart-text)" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: "var(--chart-surface)", borderColor: "var(--chart-grid)", borderRadius: 12 }} cursor={{ fill: "var(--chart-grid)", opacity: 0.4 }} />
                <Legend formatter={(value) => <span className="text-sm text-slate-600">{value}</span>} />
                <Bar dataKey="stock" fill="var(--chart-brand)" radius={[0, 4, 4, 0]} maxBarSize={18} name="Stock" isAnimationActive={false} />
                <Bar dataKey="demanda" fill="#f59e0b" radius={[0, 4, 4, 0]} maxBarSize={18} name="Demanda 30 días" isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xs">
        <h2 className="px-4 pt-4 text-sm font-bold text-slate-800">Proyección por producto</h2>
        {proyecciones.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-slate-500">
            No hay datos suficientes para proyectar inventario.
          </p>
        ) : (
          <table className="mt-2 w-full text-left text-sm">
            <thead className="border-b border-slate-100 text-xs text-slate-500">
              <tr>
                <th className="px-4 py-2 font-semibold">Producto</th>
                <th className="hidden px-4 py-2 text-right font-semibold sm:table-cell">Stock</th>
                <th className="hidden px-4 py-2 text-right font-semibold md:table-cell">Vendido 30 días</th>
                <th className="hidden px-4 py-2 text-right font-semibold md:table-cell">Estimado 30 días</th>
                <th className="hidden px-4 py-2 text-right font-semibold lg:table-cell">Estimado 90 días</th>
                <th className="px-2 py-2 font-semibold sm:px-4">Alcanza para</th>
                <th className="px-4 py-2 text-right font-semibold">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {proyecciones.map((item) => (
                <tr key={item.id_producto} className="text-slate-600">
                  <td className="px-4 py-2">
                    <span className="block font-bold text-slate-800">{item.producto}</span>
                    <span className="text-xs text-slate-500">
                      {item.categoria}
                      <span className="sm:hidden"> · stock {item.stock_actual}</span>
                    </span>
                  </td>
                  <td className="hidden px-4 py-2 text-right font-bold tabular-nums text-slate-800 sm:table-cell">{item.stock_actual}</td>
                  <td className="hidden px-4 py-2 text-right tabular-nums md:table-cell">{item.vendido_30_dias}</td>
                  <td className="hidden px-4 py-2 text-right tabular-nums md:table-cell">{item.proyeccion_30_dias}</td>
                  <td className="hidden px-4 py-2 text-right tabular-nums lg:table-cell">{item.proyeccion_90_dias}</td>
                  <td className="px-2 py-2.5 tabular-nums sm:px-4">
                    {item.dias_cobertura ? `${item.dias_cobertura} días` : "Sin ventas"}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${ESTADO_STYLES[item.estado] || "bg-slate-100 text-slate-600"}`}>
                      {item.estado}
                    </span>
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
