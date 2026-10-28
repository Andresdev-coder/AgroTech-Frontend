import { useEffect, useMemo, useState } from "react";
import { Bell, Filter, Loader2, FileDown, Search, RefreshCcw } from "lucide-react";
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
        <Loader2 className="h-10 w-10 animate-spin text-teal-600" />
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
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm font-medium text-slate-700 outline-none transition focus:border-teal-500 focus:bg-white"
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
                  <div className="mt-3 flex justify-end border-t border-slate-100 pt-3">
                    <Link
                      to={`/inventario?buscar=${encodeURIComponent(alerta.producto)}`}
                      className="inline-flex items-center rounded-lg px-3 py-2 text-xs font-bold text-teal-700 transition hover:bg-teal-50"
                    >
                      Revisar en Inventario
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
      </section>
    </div>
  );
}
