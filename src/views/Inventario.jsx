import { useState, useEffect } from "react";
import {
  Pencil,
  Plus,
  Search,
  Filter,
  SlidersHorizontal,
  Package,
  AlertTriangle,
  FileSpreadsheet,
  Loader2,
  X,
  ArrowDownRight, // Nuevo icono para el botón de salida
} from "lucide-react";
import { inventarioService } from "../services/inventarioService";
import { lotesService } from "../services/lotesService";
import { getCurrentRole, getStoredUser } from "../utils/session";
import { movimientosService } from "../services/movimientosService";
import { downloadExcelHtml } from "../utils/exportReports";
import { toast } from "react-hot-toast";
import { useSearchParams } from "react-router-dom";

const EMPTY_INSUMO = {
  nombre: "",
  categoria: "Fertilizantes",
  stock_minimo: "",
  unidad_medida: "kg",
};

const ESTADO_STYLES = {
  Seguro: ["bg-emerald-50 text-emerald-700", "bg-emerald-500"],
  Alerta: ["bg-amber-50 text-amber-700", "bg-amber-500"],
  "Crítico": ["bg-red-50 text-red-600", "bg-red-500"],
};

function EstadoBadge({ estado }) {
  const [badge, dot] = ESTADO_STYLES[estado] || ESTADO_STYLES["Crítico"];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {estado}
    </span>
  );
}

const EMPTY_LOTE = { codigo_lote: "", cantidad_inicial: "", fecha_vencimiento: "" };
const EMPTY_SALIDA = { id_lote: "", cantidad_retirada: "", destino: "", encargado: "" };

const formatFecha = (iso) => iso.split("-").reverse().join("/");

const focusField = (id) => setTimeout(() => document.getElementById(id)?.focus(), 50);

// Mismo criterio que el backend: el día del vencimiento ya cuenta como vencido
function isLoteVencido(lote) {
  return lote.fecha_vencimiento <= new Date().toLocaleDateString("en-CA");
}

