import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Box,
  CalendarDays,
  CirclePlus,
  Layers3,
  Loader2,
  Package,
  Search,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { inventarioService } from "../services/inventarioService";
import { lotesService } from "../services/lotesService";

function StatCard({ title, value, subtitle, icon, tone = "emerald" }) {
  const tones = {
    emerald: "bg-emerald-50 text-emerald-600",
    slate: "bg-slate-50 text-slate-600",
    amber: "bg-amber-50 text-amber-600",
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-5 flex items-start gap-4">
      <div className={`grid h-12 w-12 place-items-center rounded-xl ${tones[tone]}`}>
        {icon}
      </div>
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
          {title}
        </p>
        <p className="mt-1 text-2xl font-black tracking-tight text-slate-800">
          {value}
        </p>
        <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
      </div>
    </div>
  );
}

function SectionHeader({ title, subtitle, icon }) {
  return (
    <div className="flex items-start gap-3">
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
        {icon}
      </div>
      <div>
        <h2 className="text-lg font-bold tracking-tight text-slate-800">{title}</h2>
        <p className="text-sm text-slate-500">{subtitle}</p>
      </div>
    </div>
  );
}

function FieldLabel({ children }) {
  return (
    <label className="mb-2 block text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">
      {children}
    </label>
  );
}

const initialForm = {
  codigo_lote: "",
  cantidad_inicial: "",
  fecha_vencimiento: "",
};

