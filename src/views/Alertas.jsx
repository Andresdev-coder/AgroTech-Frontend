import { useEffect, useMemo, useState } from "react";
import { Loader2, FileDown, Search, RefreshCcw } from "lucide-react";
import { toast } from "react-hot-toast";
import { Link } from "react-router-dom";
import { alertasService } from "../services/alertasService";
import { downloadExcelHtml, openPrintableReport } from "../utils/exportReports";

const EMPTY_ALERTAS = [];

function AlertBadge({ severity }) {
  const styles = {
    critica: "bg-red-50 text-red-600 border-red-100",
    alta: "bg-amber-50 text-amber-700 border-amber-100",
    media: "bg-slate-50 text-slate-600 border-slate-200",
  };

  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-bold ${
        styles[severity] || styles.media
      }`}
    >
      {{ critica: "Crítica", alta: "Alta", media: "Media" }[severity] || severity}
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
    let active = true;
    alertasService.getAlertas()
      .then((response) => { if (active) setData(response); })
      .catch((error) => { if (active) { console.error(error); toast.error("No se pudieron cargar las alertas."); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const alertas = data?.alertas || EMPTY_ALERTAS;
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
      filename: "alertas-agronova.xls",
      title: "Alertas AgroNova",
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
      title: "Alertas AgroNova",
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

  if (loading) {
    return (
      <div className="h-[70vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-10 w-10 animate-spin text-brand-600" />
        <p className="text-sm font-semibold text-slate-500 animate-pulse">
          Cargando alertas del sistema...
        </p>
      </div>
    );
  }

  const filtros = [
    { id: "todas", label: "Todas", total: resumen.total },
    { id: "critica", label: "Críticas", total: resumen.criticas },
    { id: "alta", label: "Altas", total: resumen.altas },
    { id: "media", label: "Medias", total: resumen.medias },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800">
            Alertas
          </h1>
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
          <button
            type="button"
            onClick={() => loadAlertas(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            <RefreshCcw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            Actualizar
          </button>
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex gap-1 overflow-x-auto" role="group" aria-label="Filtrar por prioridad">
            {filtros.map((filtro) => (
              <button
                key={filtro.id}
                type="button"
                aria-pressed={severityFilter === filtro.id}
                onClick={() => setSeverityFilter(filtro.id)}
                className={`min-h-10 shrink-0 rounded-lg px-3 text-sm font-semibold transition ${
                  severityFilter === filtro.id ? "bg-brand-700 text-white" : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {filtro.label} <span className="opacity-75">{filtro.total}</span>
              </button>
            ))}
          </div>
          <div className="relative w-full lg:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar producto o lote"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm text-slate-700 outline-none transition focus:border-brand-500"
            />
          </div>
        </div>

        {filteredAlertas.length === 0 ? (
          <p className="px-4 py-12 text-center text-sm text-slate-500">
            {alertas.length ? "No hay alertas que coincidan con los filtros." : "No hay alertas. Todo está en orden."}
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filteredAlertas.map((alerta) => (
              <li key={`${alerta.id_lote}-${alerta.tipo}`}>
                <Link
                  to={`/inventario?buscar=${encodeURIComponent(alerta.producto)}`}
                  title="Revisar en Inventario"
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-2.5 transition hover:bg-slate-50 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)_5rem_6rem_5.5rem]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-800">{alerta.producto}</p>
                    <p className="truncate text-xs text-slate-500">{alerta.codigo_lote} · {alerta.categoria}</p>
                  </div>
                  <p className="order-last col-span-2 text-xs text-slate-600 md:order-none md:col-span-1 md:text-sm">
                    {alerta.mensaje}
                    <span className="block text-slate-500 md:hidden">
                      Stock {alerta.cantidad_actual} · vence {alerta.fecha_vencimiento.split("-").reverse().join("/")}
                    </span>
                  </p>
                  <p className="hidden text-right text-sm font-bold tabular-nums text-slate-800 md:block">
                    {alerta.cantidad_actual}
                    <span className="block text-xs font-normal text-slate-500">stock</span>
                  </p>
                  <p className="hidden text-right text-sm tabular-nums text-slate-600 md:block">
                    {alerta.fecha_vencimiento.split("-").reverse().join("/")}
                    <span className="block text-xs text-slate-500">vence</span>
                  </p>
                  <span className="text-right"><AlertBadge severity={alerta.severidad} /></span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
