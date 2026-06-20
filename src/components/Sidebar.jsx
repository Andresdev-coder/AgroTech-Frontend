import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Sprout,
  Bell,
  TrendingUp,
  CloudSun,
  FileText,
  Users,
  Settings,
  LogOut,
} from "lucide-react";

export default function Sidebar() {
  const location = useLocation();

  // Bloque 1: Operaciones diarias
  const operacionItems = [
    { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
    { name: "Inventario", path: "/inventario", icon: Package },
    { name: "Ventas", path: "/ventas", icon: ShoppingBag },
    { name: "Lotes", path: "/lotes", icon: Sprout },
    { name: "Alertas", path: "/alertas", icon: Bell, badge: 3 },
  ];

  // Bloque 2: Herramientas y Gestión
  const sistemaItems = [
    { name: "Proyecciones", path: "/proyecciones", icon: TrendingUp },
    { name: "Clima", path: "/clima", icon: CloudSun },
    { name: "Reportes", path: "/reportes", icon: FileText },
    { name: "Usuarios", path: "/usuarios", icon: Users },
    { name: "Configuración", path: "/configuracion", icon: Settings },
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
            ? "bg-emerald-50 text-emerald-700"
            : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
        }`}
      >
        <div className="flex items-center gap-3">
          <Icon
            className={`h-4.5 w-4.5 ${isActive ? "text-emerald-600" : "text-slate-400"}`}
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
    <aside className="w-64 h-full bg-white border-r border-slate-100 flex flex-col justify-between p-4 shadow-xs select-none">
      {/* Agregamos la clase no-scrollbar aquí para que no se vea esa barra horrible */}
      <div className="flex flex-col flex-1 overflow-y-auto no-scrollbar">
        {/* Logo - Reducimos un poco el padding vertical */}
        <div className="flex items-center gap-2 px-3 py-2 mb-2">
          <div className="h-8 w-8 rounded-lg bg-emerald-500 flex items-center justify-center text-white font-bold text-lg shadow-xs">
            A
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800 tracking-tight leading-none">
              AgroTech
            </h2>
            <span className="text-[10px] text-emerald-600 font-medium tracking-wider uppercase">
              SENA ADSO
            </span>
          </div>
        </div>

        {/* Grupo 1: Monitoreo y Control - Reducimos espacios */}
        <div className="space-y-0.5 mb-3">
          <span className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
            Operaciones
          </span>
          <nav className="space-y-0.5">{operacionItems.map(renderLink)}</nav>
        </div>

        {/* Grupo 2: Sistema */}
        <div className="space-y-0.5">
          <span className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
            Gestión y Sistema
          </span>
          <nav className="space-y-0.5">{sistemaItems.map(renderLink)}</nav>
        </div>
      </div>

      {/* Perfil y Cierre de Sesión */}
      <div className="border-t border-slate-100 pt-2.5 mt-2 space-y-0.5">
        <div className="flex items-center gap-3 px-3 py-1">
          <div className="h-8 w-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shadow-inner">
            AD
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-slate-800 truncate">
              Admin
            </p>
            <p className="text-[10px] text-slate-400 truncate">Administrador</p>
          </div>
        </div>

        <Link
          to="/login"
          className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-red-500 hover:bg-red-50 transition-all duration-150 w-full"
        >
          <LogOut className="h-4.5 w-4.5" />
          Cerrar Sesión
        </Link>
      </div>
    </aside>
  );
}
