import React, { useState, useEffect } from "react";
import {
  Plus,
  Search,
  Filter,
  SlidersHorizontal,
  Package,
  AlertTriangle,
  FileSpreadsheet,
  Loader2,
  X,
} from "lucide-react";
import { inventarioService } from "../services/inventarioService";

export default function Inventario() {
  const [insumos, setInsumos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategoria, setSelectedCategoria] = useState("Todos");
  const [selectedEstado, setSelectedEstado] = useState("Todos");

  // Estados para el Modal de creación
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [nuevoInsumo, setNuevoInsumo] = useState({
    nombre: "",
    categoria: "Fertilizantes",
    stock_minimo: "",
    unidad_medida: "kg",
  });

  // Cargar datos reales desde la API
  const cargarInventario = async () => {
    try {
      setLoading(true);
      const data = await inventarioService.getInsumos();
      setInsumos(data);
    } catch (error) {
      console.error("Error cargando el inventario:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarInventario();
  }, []);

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
    if (!nuevoInsumo.nombre || nuevoInsumo.stock_minimo === "") return;

    try {
      setIsSubmitting(true);
      await inventarioService.createInsumo(nuevoInsumo);

      // Resetear estado del formulario y cerrar modal
      setNuevoInsumo({
        nombre: "",
        categoria: "Fertilizantes",
        stock_minimo: "",
        unidad_medida: "kg",
      });
      setIsModalOpen(false);

      // Recargar la tabla con la nueva data integrada
      await cargarInventario();
    } catch (error) {
      console.error("Error al registrar el insumo:", error);
      alert("Hubo un error al registrar el insumo. Verifica la consola.");
    } finally {
      setIsSubmitting(false);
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

  // Métricas rápidas
  const totalInsumos = insumos.length;
  const enAlerta = insumos.filter((i) => i.estado === "Alerta").length;
  const enCritico = insumos.filter((i) => i.estado === "Crítico").length;

  return (
    <div className="space-y-6 p-6 bg-slate-50/50 min-h-screen relative">
      {/* Encabezado Principal */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">
            Inventario de Insumos
          </h1>
          <p className="text-sm text-slate-500 font-medium mt-0.5">
            Control global de existencias y niveles de reabastecimiento.
          </p>
        </div>
        <div className="flex items-center gap-2.5 self-end sm:self-auto">
          <button className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:text-slate-700 transition shadow-xs">
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            Exportar
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition shadow-sm shadow-emerald-600/20 cursor-pointer"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            Nuevo Insumo
          </button>
        </div>
      </div>

      {/* Mini KPIs de Contexto */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs flex items-center gap-4">
          <div className="h-10 w-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
            <Package className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Variedad de Ítems
            </p>
            <h3 className="text-xl font-black text-slate-800 mt-0.5">
              {totalInsumos}{" "}
              <span className="text-xs font-medium text-slate-400">
                Productos
              </span>
            </h3>
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs flex items-center gap-4">
          <div className="h-10 w-10 bg-amber-50 rounded-xl flex items-center justify-center text-amber-500">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Stock Cercano al Mínimo
            </p>
            <h3 className="text-xl font-black text-slate-800 mt-0.5">
              {enAlerta}{" "}
              <span className="text-xs font-medium text-slate-400">
                En Alerta
              </span>
            </h3>
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs flex items-center gap-4">
          <div className="h-10 w-10 bg-red-50 rounded-xl flex items-center justify-center text-red-500">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Desabastecimiento Crítico
            </p>
            <h3 className="text-xl font-black text-slate-800 mt-0.5">
              {enCritico}{" "}
              <span className="text-xs font-medium text-slate-400">
                Por Agotarse
              </span>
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
            className="w-full pl-10 pr-4 py-2 text-xs font-medium bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white text-slate-700 placeholder-slate-400 transition"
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
      <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider select-none">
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
                      <Loader2 className="h-6 w-6 text-emerald-600 animate-spin" />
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
                      <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md text-[10px] font-bold">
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
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                          insumo.estado === "Seguro"
                            ? "bg-emerald-50 text-emerald-600"
                            : insumo.estado === "Alerta"
                              ? "bg-amber-50 text-amber-500"
                              : "bg-red-50 text-red-500"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            insumo.estado === "Seguro"
                              ? "bg-emerald-500"
                              : insumo.estado === "Alerta"
                                ? "bg-amber-500"
                                : "bg-red-500"
                          }`}
                        />
                        {insumo.estado}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-center">
                      <button className="text-xs font-bold text-emerald-600 hover:text-emerald-700 hover:underline bg-transparent border-0 cursor-pointer transition">
                        Gestionar Lotes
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

      {/* MODAL INTERACTIVO: REGISTRAR NUEVO INSUMO */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Fondo traslúcido difuminado */}
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity animate-fade-in"
            onClick={() => !isSubmitting && setIsModalOpen(false)}
          />

          {/* Contenedor del Formulario */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-md w-full overflow-hidden relative z-10 animate-scale-in">
            {/* Encabezado del Modal */}
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div>
                <h2 className="text-base font-black text-slate-800 tracking-tight">
                  Registrar Insumo Agrícola
                </h2>
                <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                  Ingrese las propiedades base. El stock inicial iniciará en 0.
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                disabled={isSubmitting}
                className="p-1 rounded-lg hover:bg-slate-200/60 text-slate-400 hover:text-slate-600 transition cursor-pointer disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Formulario */}
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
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
                  className="w-full px-3.5 py-2 text-xs font-medium bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white text-slate-700 transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Categoría
                  </label>
                  <select
                    name="categoria"
                    disabled={isSubmitting}
                    value={nuevoInsumo.categoria}
                    onChange={handleInputChange}
                    className="w-full px-3.5 py-2 text-xs font-semibold bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white text-slate-600 transition"
                  >
                    <option value="Fertilizantes">Fertilizantes</option>
                    <option value="Semillas">Semillas</option>
                    <option value="Plaguicidas">Plaguicidas</option>
                    <option value="Fungicidas">Fungicidas</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Unidad de Medida
                  </label>
                  <select
                    name="unidad_medida"
                    disabled={isSubmitting}
                    value={nuevoInsumo.unidad_medida}
                    onChange={handleInputChange}
                    className="w-full px-3.5 py-2 text-xs font-semibold bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white text-slate-600 transition"
                  >
                    <option value="kg">Kilogramos (kg)</option>
                    <option value="Lts">Litros (Lts)</option>
                    <option value="Unidades">Unidades</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Stock Mínimo de Alerta
                </label>
                <input
                  type="number"
                  name="stock_minimo"
                  required
                  min="1"
                  placeholder="Ej. 50"
                  disabled={isSubmitting}
                  value={nuevoInsumo.stock_minimo}
                  onChange={handleInputChange}
                  className="w-full px-3.5 py-2 text-xs font-medium bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white text-slate-700 transition"
                />
              </div>

              {/* Acciones del Formulario */}
              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 bg-slate-100 hover:bg-slate-200/80 rounded-xl transition cursor-pointer disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition shadow-sm shadow-emerald-600/20 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Guardando...
                    </>
                  ) : (
                    "Guardar Insumo"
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
