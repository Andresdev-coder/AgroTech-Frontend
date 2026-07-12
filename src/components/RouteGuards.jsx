import { Navigate, Outlet } from "react-router-dom";

function getStoredUser() {
  try {
    const rawUser = localStorage.getItem("user");
    return rawUser ? JSON.parse(rawUser) : null;
  } catch {
    return null;
  }
}

function getCurrentRole() {
  const user = getStoredUser();
  return (user?.rol || "").trim().toLowerCase();
}

function hasToken() {
  return Boolean(localStorage.getItem("token"));
}

export function RequireAuth() {
  return hasToken() ? <Outlet /> : <Navigate to="/login" replace />;
}

export function RedirectIfAuth() {
  return hasToken() ? <Navigate to="/dashboard" replace /> : <Outlet />;
}

export function RequireRole({ allowedRoles }) {
  const role = getCurrentRole();
  const normalizedRoles = allowedRoles.map((allowedRole) => allowedRole.toLowerCase());

  if (!hasToken()) {
    return <Navigate to="/login" replace />;
  }

  if (!normalizedRoles.includes(role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
