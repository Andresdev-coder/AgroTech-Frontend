import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bell,
  Clock3,
  Filter,
  Loader2,
  FileDown,
  Package,
  Search,
  RefreshCcw,
  ShieldAlert,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { alertasService } from "../services/alertasService";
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

function AlertBadge({ severity }) {
  const styles = {
    critica: "bg-red-50 text-red-600 border-red-100",
    alta: "bg-amber-50 text-amber-700 border-amber-100",
    media: "bg-slate-50 text-slate-600 border-slate-200",
  };

  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
        styles[severity] || styles.media
      }`}
    >
      {severity}
    </span>
  );
}

export default function Alertas() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [severityFilter, setSeverityFilter] = useState("todas");

  const loadAlertas = async (silent = false) => {
    try {
      silent ? setRefreshing(true) : setLoading(true);
      const response = await alertasService.getAlertas();
      setData(response);
    } catch (error) {
      console.error(error);
      toast.error("No se pudieron cargar las alertas.");
    } finally {
      silent ? setRefreshing(false) : setLoading(false);
    }
  };

  useEffect(() => {
    loadAlertas();
  }, []);

  const alertas = data?.alertas || [];
  const resumen = data?.resumen || {
    total: 0,
    criticas: 0,
    altas: 0,
    medias: 0,
    sin_stock: 0,
    vencidos: 0,
  };

  const filteredAlertas = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return alertas.filter((item) => {
      const matchesSearch =
        !query ||
        item.producto?.toLowerCase().includes(query) ||
        item.codigo_lote?.toLowerCase().includes(query) ||
        item.categoria?.toLowerCase().includes(query);

      const matchesSeverity =
        severityFilter === "todas" || item.severidad === severityFilter;

      return matchesSearch && matchesSeverity;
    });
  }, [alertas, searchTerm, severityFilter]);

  const exportRows = filteredAlertas.map((item) => [
    item.producto,
    item.codigo_lote,
    item.categoria,
    item.cantidad_actual,
    item.fecha_vencimiento,
    item.severidad,
    item.mensaje,
  ]);

  const handleExportExcel = () => {
    downloadExcelHtml({
      filename: "alertas-agrotech.xls",
      title: "Alertas AgroTech",
      subtitle: "Listado de alertas activas filtradas en pantalla.",
      headers: [
        "Producto",
        "Lote",
        "Categoria",
        "Stock",
        "Vence",
        "Severidad",
        "Mensaje",
      ],
      rows: exportRows,
    });
  };

  const handleExportPdf = () => {
    openPrintableReport({
      title: "Alertas AgroTech",
      subtitle: "Listado de alertas activas filtradas en pantalla.",
      headers: [
        "Producto",
        "Lote",
        "Categoria",
        "Stock",
        "Vence",
        "Severidad",
        "Mensaje",
      ],
      rows: exportRows,
    });
  };

  const alertasPorTipo = useMemo(
    () => ({
      vencido: alertas.filter((item) => item.tipo === "vencido").length,
      por_vencer: alertas.filter((item) => item.tipo === "por_vencer").length,
      bajo_stock: alertas.filter((item) => item.tipo === "bajo_stock").length,
      sin_stock: alertas.filter((item) => item.tipo === "sin_stock").length,
    }),
    [alertas],
  );

  if (loading) {
    return (
      <div className="h-[70vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-10 w-10 animate-spin text-emerald-600" />
        <p className="text-sm font-semibold text-slate-500 animate-pulse">
          Cargando alertas del sistema...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-red-700">
            <Bell className="h-3.5 w-3.5" />
            Centro de alertas
          </div>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-800">
            Alertas
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-500">
            Revisa lotes vencidos, proximos a vencer o con stock critico para actuar antes de que impacten la operacion.
          </p>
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
          <button
            type="button"
            onClick={() => loadAlertas(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            <RefreshCcw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            Actualizar
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-4">
        <StatCard
          title="Alertas totales"
          value={resumen.total}
          subtitle="Reglas activas"
          icon={<ShieldAlert className="h-5 w-5" />}
          tone="red"
        />
        <StatCard
          title="Criticas"
          value={resumen.criticas}
          subtitle="Requieren accion inmediata"
          icon={<AlertTriangle className="h-5 w-5" />}
          tone="red"
        />
        <StatCard
          title="Proximos a vencer"
          value={alertasPorTipo.por_vencer}
          subtitle="En ventana de 30 dias"
          icon={<Clock3 className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          title="Sin stock"
          value={resumen.sin_stock}
          subtitle="Lotes agotados"
          icon={<Package className="h-5 w-5" />}
          tone="slate"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="bg-white rounded-2xl border border-slate-100 shadow-xs p-5">
          <h2 className="text-lg font-bold tracking-tight text-slate-800">
            Resumen rapido
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Vista general del estado de alerta para priorizar la revision.
          </p>

          <div className="mt-5 space-y-3">
            <div className="rounded-2xl border border-red-100 bg-red-50/60 p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-red-600">
                Criticas
              </p>
              <p className="mt-1 text-2xl font-black text-slate-800">
                {resumen.criticas}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Vencidos o con inventario en cero.
              </p>
            </div>

            <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-700">
                Alta prioridad
              </p>
              <p className="mt-1 text-2xl font-black text-slate-800">
                {resumen.altas}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Lotes proximos a vencer.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">
                Media prioridad
              </p>
              <p className="mt-1 text-2xl font-black text-slate-800">
                {resumen.medias}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Lotes con stock bajo.
              </p>
            </div>
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-slate-100 shadow-xs p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-slate-800">
                Alertas activas
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {resumen.total} alertas detectadas en el inventario.
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-600">
              {filteredAlertas.length} visibles
            </span>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por producto, lote o categoria..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white"
              />
            </div>

            <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-medium text-slate-600">
              <Filter className="h-4 w-4 text-slate-400" />
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="bg-transparent outline-none"
              >
                <option value="todas">Todas</option>
                <option value="critica">Criticas</option>
                <option value="alta">Alta prioridad</option>
                <option value="media">Media prioridad</option>
              </select>
            </label>
          </div>

          <div className="mt-5 space-y-3">
            {filteredAlertas.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-400">
                No hay alertas que coincidan con los filtros.
              </div>
            ) : (
              filteredAlertas.map((alerta) => (
                <div
                  key={`${alerta.id_lote}-${alerta.tipo}`}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-black text-slate-900 truncate">
                          {alerta.producto}
                        </p>
                        <AlertBadge severity={alerta.severidad} />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {alerta.codigo_lote} · {alerta.categoria}
                      </p>
                      <p className="mt-2 text-sm text-slate-600">
                        {alerta.mensaje}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-slate-500 md:min-w-[220px]">
                      <div className="rounded-xl bg-slate-50 px-3 py-2">
                        <span className="block text-[10px] uppercase tracking-[0.18em] text-slate-400">
                          Stock
                        </span>
                        {alerta.cantidad_actual}
                      </div>
                      <div className="rounded-xl bg-slate-50 px-3 py-2">
                        <span className="block text-[10px] uppercase tracking-[0.18em] text-slate-400">
                          Vence
                        </span>
                        {alerta.fecha_vencimiento}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