export default function Inventario() {
  const [searchParams] = useSearchParams();
  const [insumos, setInsumos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState(() => searchParams.get("buscar") || "");
  const [selectedCategoria, setSelectedCategoria] = useState("Todos");
  const [selectedEstado, setSelectedEstado] = useState("Todos");

  // Estados para el Modal de creación
  const [isModalOpen, setIsModalOpen] = useState(() => searchParams.get("nuevo") === "1");
  const [editingId, setEditingId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [nuevoInsumo, setNuevoInsumo] = useState(EMPTY_INSUMO);

  // Estados para el Modal de Lotes
  const [isLotesModalOpen, setIsLotesModalOpen] = useState(false);
  const [productoSeleccionado, setProductoSeleccionado] = useState(null);
  const [lotes, setLotes] = useState([]);
  const [loadingLotes, setLoadingLotes] = useState(false);

  // Estado para controlar la pestaña activa de la columna izquierda (Entradas vs Salidas)
  const [activeTab, setActiveTab] = useState("entrada"); // Puede ser 'entrada', 'salida' o 'fecha'

  // Estado para el formulario de nuevo lote (Entrada)
  const [nuevoLote, setNuevoLote] = useState(EMPTY_LOTE);

  // Estado para el formulario de salida/movimiento
  const [nuevaSalida, setNuevaSalida] = useState(EMPTY_SALIDA);

  // Corrección de fecha de vencimiento (solo administrador)
  const isAdmin = getCurrentRole() === "admin";
  const [loteFecha, setLoteFecha] = useState(null);

  // Cargar datos reales desde la API
  const cargarInventario = async () => {
    try {
      const data = await inventarioService.getInsumos();
      setInsumos(data);
    } catch (error) {
      console.error("Error cargando el inventario:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await inventarioService.getInsumos();
        if (active) setInsumos(data);
      } catch (error) {
        if (active) console.error("Error cargando el inventario:", error);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const notifyInventoryUpdated = () => {
    window.dispatchEvent(new Event("agrotech:inventory-updated"));
  };

  const openCreate = () => {
    setEditingId(null);
    setNuevoInsumo(EMPTY_INSUMO);
    setIsModalOpen(true);
  };

  const openEdit = (insumo) => {
    setEditingId(insumo.id);
    setNuevoInsumo({
      nombre: insumo.nombre,
      categoria: insumo.categoria,
      stock_minimo: insumo.stock_minimo,
      unidad_medida: insumo.unidad_medida,
    });
    setIsModalOpen(true);
  };

  // Manejar cambios en los inputs del formulario
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNuevoInsumo((prev) => ({
      ...prev,
      [name]:
        name === "stock_minimo" ? (value === "" ? "" : Number(value)) : value,
    }));
  };

  // Enviar el formulario a la API (FastAPI)
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validación preventiva en el front
    if (!nuevoInsumo.nombre || nuevoInsumo.stock_minimo === "") {
      toast.error("Por favor, completa todos los campos obligatorios.");
      return;
    }

    try {
      setIsSubmitting(true);
      if (editingId) {
        await inventarioService.updateInsumo(editingId, nuevoInsumo);
      } else {
        await inventarioService.createInsumo(nuevoInsumo);
      }

      toast.success(editingId ? "Insumo actualizado." : "¡Insumo registrado con éxito!");
      setIsModalOpen(false);
      await cargarInventario();
      notifyInventoryUpdated();
    } catch (error) {
      console.error("Error al guardar el insumo:", error);

      // 💥 NOTIFICACIÓN DE ERROR: Captura el error de FastAPI de forma limpia
      const mensajeError =
        error.response?.data?.detail || "Hubo un error al guardar el insumo.";
      toast.error(mensajeError);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Función para abrir el modal y cargar los lotes del producto seleccionado
  const handleAbrirLotes = async (producto) => {
    setProductoSeleccionado(producto);
    setIsLotesModalOpen(true);
    setLoadingLotes(true);
    setLotes([]);
    setNuevoLote(EMPTY_LOTE);
    setNuevaSalida(EMPTY_SALIDA);
    setActiveTab("entrada"); // Reiniciar siempre a la pestaña de entradas
    try {
      const data = await lotesService.getLotesPorProducto(producto.id);
      setLotes(data);
    } catch {
      toast.error("Error al cargar los lotes del producto.");
    } finally {
      setLoadingLotes(false);
    }
  };

  const abrirEntrada = (lote) => {
    const vencido = isLoteVencido(lote);
    setActiveTab("entrada");
    setNuevoLote({ ...EMPTY_LOTE, codigo_lote: vencido ? "" : lote.codigo_lote });
    focusField(vencido ? "codigo_lote_input" : "cantidad_entrada_input");
  };

  const abrirSalida = (lote) => {
    setActiveTab("salida");
    setNuevaSalida(
      isLoteVencido(lote)
        ? {
            id_lote: lote.id_lote,
            cantidad_retirada: lote.cantidad_actual,
            destino: "Descarte por vencimiento",
            encargado: getStoredUser()?.nombre || "",
          }
        : { ...EMPTY_SALIDA, id_lote: lote.id_lote },
    );
    focusField("cantidad_retirada_input");
  };

  const abrirCorregirFecha = (lote) => {
    setActiveTab("fecha");
    setLoteFecha({ id: lote.id_lote, codigo: lote.codigo_lote, actual: lote.fecha_vencimiento, fecha: lote.fecha_vencimiento });
    focusField("corregir_fecha_input");
  };

  const handleCorregirFecha = async (e) => {
    e.preventDefault();
    try {
      await lotesService.corregirVencimiento(loteFecha.id, loteFecha.fecha);
      toast.success(`Fecha del lote ${loteFecha.codigo} corregida.`);
      setActiveTab("entrada");
      setLotes(await lotesService.getLotesPorProducto(productoSeleccionado.id));
      await cargarInventario();
      notifyInventoryUpdated();
    } catch (error) {
      toast.error(error.response?.data?.detail || "No se pudo corregir la fecha.");
    }
  };

  // Si el código escrito ya existe en este insumo, la entrada suma unidades a ese lote
  const codigoLote = nuevoLote.codigo_lote.trim().toUpperCase();
  const loteExistente = lotes.find((l) => l.codigo_lote.toUpperCase() === codigoLote);
  const loteExistenteVencido = Boolean(loteExistente) && isLoteVencido(loteExistente);

  // Función para registrar un lote desde el formulario del modal
  const handleGuardarLote = async (e) => {
    e.preventDefault();

    const loteData = {
      codigo_lote: codigoLote,
      cantidad_inicial: parseInt(nuevoLote.cantidad_inicial),
      fecha_vencimiento: nuevoLote.fecha_vencimiento,
      id_producto: productoSeleccionado.id,
    };

    try {
      if (loteExistente) {
        await lotesService.agregarUnidades(loteExistente.id_lote, loteData.cantidad_inicial);
        toast.success(`Unidades agregadas al lote ${loteExistente.codigo_lote}.`);
      } else {
        await lotesService.crearLote(loteData);
        toast.success("Lote registrado con éxito.");
      }

      setNuevoLote({
        codigo_lote: "",
        cantidad_inicial: "",
        fecha_vencimiento: "",
      });

      const data = await lotesService.getLotesPorProducto(
        productoSeleccionado.id,
      );
      setLotes(data);
      await cargarInventario();
      notifyInventoryUpdated();
    } catch (error) {
      const mensajeError =
        error.response?.data?.detail || "Error al registrar la entrada.";
      toast.error(mensajeError);
    }
  };

  const handleRegistrarSalida = async (e) => {
    e.preventDefault();

    if (
      !nuevaSalida.id_lote ||
      !nuevaSalida.cantidad_retirada ||
      !nuevaSalida.destino ||
      !nuevaSalida.encargado
    ) {
      toast.error("Todos los campos son obligatorios.");
      return;
    }

    const loteSeleccionado = lotes.find(
      (l) => (l.id_lote || l.id) == nuevaSalida.id_lote,
    );

    if (
      loteSeleccionado &&
      Number(nuevaSalida.cantidad_retirada) > loteSeleccionado.cantidad_actual
    ) {
      // 👈 2. Tu validación preventiva elegante y SIN bloquear el navegador
      toast.error(
        `Stock Insuficiente: Solo quedan ${loteSeleccionado.cantidad_actual} ${productoSeleccionado.unidad_medida} disponibles.`,
      );
      return;
    }

    const salidaData = {
      id_lote: parseInt(nuevaSalida.id_lote),
      cantidad_retirada: parseInt(nuevaSalida.cantidad_retirada),
      destino: nuevaSalida.destino,
      encargado: nuevaSalida.encargado,
    };

    try {
      setLoadingLotes(true);
      await movimientosService.registrarSalida(salidaData);

      // 👈 3. Notificación de éxito verde y limpia
      toast.success("Salida registrada y stock actualizado con éxito.");

      setNuevaSalida({
        id_lote: "",
        cantidad_retirada: "",
        destino: "",
        encargado: "",
      });

      const data = await lotesService.getLotesPorProducto(
        productoSeleccionado.id,
      );
      setLotes(data);
      await cargarInventario();
      notifyInventoryUpdated();
    } catch (error) {
      const mensajeError =
        error.response?.data?.detail ||
        "Error al procesar la salida del insumo.";
      toast.error(mensajeError);
    } finally {
      setLoadingLotes(false);
    }
  };

  // Filtrado dinámico en tiempo real
  const insumosFiltrados = insumos.filter((insumo) => {
    const cumpleBusqueda =
      insumo.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      insumo.id.toString().includes(searchTerm);
    const cumpleCategoria =
      selectedCategoria === "Todos" || insumo.categoria === selectedCategoria;
    const cumpleEstado =
      selectedEstado === "Todos" || insumo.estado === selectedEstado;

    return cumpleBusqueda && cumpleCategoria && cumpleEstado;
  });

  const handleExport = () => {
    if (!insumosFiltrados.length) {
      toast.error("No hay insumos para exportar.");
      return;
    }

    downloadExcelHtml({
      filename: "inventario-agronova.xls",
      title: "Inventario AgroNova",
      subtitle: "Insumos según los filtros aplicados en pantalla.",
      headers: ["ID", "Producto", "Categoría", "Stock mínimo", "Stock actual", "Unidad", "Estado"],
      rows: insumosFiltrados.map((insumo) => [
        insumo.id, insumo.nombre, insumo.categoria, insumo.stock_minimo,
        insumo.stock_actual, insumo.unidad_medida, insumo.estado,
      ]),
    });
  };

  const totalInsumos = insumos.length;
  const enAlerta = insumos.filter((i) => i.estado === "Alerta").length;
  const enCritico = insumos.filter((i) => i.estado === "Crítico").length;

  return (
    <div className="space-y-4">
      {/* Encabezado Principal */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">
            Inventario de Insumos
          </h1>
          <p className="text-sm text-slate-500 font-medium mt-0.5">
            Consulta existencias y gestiona entradas, salidas y lotes desde cada insumo.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button type="button" onClick={handleExport} className="flex min-h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap px-4 text-sm sm:flex-none font-bold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:text-slate-700 transition shadow-xs">
            <FileSpreadsheet className="h-4 w-4 text-brand-600" />
            Exportar
          </button>
          <button
            onClick={openCreate}
            className="flex min-h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap px-4 text-sm font-bold text-white bg-brand-700 hover:bg-brand-800 rounded-xl transition sm:flex-none"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            Nuevo insumo
          </button>
        </div>
      </div>

      {/* Mini KPIs */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-100 shadow-xs flex items-center gap-4">
          <div className="h-10 w-10 bg-brand-50 rounded-xl hidden sm:flex items-center justify-center text-brand-600">
            <Package className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Insumos
            </p>
            <h3 className="text-xl font-black text-slate-800 mt-0.5">
              {totalInsumos}
            </h3>
          </div>
        </div>
        <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-100 shadow-xs flex items-center gap-4">
          <div className="h-10 w-10 bg-amber-50 rounded-xl hidden sm:flex items-center justify-center text-amber-500">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Stock bajo
            </p>
            <h3 className="text-xl font-black text-slate-800 mt-0.5">
              {enAlerta}
            </h3>
          </div>
        </div>
        <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-100 shadow-xs flex items-center gap-4">
          <div className="h-10 w-10 bg-red-50 rounded-xl hidden sm:flex items-center justify-center text-red-500">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Agotados
            </p>
            <h3 className="text-xl font-black text-slate-800 mt-0.5">
              {enCritico}
            </h3>
          </div>
        </div>
      </div>

      {/* Barra de Herramientas */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs flex flex-col lg:flex-row gap-3 items-center justify-between">
        <div className="relative w-full lg:max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nombre o ID de insumo..."
            className="w-full pl-10 pr-4 py-2 text-xs font-medium bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-brand-500 focus:bg-white text-slate-700 placeholder-slate-400 transition"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto justify-end">
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-100 px-3 py-1.5 rounded-xl w-full sm:w-auto">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            <select
              className="bg-transparent text-xs font-semibold text-slate-600 focus:outline-none w-full"
              value={selectedCategoria}
              onChange={(e) => setSelectedCategoria(e.target.value)}
            >
              <option value="Todos">Todas las Categorías</option>
              <option value="Fertilizantes">Fertilizantes</option>
              <option value="Semillas">Semillas</option>
              <option value="Plaguicidas">Plaguicidas</option>
              <option value="Fungicidas">Fungicidas</option>
            </select>
          </div>

          <div className="flex items-center gap-2 bg-slate-50 border border-slate-100 px-3 py-1.5 rounded-xl w-full sm:w-auto">
            <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
            <select
              className="bg-transparent text-xs font-semibold text-slate-600 focus:outline-none w-full"
              value={selectedEstado}
              onChange={(e) => setSelectedEstado(e.target.value)}
            >
              <option value="Todos">Todos los Estados</option>
              <option value="Seguro">Estado: Seguro</option>
              <option value="Alerta">Estado: Alerta</option>
              <option value="Crítico">Estado: Crítico</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabla de Insumos */}
      <ul className="space-y-3 md:hidden">
        {insumosFiltrados.map((insumo) => (
          <li key={insumo.id} className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold text-slate-800">{insumo.nombre}</p>
                <p className="mt-0.5 text-xs text-slate-500">{insumo.categoria}</p>
              </div>
              <EstadoBadge estado={insumo.estado} />
            </div>
            <p className="mt-3 text-sm text-slate-500">
              <strong className="text-xl text-slate-800">{insumo.stock_actual?.toLocaleString()}</strong>{" "}
              {insumo.unidad_medida} · mínimo {insumo.stock_minimo}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => openEdit(insumo)} className="min-h-11 rounded-xl border border-slate-200 text-sm font-bold text-slate-600">
                Editar
              </button>
              <button type="button" onClick={() => handleAbrirLotes(insumo)} className="min-h-11 rounded-xl bg-brand-50 text-sm font-bold text-brand-700">
                Gestionar lotes
              </button>
            </div>
          </li>
        ))}
        {!insumosFiltrados.length && (
          <li className="py-10 text-center text-sm text-slate-500">
            {loading ? "Cargando inventario..." : "No hay insumos que coincidan con los filtros."}
          </li>
        )}
      </ul>

      <div className="hidden bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-100 text-xs font-bold text-slate-400 uppercase tracking-wider select-none">
                <th className="py-3.5 px-5">ID</th>
                <th className="py-3.5 px-5">Producto / Insumo</th>
                <th className="py-3.5 px-5">Categoría</th>
                <th className="py-3.5 px-5">Stock Mínimo</th>
                <th className="py-3.5 px-5 text-right">Stock Actual</th>
                <th className="py-3.5 px-5 text-center">Estado</th>
                <th className="py-3.5 px-5 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-xs font-medium text-slate-600">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Loader2 className="h-6 w-6 text-brand-600 animate-spin" />
                      <span className="text-xs font-semibold tracking-wide text-slate-500">
                        Consultando inventario real...
                      </span>
                    </div>
                  </td>
                </tr>
              ) : insumosFiltrados.length > 0 ? (
                insumosFiltrados.map((insumo) => (
                  <tr
                    key={insumo.id}
                    className="hover:bg-slate-50/40 transition"
                  >
                    <td className="py-3.5 px-5 font-bold text-slate-400">
                      #{insumo.id.toString().padStart(3, "0")}
                    </td>
                    <td className="py-3.5 px-5 font-bold text-slate-800">
                      {insumo.nombre}
                    </td>
                    <td className="py-3.5 px-5">
                      <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md text-xs font-bold">
                        {insumo.categoria}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 font-semibold text-slate-400">
                      {insumo.stock_minimo} {insumo.unidad_medida}
                    </td>
                    <td className="py-3.5 px-5 font-bold text-right text-slate-800">
                      {insumo.stock_actual?.toLocaleString()}{" "}
                      {insumo.unidad_medida}
                    </td>
                    <td className="py-3.5 px-5 text-center">
                      <EstadoBadge estado={insumo.estado} />
                    </td>
                    <td className="whitespace-nowrap py-3.5 px-5 text-center">
                      <button
                        type="button"
                        onClick={() => openEdit(insumo)}
                        aria-label={`Editar ${insumo.nombre}`}
                        className="mr-1 rounded-lg px-2 py-1.5 text-xs font-bold text-slate-600 transition hover:bg-slate-100"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAbrirLotes(insumo)}
                        className="text-xs font-bold text-brand-600 hover:text-brand-700 hover:underline bg-transparent border-0 cursor-pointer transition"
                      >
                        Gestionar lotes
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan="7"
                    className="py-10 text-center text-slate-400 font-medium"
                  >
                    No se encontraron insumos que coincidan con los filtros
                    aplicados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: REGISTRAR NUEVO INSUMO */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
            onClick={() => !isSubmitting && setIsModalOpen(false)}
          />
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-md w-full overflow-hidden relative z-10 animate-scale-in">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div>
                <h2 className="text-base font-black text-slate-800 tracking-tight">
                  {editingId ? "Editar insumo" : "Registrar insumo agrícola"}
                </h2>
                <p className="text-xs text-slate-400 font-medium mt-0.5">
                  {editingId
                    ? "Las existencias se cambian desde Gestionar lotes."
                    : "El stock empieza en 0; luego agrega lotes."}
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                disabled={isSubmitting}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition cursor-pointer disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Nombre del Producto
                </label>
                <input
                  type="text"
                  name="nombre"
                  required
                  placeholder="Ej. Fertilizante NPK Triple 15"
                  disabled={isSubmitting}
                  value={nuevoInsumo.nombre}
                  onChange={handleInputChange}
                  className="w-full px-3.5 py-2 text-xs font-medium bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-brand-500 focus:bg-white text-slate-700 transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Categoría
                  </label>
                  <select
                    name="categoria"
                    disabled={isSubmitting}
                    value={nuevoInsumo.categoria}
                    onChange={handleInputChange}
                    className="w-full px-3.5 py-2 text-xs font-semibold bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-brand-500 focus:bg-white text-slate-600 transition"
                  >
                    <option value="Fertilizantes">Fertilizantes</option>
                    <option value="Semillas">Semillas</option>
                    <option value="Plaguicidas">Plaguicidas</option>
                    <option value="Fungicidas">Fungicidas</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Unidad de Medida
                  </label>
                  <select
                    name="unidad_medida"
                    disabled={isSubmitting}
                    value={nuevoInsumo.unidad_medida}
                    onChange={handleInputChange}
                    className="w-full px-3.5 py-2 text-xs font-semibold bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-brand-500 focus:bg-white text-slate-600 transition"
                  >
                    <option value="kg">Kilogramos (kg)</option>
                    <option value="Lts">Litros (Lts)</option>
                    <option value="Unidades">Unidades</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Stock Mínimo de Alerta
                </label>
                <input
                  type="number"
                  name="stock_minimo"
                  required
                  min="0"
                  step="any"
                  placeholder="Ej. 50"
                  disabled={isSubmitting}
                  value={nuevoInsumo.stock_minimo}
                  onChange={handleInputChange}
                  className="w-full px-3.5 py-2 text-xs font-medium bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-brand-500 focus:bg-white text-slate-700 transition"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 bg-slate-100 hover:bg-slate-100 rounded-xl transition cursor-pointer disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 rounded-xl transition shadow-sm shadow-brand-600/20 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Guardando...
                    </>
                  ) : (
                    editingId ? "Guardar cambios" : "Guardar insumo"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL INTERACTIVO: GESTIÓN DE LOTES (CON ENTRADAS Y SALIDAS) */}
      {/* ============================================================ */}
      {isLotesModalOpen && productoSeleccionado && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
            onClick={() => !loadingLotes && setIsLotesModalOpen(false)}
          />

          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl max-w-4xl w-full max-h-[85vh] flex flex-col relative z-10 overflow-hidden animate-scale-in">
            {/* Cabecera del Modal */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div>
                <h2 className="text-base font-black text-slate-800 tracking-tight">
                  Trazabilidad de Lotes: {productoSeleccionado.nombre}
                </h2>
                <p className="text-xs text-slate-400 font-medium mt-0.5">
                  Categoría: {productoSeleccionado.categoria} | Unidad:{" "}
                  {productoSeleccionado.unidad_medida}
                </p>
              </div>
              <button
                onClick={() => setIsLotesModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Contenido en Rejilla */}
            <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-5 gap-6">
              {/* Columna Izquierda Dinámica: Formulario de Entrada o Salida */}
              <div className="md:col-span-2 bg-slate-50/75 border border-slate-100 p-4 rounded-xl h-fit flex flex-col">
                {/* Selector de Pestañas (Tabs) con estética de AgroTech */}
                <div className="flex bg-slate-100 p-1 rounded-xl mb-4 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setActiveTab("entrada")}
                    className={`flex-1 py-1.5 rounded-lg transition-all text-center cursor-pointer ${
                      activeTab === "entrada"
                        ? "bg-white text-brand-600 shadow-xs"
                        : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    + Entrada
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("salida")}
                    className={`flex-1 py-1.5 rounded-lg transition-all text-center cursor-pointer ${
                      activeTab === "salida"
                        ? "bg-white text-amber-600 shadow-xs"
                        : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    - Registrar Salida
                  </button>
                </div>

                {/* PESTAÑA A: FORMULARIO DE NUEVA ENTRADA */}
                {activeTab === "entrada" && (
                  <>
                    <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3 select-none">
                      {loteExistente ? "Agregar unidades al lote" : "Registrar nueva entrada"}
                    </h3>
                    <form onSubmit={handleGuardarLote} className="space-y-3.5">
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Código de Lote
                        </label>
                        <input
                          type="text"
                          required
                          id="codigo_lote_input"
                          placeholder="Ej. LOT-NPK-01"
                          className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-brand-500 text-slate-700 placeholder-slate-400 transition"
                          value={nuevoLote.codigo_lote}
                          onChange={(e) =>
                            setNuevoLote({
                              ...nuevoLote,
                              codigo_lote: e.target.value.toUpperCase(),
                            })
                          }
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                          {loteExistente ? "Cantidad que llegó" : "Cantidad inicial"} ({productoSeleccionado.unidad_medida})
                        </label>
                        <input
                          id="cantidad_entrada_input"
                          type="number"
                          required
                          min="1"
                          placeholder="Ej. 120"
                          className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-brand-500 text-slate-700 placeholder-slate-400 transition"
                          value={nuevoLote.cantidad_inicial}
                          onChange={(e) =>
                            setNuevoLote({
                              ...nuevoLote,
                              cantidad_inicial: e.target.value,
                            })
                          }
                        />
                      </div>

                      {!loteExistente && <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Fecha de Vencimiento
                        </label>
                        <input
                          type="date"
                          required
                          className="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-brand-500 text-slate-600 transition"
                          value={nuevoLote.fecha_vencimiento}
                          onChange={(e) =>
                            setNuevoLote({
                              ...nuevoLote,
                              fecha_vencimiento: e.target.value,
                            })
                          }
                        />
                      </div>}

                      {loteExistente && (
                        <p className={`text-xs ${loteExistenteVencido ? "text-red-600" : "text-slate-500"}`}>
                          {loteExistenteVencido
                            ? "Este lote está vencido. Registra lo que llegó con otro código."
                            : `Quedan ${loteExistente.cantidad_actual} y vence el ${loteExistente.fecha_vencimiento.split("-").reverse().join("/")}. Si lo que llegó vence otro día, usa un código nuevo.`}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={loteExistenteVencido}
                        className="w-full py-2 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 rounded-lg transition shadow-xs text-center disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {loteExistente ? "+ Agregar unidades" : "+ Registrar entrada"}
                      </button>
                    </form>
                  </>
                )}

                {/* CORREGIR FECHA DE VENCIMIENTO */}
                {activeTab === "fecha" && loteFecha && (
                  <form onSubmit={handleCorregirFecha} className="space-y-3.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Corregir fecha del lote {loteFecha.codigo}
                    </h3>
                    <div>
                      <label htmlFor="corregir_fecha_input" className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-400">
                        Fecha de vencimiento
                      </label>
                      <input
                        id="corregir_fecha_input"
                        type="date"
                        required
                        value={loteFecha.fecha}
                        onChange={(e) => setLoteFecha({ ...loteFecha, fecha: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition focus:border-brand-500 focus:outline-none"
                      />
                    </div>
                    <p className="text-xs text-slate-500">
                      Fecha registrada: {formatFecha(loteFecha.actual)}. Úsalo solo si se digitó mal; escribe la que aparece en el empaque.
                    </p>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => setActiveTab("entrada")} className="flex-1 rounded-lg border border-slate-200 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-100">
                        Cancelar
                      </button>
                      <button type="submit" disabled={loteFecha.fecha === loteFecha.actual} className="flex-1 rounded-lg bg-brand-600 py-2 text-xs font-bold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50">
                        Guardar fecha
                      </button>
                    </div>
                  </form>
                )}

                {/* PESTAÑA B: FORMULARIO DE CONSUMO/SALIDA */}
                {activeTab === "salida" && (
                  <>
                    <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3 select-none">
                      Registrar Consumo de Bodega
                    </h3>
                    <form
                      onSubmit={handleRegistrarSalida}
                      className="space-y-3.5"
                    >
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Seleccionar Lote de Origen
                        </label>
                        <select
                          required
                          value={nuevaSalida.id_lote}
                          onChange={(e) =>
                            setNuevaSalida({
                              ...nuevaSalida,
                              id_lote: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-amber-500 text-slate-600 transition"
                        >
                          <option value="">-- Elige un lote activo --</option>
                          {lotes
                            .filter((l) => l.cantidad_actual > 0) // Solo mostrar lotes con stock
                            .map((l) => (
                              <option
                                key={l.id_lote || l.id}
                                value={l.id_lote || l.id}
                              >
                                {l.codigo_lote} ({l.cantidad_actual}{" "}
                                {productoSeleccionado.unidad_medida} disp.)
                              </option>
                            ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Cantidad a Retirar (
                          {productoSeleccionado.unidad_medida})
                        </label>
                        <input
                          id="cantidad_retirada_input"
                          type="number"
                          required
                          min="1"
                          placeholder="Ej. 10"
                          className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-amber-500 text-slate-700 placeholder-slate-400 transition"
                          value={nuevaSalida.cantidad_retirada}
                          onChange={(e) =>
                            setNuevaSalida({
                              ...nuevaSalida,
                              cantidad_retirada: e.target.value,
                            })
                          }
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Destino / Uso del Insumo
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Ej. Lote Sur - Cultivo Maíz"
                          className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-amber-500 text-slate-700 placeholder-slate-400 transition"
                          value={nuevaSalida.destino}
                          onChange={(e) =>
                            setNuevaSalida({
                              ...nuevaSalida,
                              destino: e.target.value,
                            })
                          }
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Responsable / Operario
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Nombre del encargado"
                          className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-amber-500 text-slate-700 placeholder-slate-400 transition"
                          value={nuevaSalida.encargado}
                          onChange={(e) =>
                            setNuevaSalida({
                              ...nuevaSalida,
                              encargado: e.target.value,
                            })
                          }
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full py-2 text-xs font-bold text-white bg-amber-500 hover:bg-amber-600 rounded-lg transition shadow-xs cursor-pointer text-center uppercase tracking-wider"
                      >
                        Confirmar salida
                      </button>
                    </form>
                  </>
                )}
              </div>

              {/* Columna Derecha: Lotes en Existencia */}
              <div className="md:col-span-3 flex flex-col">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3 select-none">
                  Lotes en Existencia
                </h3>

                {loadingLotes ? (
                  <div className="flex flex-col items-center justify-center py-12 gap-2 text-slate-400">
                    <Loader2 className="h-5 w-5 text-brand-600 animate-spin" />
                    <span className="text-xs font-medium">
                      Cargando trazabilidad...
                    </span>
                  </div>
                ) : lotes.length === 0 ? (
                  <div className="text-center py-12 border border-dashed border-slate-200 rounded-xl bg-slate-100">
                    <p className="text-xs text-slate-400 font-medium italic">
                      No hay lotes activos ni registrados para este insumo.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100 md:max-h-[50vh] md:overflow-y-auto">
                    {lotes.map((lote) => {
                      const vencido = isLoteVencido(lote);
                      return (
                        <li key={lote.id_lote} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2.5">
                          <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-slate-800">
                              {lote.codigo_lote}
                              {vencido && (
                                <span className="rounded-md bg-red-50 px-2 py-0.5 text-xs font-bold text-red-600">Vencido</span>
                              )}
                              {lote.cantidad_actual === 0 && (
                                <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700">Agotado</span>
                              )}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              Quedan <strong className="text-slate-800">{lote.cantidad_actual.toLocaleString("es-CO")}</strong> de{" "}
                              {lote.cantidad_inicial.toLocaleString("es-CO")} {productoSeleccionado.unidad_medida}
                            </p>
                            <p className="flex items-center text-xs text-slate-500">
                              Vence el {formatFecha(lote.fecha_vencimiento)}
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => abrirCorregirFecha(lote)}
                                  aria-label={`Corregir fecha del lote ${lote.codigo_lote}`}
                                  title="Corregir fecha"
                                  className="ml-1 grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-brand-600"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </p>
                          </div>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => abrirEntrada(lote)}
                              className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-bold text-brand-600 transition hover:bg-brand-50"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              {vencido ? "Nuevo lote" : "Agregar"}
                            </button>
                            {lote.cantidad_actual > 0 && (
                              <button
                                type="button"
                                onClick={() => abrirSalida(lote)}
                                className={`inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-bold transition ${
                                  vencido ? "text-red-600 hover:bg-red-50" : "text-amber-700 hover:bg-amber-50"
                                }`}
                              >
                                <ArrowDownRight className="h-3.5 w-3.5" />
                                {vencido ? "Dar de baja" : "Retirar"}
                              </button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
