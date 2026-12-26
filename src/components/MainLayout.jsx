import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { Menu } from "lucide-react";
import Sidebar from "./Sidebar";

export default function MainLayout() {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    try {
      const preferences = JSON.parse(localStorage.getItem("agrotech:settings") || "{}");
      document.documentElement.classList.toggle("dark", preferences.theme === "dark");
    } catch {
      document.documentElement.classList.remove("dark");
    }
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  return (
    <div className="app-shell flex h-dvh w-full flex-col overflow-hidden bg-slate-50 lg:flex-row">
      {/* Barra superior: solo en celular y tablet */}
      <div className="flex shrink-0 items-center gap-2 border-b border-slate-100 bg-white px-3 py-2 lg:hidden">
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Abrir menú"
          aria-expanded={menuOpen}
          className="grid h-11 w-11 place-items-center rounded-xl text-slate-600 hover:bg-slate-50"
        >
          <Menu className="h-6 w-6" />
        </button>
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-teal-500 text-lg font-bold text-white">A</span>
        <span className="text-lg font-bold tracking-tight text-slate-800">AgroNova</span>
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden" onClick={() => setMenuOpen(false)} />
      )}
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />

      <main className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-4 sm:p-6 lg:p-8">
        <div className="mx-auto w-full max-w-[1400px]">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
