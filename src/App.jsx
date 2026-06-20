import {
  createBrowserRouter,
  RouterProvider,
  Navigate,
} from "react-router-dom";
import Login from "./views/Login";
import MainLayout from "./components/MainLayout";
import Dashboard from "./views/Dashboard";
import Inventario from "./views/Inventario"; // 1. Importamos la nueva vista de inventario

const router = createBrowserRouter([
  {
    path: "/login",
    element: <Login />,
  },
  {
    // Todas las rutas internas del sistema se anidan aquí adentro
    path: "/",
    element: <MainLayout />,
    children: [
      {
        // Esto hace que si entran a "/", los mande por defecto al dashboard
        index: true,
        element: <Navigate to="/dashboard" replace />,
      },
      {
        path: "dashboard",
        element: <Dashboard />,
      },
      {
        path: "inventario", // 2. Registramos la subruta para el inventario
        element: <Inventario />,
      },
      /* En el futuro, aquí agregaremos las que faltan de AgroTech:
        { path: "ventas", element: <Ventas /> },
        { path: "lotes", element: <Lotes /> },
        { path: "alertas", element: <Alertas /> }
      */
    ],
  },
  {
    // Captura cualquier ruta que no exista y asegura que no rompa el flujo
    path: "*",
    element: <Navigate to="/login" replace />,
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
