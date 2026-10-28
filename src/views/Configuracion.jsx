import { useState } from "react";
import { KeyRound, Moon, SlidersHorizontal, Sun } from "lucide-react";
import { toast } from "react-hot-toast";
import { usuariosService } from "../services/usuariosService";

const STORAGE_KEY = "agrotech:settings";

function readTheme() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}").theme === "dark"
      ? "dark"
      : "light";
  } catch {
    return "light";
  }
}

function applyTheme(theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ theme }));
  } catch {
    toast.error("No se pudo guardar el tema en este navegador.");
  }
}

export default function Configuracion() {
  const [theme, setTheme] = useState(readTheme);
  const [passwords, setPasswords] = useState({ actual: "", nueva: "", confirmar: "" });
  const [savingPassword, setSavingPassword] = useState(false);

  const selectTheme = (nextTheme) => {
    setTheme(nextTheme);
    applyTheme(nextTheme);
  };

  const changePassword = async (event) => {
    event.preventDefault();
    if (passwords.nueva !== passwords.confirmar) {
      toast.error("La confirmación no coincide con la contraseña nueva.");
      return;
    }
    if (passwords.actual === passwords.nueva) {
      toast.error("La contraseña nueva debe ser diferente a la actual.");
      return;
    }

    setSavingPassword(true);
    try {
      const result = await usuariosService.changeOwnPassword(passwords.actual, passwords.nueva);
      toast.success(result.message || "Contraseña actualizada.");
      setPasswords({ actual: "", nueva: "", confirmar: "" });
    } catch (error) {
      toast.error(error?.response?.data?.detail || "No fue posible cambiar la contraseña.");
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      <header>
        <span className="text-xs font-bold uppercase tracking-[.16em] text-teal-700">Sistema</span>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-800">Configuración</h1>
        <p className="mt-1 text-sm text-slate-500">Apariencia y seguridad de tu cuenta de AgroNova.</p>
      </header>

      <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-xs">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-700"><SlidersHorizontal size={19} /></span>
          <div>
            <h2 className="font-bold text-slate-800">Apariencia</h2>
            <p className="mt-1 text-sm text-slate-500">Elige el tema de la aplicación. Se aplica y guarda al seleccionarlo.</p>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {[
            { value: "light", label: "Modo claro", description: "Fondo claro para espacios iluminados.", Icon: Sun },
            { value: "dark", label: "Modo oscuro", description: "Reduce el brillo de la interfaz.", Icon: Moon },
          ].map(({ value, label, description, Icon }) => (
            <button
              key={value}
              type="button"
              aria-pressed={theme === value}
              onClick={() => selectTheme(value)}
              className="theme-option flex items-center gap-3 rounded-xl border p-4 text-left transition-colors"
            >
              <span className="theme-option-icon grid h-10 w-10 place-items-center rounded-xl"><Icon size={18} /></span>
              <span>
                <span className="theme-option-title block text-sm font-bold">{label}</span>
                <span className="theme-option-description mt-1 block text-xs">{description}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-xs">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-slate-600"><KeyRound size={19} /></span>
          <div>
            <h2 className="font-bold text-slate-800">Cambiar mi contraseña</h2>
            <p className="mt-1 text-sm text-slate-500">Confirma tu contraseña actual para guardar una nueva.</p>
          </div>
        </div>
        <form onSubmit={changePassword} className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Contraseña actual<input required autoComplete="current-password" type="password" value={passwords.actual} onChange={(event) => setPasswords((current) => ({ ...current, actual: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none focus:border-teal-500" /></label>
          <label className="text-sm font-semibold text-slate-700">Contraseña nueva<input required minLength="8" maxLength="72" autoComplete="new-password" type="password" value={passwords.nueva} onChange={(event) => setPasswords((current) => ({ ...current, nueva: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none focus:border-teal-500" /><span className="mt-1 block text-xs font-normal text-slate-500">Usa al menos 8 caracteres.</span></label>
          <label className="text-sm font-semibold text-slate-700">Confirmar contraseña nueva<input required minLength="8" maxLength="72" autoComplete="new-password" type="password" value={passwords.confirmar} onChange={(event) => setPasswords((current) => ({ ...current, confirmar: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none focus:border-teal-500" /></label>
          <div className="flex justify-end sm:col-span-2"><button disabled={savingPassword} className="rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white hover:bg-teal-800 disabled:cursor-wait disabled:opacity-60">{savingPassword ? "Actualizando…" : "Actualizar contraseña"}</button></div>
        </form>
      </section>
    </div>
  );
}
