import { useEffect, useMemo, useState } from "react";
import {
  ArrowRightLeft,
  Download,
  Loader2,
  Package,
  Plus,
  ReceiptText,
  Search,
  ShoppingBag,
  Trash2,
  Wallet,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { inventarioService } from "../services/inventarioService";
import { lotesService } from "../services/lotesService";
import { ventasService } from "../services/ventasService";

const money = new Intl.NumberFormat("es-CO", {
  maximumFractionDigits: 2,
});

const initialLine = { cantidad: "", precio_unitario: "" };

function formatCurrency(value) {
  return `$${money.format(Number(value || 0))}`;
}

function getSubtotal(item) {
  return Number(item.cantidad) * Number(item.precio_unitario);
}

function MetricCard({ icon, title, value, tone = "emerald" }) {
  const tones = {
    emerald: "bg-emerald-50 text-emerald-600",
    slate: "bg-slate-50 text-slate-600",
    amber: "bg-amber-50 text-amber-600",
  };

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex items-start gap-4">
      <div className={`grid h-12 w-12 place-items-center rounded-xl ${tones[tone]}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
          {title}
        </p>
        <p className="mt-1 text-2xl font-black tracking-tight text-slate-800 truncate">
          {value}
        </p>
      </div>
    </div>
  );
}

function SectionHeader({ icon, title, subtitle, action = null }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
          {icon}
        </div>
        <div>
          <h3 className="text-lg font-bold text-slate-800 tracking-tight">{title}</h3>
          <p className="text-sm text-slate-500">{subtitle}</p>
        </div>
      </div>
      {action}
    </div>
  );
}

function SmallPill({ label, tone = "slate" }) {
  const tones = {
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-100",
    slate: "bg-slate-50 text-slate-700 border-slate-200",
    amber: "bg-amber-50 text-amber-700 border-amber-100",
  };

  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-bold ${tones[tone]}`}>
      {label}
    </span>
  );
}

function FieldLabel({ children }) {
  return (
    <label className="mb-2 block text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">
      {children}
    </label>
  );
}

