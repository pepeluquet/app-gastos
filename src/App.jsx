import { Navigate, Route, Routes } from "react-router"
import { AvisoSinConexion } from "@/components/AvisoSinConexion"
import { BarraSuperior } from "@/components/BarraSuperior"
import { FormularioCompra } from "@/components/FormularioCompra"
import { FormularioGastoFijo } from "@/components/FormularioGastoFijo"
import { Navegacion } from "@/components/Navegacion"
import { PantallaCuotas } from "@/components/PantallaCuotas"
import { PantallaFijos } from "@/components/PantallaFijos"
import { PantallaImportar } from "@/components/PantallaImportar"
import { PantallaLogin } from "@/components/PantallaLogin"
import { PantallaAnual } from "@/components/PantallaAnual"
import { PantallaMes } from "@/components/PantallaMes"
import { PantallaResumenes } from "@/components/PantallaResumenes"
import { useUsuario } from "@/hooks/useUsuario"

function MensajeCentrado({ children, esError = false }) {
  return (
    <main className="flex min-h-svh items-center justify-center p-6 text-center">
      <p role={esError ? "alert" : undefined} className={esError ? "text-destructive" : "text-muted-foreground"}>
        {children}
      </p>
    </main>
  )
}

function App() {
  const { usuario, cargando, error } = useUsuario()

  if (cargando) return <MensajeCentrado>Cargando…</MensajeCentrado>
  if (error) return <MensajeCentrado esError>{error}</MensajeCentrado>
  if (!usuario) return <PantallaLogin />

  return (
    // min-h-svh + flex-1: la zona de abajo ocupa todo el alto, así el menú lateral llega hasta el final
    <div className="flex min-h-svh flex-col">
      <BarraSuperior usuario={usuario} />
      <AvisoSinConexion />
      <div className="mx-auto flex w-full max-w-5xl flex-1">
        <Navegacion />
        {/* En el celular, pb-24 deja lugar para que la barra de abajo no tape el contenido */}
        <main className="min-w-0 flex-1 p-4 pb-24 md:pb-4">
          <Routes>
            <Route path="/" element={<PantallaMes usuario={usuario} />} />
            <Route path="/mes/:mesId" element={<PantallaMes usuario={usuario} />} />
            <Route path="/fijos" element={<PantallaFijos usuario={usuario} />} />
            <Route path="/fijos/nuevo" element={<FormularioGastoFijo usuario={usuario} />} />
            <Route path="/fijos/:id" element={<FormularioGastoFijo usuario={usuario} />} />
            <Route path="/cuotas" element={<PantallaCuotas usuario={usuario} />} />
            <Route path="/cuotas/nueva" element={<FormularioCompra usuario={usuario} />} />
            <Route path="/cuotas/:id" element={<FormularioCompra usuario={usuario} />} />
            <Route path="/resumenes" element={<PantallaResumenes usuario={usuario} />} />
            <Route path="/resumenes/:mesId" element={<PantallaResumenes usuario={usuario} />} />
            <Route path="/anual" element={<PantallaAnual usuario={usuario} />} />
            <Route path="/anual/:anio" element={<PantallaAnual usuario={usuario} />} />
            <Route path="/importar" element={<PantallaImportar usuario={usuario} />} />
            {/* Cualquier dirección que no existe vuelve al mes */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

export default App
