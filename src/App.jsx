import { createBrowserRouter, Navigate, RouterProvider } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Login from "./views/Login";
import MainLayout from "./components/MainLayout";
import Dashboard from "./views/Dashboard";
import Inventario from "./views/Inventario";
import Alertas from "./views/Alertas";
import Proyecciones from "./views/Proyecciones";
import Ventas from "./views/Ventas";
import Clima from "./views/Clima";
import Reportes from "./views/Reportes";
import Usuarios from "./views/Usuarios";
import Configuracion from "./views/Configuracion";
import { RedirectIfAuth, RequireAuth, RequireRole } from "./components/RouteGuards";

const router = createBrowserRouter([
  {
    path: "/login",
    element: <RedirectIfAuth />,
    children: [
      {
        index: true,
        element: <Login />,
      },
    ],
  },
  {
    path: "/",
    element: <RequireAuth />,
    children: [
      {
        element: <MainLayout />,
        children: [
          {
            index: true,
            element: <Navigate to="/dashboard" replace />,
          },
          {
            path: "dashboard",
            element: (
              <RequireRole allowedRoles={["admin", "bodeguero", "ventas"]} />
            ),
            children: [
              {
                index: true,
                element: <Dashboard />,
              },
            ],
          },
          {
            path: "inventario",
            element: <RequireRole allowedRoles={["admin", "bodeguero"]} />,
            children: [
              {
                index: true,
                element: <Inventario />,
              },
            ],
          },
          {
            path: "alertas",
            element: <RequireRole allowedRoles={["admin", "bodeguero"]} />,
            children: [
              {
                index: true,
                element: <Alertas />,
              },
            ],
          },
          {
            path: "proyecciones",
            element: <RequireRole allowedRoles={["admin"]} />,
            children: [
              {
                index: true,
                element: <Proyecciones />,
              },
            ],
          },
          {
            path: "ventas",
            element: <RequireRole allowedRoles={["admin", "ventas"]} />,
            children: [
              {
                index: true,
                element: <Ventas />,
              },
            ],
          },
          {
            path: "lotes",
            element: <Navigate to="/inventario" replace />,
          },
          {
            path: "clima",
            element: <RequireRole allowedRoles={["admin", "bodeguero", "ventas"]} />,
            children: [
              {
                index: true,
                element: <Clima />,
              },
            ],
          },
          { path: "reportes", element: <RequireRole allowedRoles={["admin"]} />, children: [{ index: true, element: <Reportes /> }] },
          { path: "usuarios", element: <RequireRole allowedRoles={["admin"]} />, children: [{ index: true, element: <Usuarios /> }] },
          { path: "configuracion", element: <RequireRole allowedRoles={["admin", "bodeguero", "ventas"]} />, children: [{ index: true, element: <Configuracion /> }] },
        ],
      },
    ],
  },
  {
    path: "*",
    element: <Navigate to={localStorage.getItem("token") ? "/dashboard" : "/login"} replace />,
  },
]);

export default function App() {
  return (
    <>
      <Toaster
        position="top-right"
        reverseOrder={false}
        toastOptions={{
          style: {
            borderRadius: "10px",
            background: "#333",
            color: "#fff",
          },
        }}
      />
      <RouterProvider router={router} />
    </>
  );
}