export default function Ventas() {
  const [insumos, setInsumos] = useState([]);
  const [lotes, setLotes] = useState([]);
  const [ventas, setVentas] = useState([]);
  const [cart, setCart] = useState([]);
  const [lastFactura, setLastFactura] = useState(null);
  const [invoiceSnapshot, setInvoiceSnapshot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingLotes, setLoadingLotes] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedInsumoId, setSelectedInsumoId] = useState("");
  const [selectedLoteId, setSelectedLoteId] = useState("");
  const [line, setLine] = useState(initialLine);
  const [cartSearch, setCartSearch] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [lotSearch, setLotSearch] = useState("");
  const [discountPercent, setDiscountPercent] = useState("0");
  const [taxPercent, setTaxPercent] = useState("19");
  const [clienteNombre, setClienteNombre] = useState("");
  const [clienteNit, setClienteNit] = useState("");

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [insumosData, ventasData] = await Promise.all([
          inventarioService.getInsumos(),
          ventasService.getVentas(),
        ]);
        setInsumos(insumosData);
        setVentas(ventasData);
      } catch (error) {
        console.error(error);
        toast.error("No fue posible cargar el modulo de ventas.");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const selectedInsumo = useMemo(
    () => insumos.find((item) => String(item.id) === String(selectedInsumoId)),
    [insumos, selectedInsumoId],
  );

  const selectedLote = useMemo(
    () =>
      lotes.find(
        (item) => String(item.id_lote || item.id) === String(selectedLoteId),
      ),
    [lotes, selectedLoteId],
  );

  const lotesActivos = useMemo(
    () => lotes.filter((item) => Number(item.cantidad_actual) > 0),
    [lotes],
  );

  const filteredInsumos = useMemo(() => {
    const query = productSearch.trim().toLowerCase();
    if (!query) return insumos;

    return insumos.filter((insumo) => {
      const nombre = (insumo.nombre || "").toLowerCase();
      const categoria = (insumo.categoria || "").toLowerCase();
      return (
        nombre.includes(query) ||
        categoria.includes(query) ||
        String(insumo.id || "").includes(query)
      );
    });
  }, [insumos, productSearch]);

  const filteredLotes = useMemo(() => {
    const query = lotSearch.trim().toLowerCase();
    if (!query) return lotesActivos;

    return lotesActivos.filter((lote) => {
      const codigo = (lote.codigo_lote || "").toLowerCase();
      const cantidad = String(lote.cantidad_actual || "").toLowerCase();
      return codigo.includes(query) || cantidad.includes(query);
    });
  }, [lotesActivos, lotSearch]);

  const cartTotal = useMemo(
    () => cart.reduce((acc, item) => acc + getSubtotal(item), 0),
    [cart],
  );

  const discountValue = useMemo(() => {
    const pct = Math.max(0, Number(discountPercent || 0));
    return (cartTotal * pct) / 100;
  }, [cartTotal, discountPercent]);

  const taxableBase = useMemo(
    () => Math.max(0, cartTotal - discountValue),
    [cartTotal, discountValue],
  );

  const taxValue = useMemo(() => {
    const pct = Math.max(0, Number(taxPercent || 0));
    return (taxableBase * pct) / 100;
  }, [taxableBase, taxPercent]);

  const grandTotal = useMemo(
    () => Math.max(0, taxableBase + taxValue),
    [taxableBase, taxValue],
  );

  const totalFacturado = useMemo(
    () => ventas.reduce((acc, item) => acc + Number(item.subtotal || 0), 0),
    [ventas],
  );

  const filteredCart = useMemo(() => {
    const query = cartSearch.trim().toLowerCase();
    if (!query) return cart;

    return cart.filter((item) => {
      const producto = (item.producto || "").toLowerCase();
      const lote = (item.codigo_lote || "").toLowerCase();
      return producto.includes(query) || lote.includes(query);
    });
  }, [cart, cartSearch]);

  const invoiceNumber = lastFactura?.consecutivo
    ? lastFactura.consecutivo
    : lastFactura?.id_venta
      ? `FAC-${String(lastFactura.id_venta).padStart(5, "0")}`
      : "Pendiente";

  const reservedForLot = (loteId) =>
    cart
      .filter((item) => String(item.id_lote) === String(loteId))
      .reduce((acc, item) => acc + Number(item.cantidad), 0);

  const availableForSelectedLot = useMemo(() => {
    if (!selectedLote) return 0;
    return Number(selectedLote.cantidad_actual || 0) - reservedForLot(selectedLoteId);
  }, [selectedLote, selectedLoteId, cart]);

  const getAvailableForCartItem = (item) => {
    const totalForLot = Number(item.stock_total_lote || 0);
    const otherItemsForLot = cart
      .filter(
        (cartItem) =>
          cartItem.cartKey !== item.cartKey &&
          String(cartItem.id_lote) === String(item.id_lote),
      )
      .reduce((acc, cartItem) => acc + Number(cartItem.cantidad), 0);

    return Math.max(0, totalForLot - otherItemsForLot);
  };

  const updateCartItem = (cartKey, field, rawValue) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.cartKey !== cartKey) return item;

        if (field === "cantidad") {
          const nextQty = Number(rawValue);
          if (!Number.isFinite(nextQty) || nextQty <= 0) return item;

          const maxQty = getAvailableForCartItem(item);
          if (nextQty > maxQty) {
            toast.error(`Solo hay ${maxQty} unidades disponibles para este lote.`);
            return item;
          }

          return { ...item, cantidad: nextQty };
        }

        if (field === "precio_unitario") {
          const nextPrice = Number(rawValue);
          if (!Number.isFinite(nextPrice) || nextPrice <= 0) return item;
          return { ...item, precio_unitario: nextPrice };
        }

        return item;
      }),
    );
  };

  const loadLotsByProduct = async (idProducto) => {
    if (!idProducto) {
      setLotes([]);
      return;
    }

    try {
      setLoadingLotes(true);
      const data = await lotesService.getLotesPorProducto(idProducto);
      setLotes(data);
    } catch (error) {
      console.error(error);
      toast.error("No se pudieron cargar los lotes del insumo.");
    } finally {
      setLoadingLotes(false);
    }
  };

  const handleInsumoChange = async (e) => {
    const value = e.target.value;
    setSelectedInsumoId(value);
    setSelectedLoteId("");
    setLine(initialLine);
    setLotSearch("");
    await loadLotsByProduct(value);
  };

  const handleAddToCart = () => {
    if (!selectedInsumoId || !selectedLoteId || !line.cantidad || !line.precio_unitario) {
      toast.error("Completa producto, lote, cantidad y precio.");
      return;
    }

    const cantidad = Number(line.cantidad);
    const precioUnitario = Number(line.precio_unitario);

    if (cantidad <= 0 || precioUnitario <= 0) {
      toast.error("La cantidad y el precio deben ser mayores a cero.");
      return;
    }

    if (cantidad > availableForSelectedLot) {
      toast.error(`Stock insuficiente. Solo quedan ${availableForSelectedLot} unidades disponibles.`);
      return;
    }

    const idLote = selectedLote.id_lote || selectedLote.id;
    const itemToAdd = {
      cartKey: `${idLote}-${precioUnitario}-${Date.now()}`,
      id_lote: idLote,
      codigo_lote: selectedLote.codigo_lote,
      producto: selectedInsumo?.nombre || "",
      cantidad,
      precio_unitario: precioUnitario,
      stock_total_lote: Number(selectedLote.cantidad_actual || 0),
    };

    const existsIndex = cart.findIndex(
      (item) =>
        String(item.id_lote) === String(idLote) &&
        Number(item.precio_unitario) === precioUnitario,
    );

    if (existsIndex >= 0) {
      setCart((prev) =>
        prev.map((item, index) =>
          index === existsIndex
            ? { ...item, cantidad: Number(item.cantidad) + cantidad }
            : item,
        ),
      );
    } else {
      setCart((prev) => [...prev, itemToAdd]);
    }

    setSelectedLoteId("");
    setLine(initialLine);
    toast.success("Producto agregado a la factura.");
  };

  const refreshData = async () => {
    const [ventasData, insumosData] = await Promise.all([
      ventasService.getVentas(),
      inventarioService.getInsumos(),
    ]);
    setVentas(ventasData);
    setInsumos(insumosData);
  };

  const handleSubmitFactura = async () => {
    if (cart.length === 0) {
      toast.error("Agrega al menos un producto a la factura.");
      return;
    }

    try {
      setSubmitting(true);
      const snapshot = {
        items: cart.map((item) => ({ ...item })),
        subtotal: cartTotal,
        discountPercent: Number(discountPercent || 0),
        discountValue,
        taxPercent: Number(taxPercent || 0),
        taxValue,
        grandTotal,
        cliente_nombre: clienteNombre.trim() || null,
        cliente_nit: clienteNit.trim() || null,
      };

      const response = await ventasService.createFactura({
        items: cart,
        cliente_nombre: clienteNombre.trim() || null,
        cliente_nit: clienteNit.trim() || null,
        descuento_porcentaje: discountPercent,
        iva_porcentaje: taxPercent,
      });
      setLastFactura(response);
      setInvoiceSnapshot(snapshot);
      setCart([]);
      setSelectedInsumoId("");
      setSelectedLoteId("");
      setLine(initialLine);
      setCartSearch("");
      setProductSearch("");
      setLotSearch("");
      setDiscountPercent("0");
      setTaxPercent("19");
      setClienteNombre("");
      setClienteNit("");
      setLotes([]);
      await refreshData();
      toast.success("Factura registrada correctamente.");
    } catch (error) {
      const message =
        error?.response?.data?.detail ||
        error?.message ||
        "No se pudo registrar la factura.";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadPdf = () => {
    const pdfData = invoiceSnapshot || {
      items: lastFactura?.items || [],
      subtotal: lastFactura?.total_factura || 0,
      discountPercent: Number(discountPercent || 0),
      discountValue: 0,
      taxPercent: Number(taxPercent || 0),
      taxValue: 0,
      grandTotal: lastFactura?.total_factura || 0,
      cliente_nombre: lastFactura?.cliente_nombre || clienteNombre || null,
      cliente_nit: lastFactura?.cliente_nit || clienteNit || null,
    };

    if (!lastFactura && (!pdfData.items || pdfData.items.length === 0)) {
      toast.error("Primero registra una factura para poder descargar el PDF.");
      return;
    }

    const win = window.open("", "_blank", "width=420,height=700");
    if (!win) {
      toast.error("No fue posible abrir la ventana para generar el PDF.");
      return;
    }

    const rows = (pdfData.items || [])
      .map(
        (item) => `
          <tr>
            <td>${item.producto}</td>
            <td>${item.codigo_lote || item.lote}</td>
            <td style="text-align:right;">${item.cantidad}</td>
            <td style="text-align:right;">${formatCurrency(item.precio_unitario)}</td>
            <td style="text-align:right;">${formatCurrency(getSubtotal(item))}</td>
          </tr>
        `,
      )
      .join("");

    const invoiceSubtotal = Number(pdfData.subtotal || 0);
    const invoiceDiscount = Number(pdfData.discountValue || 0);
    const invoiceBase = Math.max(0, invoiceSubtotal - invoiceDiscount);
    const invoiceTax = Number(pdfData.taxValue || 0);
    const invoiceGrandTotal = Number(pdfData.grandTotal || lastFactura?.total_factura || 0);

    win.document.write(`
      <html>
        <head>
          <title>Recibo ${invoiceNumber}</title>
          <style>
            @page { size: 80mm auto; margin: 3mm; }
            body { font-family: "Courier New", monospace; color: #111827; margin: 0; padding: 0; background: #fff; width: 74mm; }
            .receipt { width: 74mm; padding: 4mm; box-sizing: border-box; }
            .center { text-align: center; }
            .title { font-size: 16px; font-weight: 700; margin: 0; }
            .sub { font-size: 10px; margin-top: 2px; }
            .divider { border-top: 1px dashed #374151; margin: 8px 0; }
            .row { display: flex; justify-content: space-between; gap: 8px; font-size: 10px; line-height: 1.4; }
            .row strong { font-weight: 700; }
            table { width: 100%; border-collapse: collapse; margin-top: 6px; }
            th, td { font-size: 10px; padding: 2px 0; vertical-align: top; }
            th { text-align: left; border-bottom: 1px dashed #374151; padding-bottom: 4px; }
            td.num, th.num { text-align: right; }
            .totals { margin-top: 8px; }
            .totals .row { margin: 2px 0; }
            .grand { font-size: 13px; font-weight: 700; margin-top: 4px; }
            .footer { margin-top: 10px; font-size: 9px; text-align: center; }
          </style>
        </head>
        <body>
          <div class="receipt">
            <div class="center">
              <p class="title">AgroTech</p>
              <div class="sub">SENA ADSO</div>
              <div class="sub">Recibo ${invoiceNumber}</div>
            </div>

            <div class="divider"></div>

            <div class="row"><span>Vendedor</span><strong>${lastFactura?.vendedor || "Sistema"}</strong></div>
            <div class="row"><span>Fecha</span><strong>${lastFactura?.fecha_venta || "Pendiente"}</strong></div>
            <div class="row"><span>Cliente</span><strong>${pdfData.cliente_nombre || "Consumidor final"}</strong></div>
            <div class="row"><span>NIT</span><strong>${pdfData.cliente_nit || "-"}</strong></div>

            <div class="divider"></div>

            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th class="num">Val</th>
                </tr>
              </thead>
              <tbody>
                ${(pdfData.items || [])
                  .map(
                    (item) => `
                      <tr>
                        <td>
                          ${item.producto}<br />
                          <span style="font-size:9px;color:#6b7280;">${item.codigo_lote || item.lote} x ${item.cantidad}</span>
                        </td>
                        <td class="num">${formatCurrency(getSubtotal(item))}</td>
                      </tr>
                    `,
                  )
                  .join("")}
              </tbody>
            </table>

            <div class="divider"></div>

            <div class="totals">
              <div class="row"><span>Subtotal</span><strong>${formatCurrency(invoiceSubtotal)}</strong></div>
              <div class="row"><span>Descuento (${Number(pdfData.discountPercent || 0)}%)</span><strong>- ${formatCurrency(invoiceDiscount)}</strong></div>
              <div class="row"><span>Base gravable</span><strong>${formatCurrency(invoiceBase)}</strong></div>
              <div class="row"><span>IVA (${Number(pdfData.taxPercent || 0)}%)</span><strong>${formatCurrency(invoiceTax)}</strong></div>
              <div class="row grand"><span>Total</span><span>${formatCurrency(invoiceGrandTotal)}</span></div>
            </div>

            <div class="divider"></div>

            <div class="footer">
              Gracias por su compra
              <br />
              Este comprobante se imprime en formato térmico
            </div>
          </div>
        </body>
      </html>
    `);
    win.document.close();
    win.focus();
    win.onafterprint = () => win.close();
    setTimeout(() => win.print(), 250);
  };

  if (loading) {
    return (
      <div className="h-[70vh] w-full flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-10 w-10 animate-spin text-emerald-600" />
        <p className="text-sm font-semibold text-slate-500 animate-pulse">
          Cargando modulo de ventas...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-700">
            <ReceiptText className="h-3.5 w-3.5" />
            Modulo comercial
          </div>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-800">
            Ventas
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-500">
            Crea facturas con varias lineas, controla el stock por lote y descarga el comprobante en PDF sin salir del modulo.
          </p>
        </div>

        <div className="bg-white border border-slate-200/60 px-4 py-3 rounded-xl text-xs font-semibold text-slate-600 shadow-xs flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          {cart.length} items en factura
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <MetricCard
          icon={<ShoppingBag className="h-5 w-5" />}
          title="Ventas registradas"
          value={ventas.length}
          tone="emerald"
        />
        <MetricCard
          icon={<Wallet className="h-5 w-5" />}
          title="Total facturado"
          value={formatCurrency(totalFacturado)}
          tone="slate"
        />
        <MetricCard
          icon={<Package className="h-5 w-5" />}
          title="Total en factura"
          value={formatCurrency(cartTotal)}
          tone="amber"
        />
      </div>

      {lastFactura && (
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-700">
                Comprobante generado
              </p>
              <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-900">
                Factura {invoiceNumber}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {lastFactura.message} {lastFactura.fecha_venta ? `Fecha: ${lastFactura.fecha_venta}` : ""}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <SmallPill label={`Numero visible: ${invoiceNumber}`} tone="emerald" />
              <SmallPill label={`Fecha: ${lastFactura.fecha_venta || "Pendiente"}`} tone="slate" />
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
              >
                <Download className="h-4 w-4" />
                Descargar PDF
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[0.95fr_1.05fr]">
        <section className="bg-white rounded-2xl border border-slate-100 shadow-xs p-5">
          <SectionHeader
            icon={<ArrowRightLeft className="h-5 w-5" />}
            title="Agregar a factura"
            subtitle="Selecciona producto, lote y agrega varias lineas."
          />

          <div className="mt-5 space-y-4">
            <div>
              <FieldLabel>Insumo / Producto</FieldLabel>
              <div className="relative mb-2">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white"
                  placeholder="Buscar producto..."
                />
              </div>
              <select
                value={selectedInsumoId}
                onChange={handleInsumoChange}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white"
              >
                <option value="">-- Selecciona un producto --</option>
                {filteredInsumos.map((insumo) => (
                  <option key={insumo.id} value={insumo.id}>
                    {insumo.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <FieldLabel>Lote disponible</FieldLabel>
              <div className="relative mb-2">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={lotSearch}
                  onChange={(e) => setLotSearch(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white"
                  placeholder="Buscar lote..."
                  disabled={!selectedInsumoId || loadingLotes}
                />
              </div>
              <select
                value={selectedLoteId}
                onChange={(e) => setSelectedLoteId(e.target.value)}
                disabled={!selectedInsumoId || loadingLotes}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                <option value="">
                  {loadingLotes ? "Cargando lotes..." : "-- Selecciona un lote --"}
                </option>
                {filteredLotes.map((lote) => (
                  <option key={lote.id_lote || lote.id} value={lote.id_lote || lote.id}>
                    {lote.codigo_lote} - {lote.cantidad_actual} disponibles
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel>Cantidad</FieldLabel>
                <input
                  type="number"
                  min="1"
                  value={line.cantidad}
                  onChange={(e) =>
                    setLine((prev) => ({ ...prev, cantidad: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white"
                  placeholder="Ej. 10"
                />
              </div>
              <div>
                <FieldLabel>Precio unitario</FieldLabel>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={line.precio_unitario}
                  onChange={(e) =>
                    setLine((prev) => ({
                      ...prev,
                      precio_unitario: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white"
                  placeholder="Ej. 25000"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
                Resumen de linea
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <div>
                  <p className="text-xs font-semibold text-slate-900">Producto</p>
                  <p className="mt-1 text-sm text-slate-600">
                    {selectedInsumo?.nombre || "Sin seleccionar"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-900">Lote</p>
                  <p className="mt-1 text-sm text-slate-600">
                    {selectedLote?.codigo_lote || "Sin seleccionar"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-900">Disponible</p>
                  <p className="mt-1 text-sm text-emerald-700 font-bold">
                    {availableForSelectedLot}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel>Cliente</FieldLabel>
                <input
                  type="text"
                  value={clienteNombre}
                  onChange={(e) => setClienteNombre(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white"
                  placeholder="Consumidor final"
                />
              </div>
              <div>
                <FieldLabel>NIT / CC</FieldLabel>
                <input
                  type="text"
                  value={clienteNit}
                  onChange={(e) => setClienteNit(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white"
                  placeholder="Opcional"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm shadow-emerald-500/20 transition hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              Agregar a factura
            </button>
          </div>
        </section>

        <section className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-5">
            <div className="flex flex-col gap-4">
              <SectionHeader
                icon={<ReceiptText className="h-5 w-5" />}
                title="Factura en construccion"
                subtitle="Suma varias lineas antes de confirmar la venta."
                action={
                  <button
                    type="button"
                    onClick={handleSubmitFactura}
                    disabled={submitting || cart.length === 0}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Registrando...
                      </>
                    ) : (
                      <>
                        <ReceiptText className="h-4 w-4" />
                        Confirmar factura
                      </>
                    )}
                  </button>
                }
              />

              <div className="grid gap-3 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3 md:grid-cols-[auto_1fr] md:items-center">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
                    Factura actual
                  </p>
                  <p className="text-2xl font-black tracking-tight text-slate-900">
                    {invoiceNumber}
                  </p>
                  <p className="text-sm text-slate-500">
                    {lastFactura?.fecha_venta || "Pendiente"}
                  </p>
                </div>
                <p className="text-sm text-slate-500 md:text-right">
                  Usa la busqueda rapida para encontrar productos dentro del carrito.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <SmallPill label={`Cliente: ${clienteNombre || "Consumidor final"}`} tone="emerald" />
                <SmallPill label={`NIT: ${clienteNit || "-"}`} tone="slate" />
              </div>

              <div>
                <FieldLabel>Buscar en carrito</FieldLabel>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={cartSearch}
                    onChange={(e) => setCartSearch(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white"
                    placeholder="Buscar por producto o lote..."
                  />
                </div>
              </div>

              <div className="grid gap-3">
                {filteredCart.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-400">
                    {cartSearch.trim()
                      ? "No se encontraron coincidencias en el carrito."
                      : "Aun no agregas productos a la factura."}
                  </div>
                ) : (
                  filteredCart.map((item) => {
                    const subtotal = getSubtotal(item);
                    const availableForItem = getAvailableForCartItem(item);

                    return (
                      <div
                        key={item.cartKey}
                        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                      >
                        <div className="flex flex-col gap-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-black text-slate-900">
                                {item.producto}
                              </p>
                              <p className="truncate text-xs text-slate-400">
                                {item.codigo_lote}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                setCart((prev) =>
                                  prev.filter((x) => x.cartKey !== item.cartKey),
                                )
                              }
                              className="inline-flex items-center justify-center gap-1 rounded-full border border-red-100 bg-red-50 px-3 py-1.5 text-[11px] font-bold text-red-600 transition hover:bg-red-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Quitar
                            </button>
                          </div>

                          <div className="grid gap-3 sm:grid-cols-3">
                            <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                                Cantidad
                              </p>
                              <input
                                type="number"
                                min="1"
                                value={item.cantidad}
                                onChange={(e) =>
                                  updateCartItem(
                                    item.cartKey,
                                    "cantidad",
                                    e.target.value,
                                  )
                                }
                                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm font-black text-slate-800 outline-none focus:border-emerald-500"
                              />
                            </div>
                            <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                                P. unitario
                              </p>
                              <input
                                type="number"
                                min="1"
                                step="0.01"
                                value={item.precio_unitario}
                                onChange={(e) =>
                                  updateCartItem(
                                    item.cartKey,
                                    "precio_unitario",
                                    e.target.value,
                                  )
                                }
                                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm font-black text-slate-800 outline-none focus:border-emerald-500"
                              />
                            </div>
                            <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 py-2">
                              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-700">
                                Subtotal
                              </p>
                              <p className="mt-1 text-sm font-black text-emerald-700">
                                {formatCurrency(subtotal)}
                              </p>
                            </div>
                          </div>

                          <div className="grid gap-2 text-xs text-slate-500 sm:grid-cols-2">
                            <p>
                              Stock del lote:{" "}
                              <span className="font-semibold text-slate-700">
                                {item.stock_total_lote || "-"}
                              </span>
                            </p>
                            <p>
                              Disponible para editar:{" "}
                              <span className="font-semibold text-slate-700">
                                {availableForItem}
                              </span>
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
                      Resumen final
                    </p>
                    <p className="text-sm text-slate-500">
                      Ajusta descuento e IVA antes de descargar o confirmar la factura.
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-700">
                      Total final
                    </p>
                    <p className="text-3xl font-black tracking-tight text-emerald-700">
                      {formatCurrency(grandTotal)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div>
                    <FieldLabel>Descuento %</FieldLabel>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={discountPercent}
                      onChange={(e) => setDiscountPercent(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <FieldLabel>IVA %</FieldLabel>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={taxPercent}
                      onChange={(e) => setTaxPercent(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <FieldLabel>Subtotal</FieldLabel>
                    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-800">
                      {formatCurrency(cartTotal)}
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
                  <p>Descuento aplicado: {formatCurrency(discountValue)}</p>
                  <p>IVA aplicado: {formatCurrency(taxValue)}</p>
                  <p>Base gravable: {formatCurrency(taxableBase)}</p>
                  <p className="font-semibold text-slate-800">
                    Lineas listas: {cart.length}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
                      Consecutivo
                    </p>
                    <p className="text-sm font-black text-slate-900">
                      {lastFactura?.consecutivo || invoiceNumber}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    disabled={!lastFactura}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Download className="h-4 w-4" />
                    Imprimir recibo
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-5">
            <SectionHeader
              icon={<ArrowRightLeft className="h-5 w-5" />}
              title="Ventas recientes"
              subtitle="Ultimos registros del modulo comercial."
            />

            <div className="mt-4 grid gap-3 max-h-[320px] overflow-y-auto pr-1">
              {ventas.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-400">
                  Aun no hay ventas registradas.
                </div>
              ) : (
                ventas.slice(0, 5).map((venta) => (
                  <div
                    key={`${venta.id_venta}-${venta.lote}-${venta.producto}`}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-4"
                  >
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                          Venta #{venta.id_venta}
                        </p>
                        <h4 className="truncate text-sm font-black text-slate-900">
                          {venta.producto}
                        </h4>
                        <p className="truncate text-xs text-slate-400">{venta.lote}</p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <SmallPill label={`${venta.cantidad} uds`} tone="emerald" />
                        <SmallPill label={formatCurrency(venta.subtotal)} tone="slate" />
                        <SmallPill label={venta.fecha_venta} tone="amber" />
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
