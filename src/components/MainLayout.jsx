import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";

export default function MainLayout() {
  return (
    <div className="flex h-full w-full bg-slate-50 overflow-hidden select-none">
      {/* Menú lateral fijo */}
      <Sidebar />

      {/* Espacio del contenido dinámico de la derecha */}
      <main className="flex-1 h-full overflow-y-auto p-8">
        <Outlet /> 
        {/* 'Outlet' es la ventana mágica de React Router donde se pintarán las vistas internas */}
      </main>
    </div>
  );
}