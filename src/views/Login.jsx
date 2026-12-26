import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, AtSign, Eye, EyeOff, Loader2, LockKeyhole } from "lucide-react";
import { authService } from "../services/dashboardServices";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FIELD =
  "flex h-12 items-center gap-3 rounded-xl border border-slate-300 bg-white px-4 text-slate-500 transition focus-within:border-brand-600 focus-within:ring-3 focus-within:ring-brand-600/15 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-400 dark:focus-within:border-brand-400";
const INPUT =
  "h-full w-full min-w-0 bg-transparent text-base text-slate-900 outline-none placeholder:text-slate-500 dark:text-slate-100 dark:placeholder:text-slate-400";

// Atardecer sobre el campo: sol, colinas y una finca con silos.
function Landscape() {
  return (
    <svg
      viewBox="0 0 800 900"
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#17223b" />
          <stop offset="0.45" stopColor="#33458c" />
          <stop offset="0.72" stopColor="#e8956b" />
          <stop offset="0.85" stopColor="#f8cf7a" />
        </linearGradient>
      </defs>
      <rect width="800" height="900" fill="url(#cielo)" />
      <circle cx="560" cy="600" r="74" fill="#ffe3a1" />
      <path d="M0 640 C130 575 240 585 370 632 S640 690 800 600 V900 H0Z" fill="#8d6a93" />
      <path d="M0 700 C160 640 300 668 450 700 S690 720 800 668 V900 H0Z" fill="#54508a" />
      <g fill="#2c3768">
        <path d="M150 716 V662 a17 17 0 0 1 34 0 V716Z" />
        <path d="M190 716 V644 a19 19 0 0 1 38 0 V716Z" />
        <path d="M238 716 V682 L274 656 L310 682 V716Z" />
        <path d="M640 712 V676 h6 V712Z" />
        <circle cx="643" cy="660" r="25" />
        <circle cx="664" cy="674" r="16" />
      </g>
      <path d="M0 740 C190 690 350 708 520 738 S720 748 800 726 V900 H0Z" fill="#2c3768" />
      <path d="M0 812 C220 752 420 778 800 804 V900 H0Z" fill="#17223b" />
    </svg>
  );
}

export default function Login({ onLoginSuccess }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) return setError("Completa tu correo y contraseña.");
    if (!emailRegex.test(cleanEmail)) return setError("Ingresa un correo válido.");
    if (password.length < 6) return setError("La contraseña debe tener al menos 6 caracteres.");

    try {
      setLoading(true);
      setError("");
      const data = await authService.login(cleanEmail, password);
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      onLoginSuccess?.(data.user);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "No fue posible validar el acceso.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-dvh flex-col bg-white lg:grid lg:grid-cols-[1.1fr_1fr] dark:bg-slate-900">
      <aside className="relative isolate h-52 shrink-0 overflow-hidden p-6 text-white sm:h-64 lg:h-auto lg:p-12">
        <div className="absolute inset-0 -z-10"><Landscape /></div>
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-xl font-bold text-brand-700">A</span>
          <span className="text-xl font-bold tracking-tight">AgroNova</span>
        </div>
        <div className="mt-14 hidden max-w-lg lg:block">
          <p className="text-balance text-5xl font-bold leading-[1.1] tracking-tight">El campo, en buenas manos.</p>
          <p className="mt-4 text-lg text-white/85">Controla inventarios, lotes y ventas desde un solo lugar.</p>
        </div>
      </aside>

      <section className="flex flex-1 items-start justify-center px-6 py-8 sm:items-center sm:py-10">
        <div className="w-full max-w-sm">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Iniciar sesión</h1>
          <p className="mt-1 text-slate-600 dark:text-slate-300">Ingresa con tu cuenta de AgroNova.</p>

          <form onSubmit={handleSubmit} className="mt-7" noValidate>
            {error && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/60 dark:text-red-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <label htmlFor="login-email" className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
              Correo electrónico
            </label>
            <div className={FIELD}>
              <AtSign className="h-5 w-5 shrink-0" />
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nombre@correo.com"
                autoComplete="username"
                autoFocus
                className={INPUT}
              />
            </div>

            <label htmlFor="login-password" className="mb-1.5 mt-5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
              Contraseña
            </label>
            <div className={`${FIELD} pr-1`}>
              <LockKeyhole className="h-5 w-5 shrink-0" />
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                className={INPUT}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-7 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 text-base font-bold text-white transition hover:bg-brand-700 disabled:opacity-70"
            >
              {loading && <Loader2 className="h-5 w-5 animate-spin" />}
              {loading ? "Ingresando..." : "Ingresar"}
            </button>
          </form>
          <p className="mt-8 text-center text-sm text-slate-500 dark:text-slate-400">Proyecto SENA ADSO</p>
        </div>
      </section>
    </main>
  );
}