function formatDateInput(dateValue) {
  if (!dateValue) return "";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("es-CO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export default function Lotes() {
  const [insumos, setInsumos] = useState([]);
  const [selectedInsumoId, setSelectedInsumoId] = useState("");
  const [selectedInsumo, setSelectedInsumo] = useState(null);
  const [lotes, setLotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingLotes, setLoadingLotes] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState(initialForm);

  useEffect(() => {
    const loadInsumos = async () => {
      try {
        setLoading(true);
        const data = await inventarioService.getInsumos();
        setInsumos(data);
      } catch (error) {
        console.error(error);
        toast.error("No fue posible cargar los insumos.");
      } finally {
        setLoading(false);
      }
    };

    loadInsumos();
  }, []);

  const filteredInsumos = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return insumos;

    return insumos.filter((item) => {
      const nombre = (item.nombre || "").toLowerCase();
      const categoria = (item.categoria || "").toLowerCase();
      return (
        nombre.includes(query) ||
        categoria.includes(query) ||
        String(item.id || "").includes(query)
      );
    });
  }, [insumos, searchTerm]);

  const activeLots = useMemo(
    () => lotes.filter((lote) => Number(lote.cantidad_actual || 0) > 0),
    [lotes],
  );

  const lowStockLots = useMemo(
    () =>
      lotes.filter(
        (lote) =>
          Number(lote.cantidad_actual || 0) > 0 &&
          Number(lote.cantidad_actual || 0) <= 10,
      ),
    [lotes],
  );

  const totalStock = useMemo(
    () => lotes.reduce((acc, lote) => acc + Number(lote.cantidad_actual || 0), 0),
    [lotes],
  );

  const criticalLots = useMemo(
    () =>
      lotes.filter((lote) => Number(lote.cantidad_actual || 0) === 0),
    [lotes],
  );

  const handleSelectInsumo = async (insumo) => {
    setSelectedInsumoId(String(insumo.id));
    setSelectedInsumo(insumo);
    setForm(initialForm);
    setIsModalOpen(false);

    try {
      setLoadingLotes(true);
      const data = await lotesService.getLotesPorProducto(insumo.id);
      setLotes(data);
    } catch (error) {
      console.error(error);
      toast.error("No se pudieron cargar los lotes del producto.");
    } finally {
      setLoadingLotes(false);
    }
  };

  const handleOpenCreate = () => {
    if (!selectedInsumo) {
      toast.error("Primero selecciona un producto.");
      return;
    }

    setIsModalOpen(true);
  };

  const handleCreateLot = async (e) => {
    e.preventDefault();

    if (!selectedInsumo) {
      toast.error("Selecciona un producto antes de crear el lote.");
      return;
    }

    if (!form.codigo_lote || !form.cantidad_inicial || !form.fecha_vencimiento) {
      toast.error("Completa todos los campos del lote.");
      return;
    }

    try {
      setSaving(true);
      await lotesService.crearLote({
        codigo_lote: form.codigo_lote.trim(),
        cantidad_inicial: parseInt(form.cantidad_inicial, 10),
        fecha_vencimiento: form.fecha_vencimiento,
        id_producto: selectedInsumo.id,
      });

      toast.success("Lote registrado con éxito.");
      setForm(initialForm);

      const data = await lotesService.getLotesPorProducto(selectedInsumo.id);
      setLotes(data);
      setIsModalOpen(false);
    } catch (error) {
      const message =
        error?.response?.data?.detail ||
        error?.message ||
        "No se pudo registrar el lote.";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="h-[70vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-10 w-10 animate-spin text-emerald-600" />
        <p className="text-sm font-semibold text-slate-500 animate-pulse">
          Cargando módulo de lotes...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-700">
            <Layers3 className="h-3.5 w-3.5" />
            Gestión de lotes
          </div>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-800">
            Lotes
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-500">
            Selecciona un insumo, revisa su trazabilidad y registra nuevos lotes con el mismo estilo limpio del resto del sistema.
          </p>
        </div>

        <div className="bg-white border border-slate-200/60 px-4 py-3 rounded-xl text-xs font-semibold text-slate-600 shadow-xs flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          {selectedInsumo ? selectedInsumo.nombre : "Sin producto seleccionado"}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-4">
        <StatCard
          title="Lotes activos"
          value={activeLots.length}
          subtitle="Con stock disponible"
          icon={<Package className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          title="Stock total"
          value={totalStock}
          subtitle="Unidades acumuladas"
          icon={<Box className="h-5 w-5" />}
          tone="slate"
        />
        <StatCard
          title="Bajo stock"
          value={lowStockLots.length}
          subtitle="Requieren revisión"
          icon={<AlertTriangle className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          title="Sin stock"
          value={criticalLots.length}
          subtitle="Agotados"
          icon={<CalendarDays className="h-5 w-5" />}
          tone="slate"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[0.9fr_1.1fr]">
        <section className="bg-white rounded-2xl border border-slate-100 shadow-xs p-5">
          <SectionHeader
            title="Seleccionar producto"
            subtitle="Busca y elige el insumo al que le quieres gestionar lotes."
            icon={<Search className="h-5 w-5" />}
          />

          <div className="mt-5">
            <FieldLabel>Buscar insumo</FieldLabel>
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white"
                placeholder="Buscar por nombre, categoría o ID..."
              />
            </div>
          </div>

          <div className="mt-4 grid gap-3 max-h-[420px] overflow-y-auto pr-1">
            {filteredInsumos.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-400">
                No se encontraron insumos.
              </div>
            ) : (
              filteredInsumos.map((insumo) => {
                const isActive = String(insumo.id) === String(selectedInsumoId);

                return (
                  <button
                    key={insumo.id}
                    type="button"
                    onClick={() => handleSelectInsumo(insumo)}
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      isActive
                        ? "border-emerald-200 bg-emerald-50/70"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-black text-slate-900 truncate">
                          {insumo.nombre}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {insumo.categoria} · ID {insumo.id}
                        </p>
                      </div>
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-500">
                        {insumo.estado}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <button
            type="button"
            onClick={handleOpenCreate}
            disabled={!selectedInsumo}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm shadow-emerald-500/20 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CirclePlus className="h-4 w-4" />
            Crear lote nuevo
          </button>
        </section>

        <section className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-5">
            <SectionHeader
              title="Trazabilidad"
              subtitle="Lotes del producto seleccionado."
              icon={<Layers3 className="h-5 w-5" />}
            />

            {selectedInsumo ? (
              <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
                  Producto actual
                </p>
                <p className="mt-1 text-lg font-black text-slate-900">
                  {selectedInsumo.nombre}
                </p>
                <p className="text-sm text-slate-500">{selectedInsumo.categoria}</p>
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-400">
                Selecciona un producto para ver sus lotes.
              </div>
            )}

            <div className="mt-4 grid gap-3">
              {loadingLotes ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-400">
                  Cargando lotes...
                </div>
              ) : selectedInsumo && lotes.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-400">
                  Este producto aún no tiene lotes registrados.
                </div>
              ) : (
                lotes.map((lote) => (
                  <div
                    key={lote.id_lote}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <div>
                        <p className="text-sm font-black text-slate-900">
                          {lote.codigo_lote}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Vencimiento: {formatDateInput(lote.fecha_vencimiento)}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <span className="rounded-full bg-slate-50 px-3 py-1 text-[11px] font-bold text-slate-700">
                          Inicial: {lote.cantidad_inicial}
                        </span>
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
                          Actual: {lote.cantidad_actual}
                        </span>
                        <span className="rounded-full bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-700">
                          Ingreso: {lote.fecha_ingreso}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </div>

      {isModalOpen && selectedInsumo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <div className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-2xl font-black tracking-tight text-slate-900">
                  Crear lote
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  {selectedInsumo.nombre}
                </p>
              </div>
              <button
                type="button"
                onClick={() => !saving && setIsModalOpen(false)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cerrar
              </button>
            </div>

            <form onSubmit={handleCreateLot} className="mt-5 space-y-4">
              <div>
                <FieldLabel>Código de lote</FieldLabel>
                <input
                  type="text"
                  value={form.codigo_lote}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, codigo_lote: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white"
                  placeholder="Ej. LOT-UREA-01"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel>Cantidad inicial</FieldLabel>
                  <input
                    type="number"
                    min="1"
                    value={form.cantidad_inicial}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        cantidad_inicial: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white"
                    placeholder="Ej. 100"
                  />
                </div>

                <div>
                  <FieldLabel>Fecha de vencimiento</FieldLabel>
                  <input
                    type="date"
                    value={form.fecha_vencimiento}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        fecha_vencimiento: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Guardando...
                    </>
                  ) : (
                    <>
                      <CirclePlus className="h-4 w-4" />
                      Registrar lote
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
