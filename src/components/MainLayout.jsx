import { useEffect } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";

export default function MainLayout() {
  useEffect(() => {
    try {
      const preferences = JSON.parse(localStorage.getItem("agrotech:settings") || "{}");
      document.documentElement.classList.toggle("dark", preferences.theme === "dark");
    } catch {
      document.documentElement.classList.remove("dark");
    }
  }, []);

  return (
    <div className="app-shell flex h-dvh w-full overflow-hidden bg-slate-50 select-none">
      {/* Menú lateral fijo */}
      <Sidebar />

      {/* Espacio del contenido dinámico de la derecha */}
      <main className="h-dvh min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-4 sm:p-6 lg:p-8">
        <Outlet /> 
        {/* 'Outlet' es la ventana mágica de React Router donde se pintarán las vistas internas */}
      </main>
    </div>
  );
}
