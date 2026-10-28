import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AtSign, Eye, EyeOff, Leaf, LockKeyhole } from "lucide-react";
import { authService } from "../services/dashboardServices";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
    <main className="login-page">
      <div className="login-orb login-orb-coral" />
      <div className="login-orb login-orb-sun" />
      <section className="login-card" aria-label="Inicio de sesión AgroNova">
        <aside className="login-welcome">
          <div className="login-brand"><span className="login-brand-icon"><Leaf size={18} /></span><span>AgroNova</span></div>
          <div className="login-welcome-copy">
            <span className="login-eyebrow">Gestión agrícola inteligente</span>
            <h1>El campo,<br />en buenas manos.</h1>
            <p>Controla inventarios, lotes y ventas desde un solo lugar.</p>
          </div>
          <div className="login-decoration login-decoration-one" />
          <div className="login-decoration login-decoration-two" />
          <span className="login-aside-footer">SENA ADSO · AgroNova</span>
        </aside>
        <div className="login-form-panel">
          <div className="login-form-wrap">
            <span className="login-form-kicker">Bienvenido de nuevo</span>
            <h2>Iniciar sesión</h2>
            <p className="login-form-intro">Ingresa tus credenciales para continuar.</p>
            <form onSubmit={handleSubmit} className="login-form" noValidate>
              {error && <div className="login-error" role="alert">{error}</div>}
              <label htmlFor="login-email">Correo electrónico</label>
              <div className="login-input-wrap"><AtSign size={17} /><input id="login-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Tu correo registrado" autoComplete="username" autoFocus /></div>
              <label htmlFor="login-password">Contraseña</label>
              <div className="login-input-wrap"><LockKeyhole size={17} /><input id="login-password" type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Tu contraseña" autoComplete="current-password" /><button type="button" className="login-reveal" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
              <button type="submit" disabled={loading} className="login-submit">{loading ? "Validando acceso…" : "Ingresar"}</button>
            </form>
            <p className="login-footnote">Acceso exclusivo para usuarios autorizados.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
