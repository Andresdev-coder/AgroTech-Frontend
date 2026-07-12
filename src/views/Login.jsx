import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authService } from "../services/dashboardServices";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login({ onLoginSuccess }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const validateForm = () => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    if (!cleanEmail || !cleanPassword) {
      return "Por favor, completa todos los campos.";
    }

    if (!emailRegex.test(cleanEmail)) {
      return "Ingresa un correo electrónico válido.";
    }

    if (cleanPassword.length < 6) {
      return "La contraseña debe tener al menos 6 caracteres.";
    }

    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationMessage = validateForm();
    if (validationMessage) {
      setError(validationMessage);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const data = await authService.login(email.trim(), password);

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      if (typeof onLoginSuccess === "function") {
        onLoginSuccess(data.user);
      }

      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Error al conectar con AgroTech.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#063c2c] flex items-center justify-center p-4">
      <div className="bg-[#164c3c]/60 backdrop-blur-md p-8 rounded-3xl border border-emerald-500/20 w-full max-w-md shadow-2xl text-center">
        <h1 className="text-4xl font-black text-white tracking-tight flex items-center justify-center gap-1">
          Agro<span className="text-emerald-400">Tech</span>
        </h1>
        <p className="text-xs text-emerald-200/60 mt-1">
          Monitoreo inteligente e inventario agrícola
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5 text-left">
          {error && (
            <div className="bg-red-500/20 border border-red-500/40 text-red-200 text-xs p-3 rounded-xl text-center font-semibold">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-emerald-300 block text-center">
              Correo Electrónico
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu_usuario@agrotech.com"
              autoComplete="email"
              className="w-full bg-[#1b5343] border border-emerald-500/30 rounded-xl px-4 py-3 text-sm text-white placeholder-emerald-700/70 focus:outline-none focus:border-emerald-400 transition text-center"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-emerald-300 block text-center">
              Contraseña
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              className="w-full bg-[#1b5343] border border-emerald-500/30 rounded-xl px-4 py-3 text-sm text-white placeholder-emerald-700/70 focus:outline-none focus:border-emerald-400 transition text-center"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 bg-emerald-500 hover:bg-emerald-400 disabled:bg-emerald-700 disabled:cursor-not-allowed text-[#063c2c] font-black text-sm py-3.5 rounded-xl transition shadow-lg shadow-emerald-900/40 uppercase tracking-wider"
          >
            {loading ? "Verificando..." : "Ingresar al Sistema"}
          </button>
        </form>
        <p className="text-[10px] text-emerald-600 font-medium mt-8">
          Proyecto AgroTech © 2026 - SENA ADSO
        </p>
      </div>
    </div>
  );
}
