import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Bell,
  TrendingUp,
  CloudSun,
  FileText,
  Users,
  Settings,
  LogOut,
} from "lucide-react";
import { alertasService } from "../services/alertasService";

function getStoredUser() {
  try {
    const rawUser = localStorage.getItem("user");
    return rawUser ? JSON.parse(rawUser) : null;
  } catch {
    return null;
  }
}

function getRoleLabel(roleKey) {
  const labels = {
    admin: "Administrador",
    bodeguero: "Bodeguero",
    ventas: "Cajero",
  };

  return labels[roleKey] || "Usuario";
}

export default function Sidebar() {
  const location = useLocation();
  const [alertCount, setAlertCount] = useState(0);
  const user = getStoredUser();
  const roleKey = (user?.rol || "").toLowerCase();
  const roleLabel = getRoleLabel(roleKey);
  const displayName = user?.nombre || "Usuario";

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  };

  const canSee = (allowedRoles) => {
    if (!allowedRoles || allowedRoles.length === 0) {
      return true;
    }

    return allowedRoles.includes(roleKey);
  };

  useEffect(() => {
    let mounted = true;

    const loadAlertCount = async () => {
      if (!["admin", "bodeguero"].includes(roleKey)) {
        return;
      }

      try {
        const response = await alertasService.getAlertas();
        if (mounted) {
          setAlertCount(response?.resumen?.total || 0);
        }
      } catch {
        if (mounted) {
          setAlertCount(0);
        }
      }
    };

    loadAlertCount();

    const handleInventoryUpdate = () => {
      loadAlertCount();
    };

    window.addEventListener("agrotech:inventory-updated", handleInventoryUpdate);
    window.addEventListener("agrotech:alerts-updated", handleInventoryUpdate);

    return () => {
      mounted = false;
      window.removeEventListener(
        "agrotech:inventory-updated",
        handleInventoryUpdate,
      );
      window.removeEventListener("agrotech:alerts-updated", handleInventoryUpdate);
    };
  }, [roleKey]);

  const operacionItems = [
    { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard, allowedRoles: ["admin", "bodeguero", "ventas"] },
    { name: "Inventario", path: "/inventario", icon: Package, allowedRoles: ["admin", "bodeguero"] },
    { name: "Ventas", path: "/ventas", icon: ShoppingBag, allowedRoles: ["admin", "ventas"] },
    { name: "Alertas", path: "/alertas", icon: Bell, badge: alertCount, allowedRoles: ["admin", "bodeguero"] },
  ];

  const sistemaItems = [
    { name: "Proyecciones", path: "/proyecciones", icon: TrendingUp, allowedRoles: ["admin"] },
    { name: "Clima", path: "/clima", icon: CloudSun, allowedRoles: ["admin", "bodeguero", "ventas"] },
    { name: "Reportes", path: "/reportes", icon: FileText, allowedRoles: ["admin"] },
    { name: "Usuarios", path: "/usuarios", icon: Users, allowedRoles: ["admin"] },
    { name: "Configuración", path: "/configuracion", icon: Settings, allowedRoles: ["admin", "bodeguero", "ventas"] },
  ];

  const renderLink = (item) => {
    const Icon = item.icon;
    const isActive = location.pathname === item.path;

    return (
      <Link
        key={item.path}
        to={item.path}
        className={`flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition-all duration-150 ${
          isActive
            ? "bg-teal-50 text-teal-700"
            : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
        }`}
      >
        <div className="flex items-center gap-3">
          <Icon
            className={`h-4.5 w-4.5 ${isActive ? "text-teal-600" : "text-slate-400"}`}
          />
          {item.name}
        </div>
        {item.badge && (
          <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
            {item.badge}
          </span>
        )}
      </Link>
    );
  };

  return (
    <aside className="h-dvh w-64 shrink-0 bg-white border-r border-slate-100 flex flex-col justify-between p-4 shadow-xs select-none">
      <div className="flex flex-col flex-1 overflow-y-auto no-scrollbar">
        <div className="flex items-center gap-2 px-3 py-2 mb-2">
          <div className="h-8 w-8 rounded-lg bg-teal-500 flex items-center justify-center text-white font-bold text-lg shadow-xs">
            A
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800 tracking-tight leading-none">
              AgroNova
            </h2>
            <span className="text-[10px] text-teal-600 font-medium tracking-wider uppercase">
              SENA ADSO
            </span>
          </div>
        </div>

        <div className="space-y-0.5 mb-3">
          <span className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
            Operaciones
          </span>
          <nav className="space-y-0.5">{operacionItems.filter((item) => canSee(item.allowedRoles)).map(renderLink)}</nav>
        </div>

        <div className="space-y-0.5">
          <span className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
            Gestión y Sistema
          </span>
          <nav className="space-y-0.5">{sistemaItems.filter((item) => canSee(item.allowedRoles)).map(renderLink)}</nav>
        </div>
      </div>

      <div className="border-t border-slate-100 pt-2.5 mt-2 space-y-0.5">
        <div className="flex items-center gap-3 px-3 py-1">
          <div className="h-8 w-8 rounded-full bg-teal-600 text-white flex items-center justify-center font-bold text-xs shadow-inner">
            {(displayName || "U").slice(0, 2).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-slate-800 truncate">
              {displayName}
            </p>
            <p className="text-[10px] text-slate-400 truncate">{roleLabel}</p>
          </div>
        </div>

        <Link
          to="/login"
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-red-500 hover:bg-red-50 transition-all duration-150 w-full"
        >
          <LogOut className="h-4.5 w-4.5" />
          Cerrar Sesión
        </Link>
      </div>
    </aside>
  );
}
