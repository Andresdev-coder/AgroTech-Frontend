import {
  createBrowserRouter,
  RouterProvider,
  Navigate,
} from "react-router-dom";
import { Toaster } from "react-hot-toast"; // 👈 1. Importamos el Toaster
import Login from "./views/Login";
import MainLayout from "./components/MainLayout";
import Dashboard from "./views/Dashboard";
import Inventario from "./views/Inventario";

const router = createBrowserRouter([
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/",
    element: <MainLayout />,
    children: [
      {
        index: true,
        element: <Navigate to="/dashboard" replace />,
      },
      {
        path: "dashboard",
        element: <Dashboard />,
      },
      {
        path: "inventario",
        element: <Inventario />,
      },
    ],
  },
  {
    path: "*",
    element: <Navigate to="/login" replace />,
  },
]);

export default function App() {
  return (
    <>
      {/* 👈 2. El contenedor global de Toasts se renderiza aquí */}
      <Toaster 
        position="top-right" 
        reverseOrder={false} 
        toastOptions={{
          style: {
            borderRadius: '10px',
            background: '#333',
            color: '#fff',
          },
        }}
      />
      <RouterProvider router={router} />
    </>
  );
}