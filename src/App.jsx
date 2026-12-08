import { lazy, Suspense } from "react"
import { Navigate, Route, Routes } from "react-router"
import { AvisoSinConexion } from "@/components/AvisoSinConexion"
import { BarraSuperior } from "@/components/BarraSuperior"
import { Navegacion } from "@/components/Navegacion"
import { PantallaLogin } from "@/components/PantallaLogin"
import { PantallaMes } from "@/components/PantallaMes"
import { useUsuario } from "@/hooks/useUsuario"
import { perfilDe, tieneSeccion } from "@/lib/perfiles"

// La pantalla del mes (la de inicio) viene en el archivo principal. Las demás se descargan
// recién la primera vez que se abren: así la app arranca con menos JavaScript.
// lazy() necesita un "export default"; nuestras pantallas exportan con nombre, por eso el .then.
function cargarPantalla(importar, nombre) {
  return lazy(() => importar().then((modulo) => ({ default: modulo[nombre] })))
}

const PantallaFijos = cargarPantalla(() => import("@/components/PantallaFijos"), "PantallaFijos")
const FormularioGastoFijo = cargarPantalla(() => import("@/components/FormularioGastoFijo"), "FormularioGastoFijo")
const PantallaCuotas = cargarPantalla(() => import("@/components/PantallaCuotas"), "PantallaCuotas")
const FormularioCompra = cargarPantalla(() => import("@/components/FormularioCompra"), "FormularioCompra")
const PantallaResumenes = cargarPantalla(() => import("@/components/PantallaResumenes"), "PantallaResumenes")
const PantallaAnual = cargarPantalla(() => import("@/components/PantallaAnual"), "PantallaAnual")
const FormularioGastoSuelto = cargarPantalla(() => import("@/components/FormularioGastoSuelto"), "FormularioGastoSuelto")
const PantallaInversiones = cargarPantalla(() => import("@/components/PantallaInversiones"), "PantallaInversiones")
const FormularioInversion = cargarPantalla(() => import("@/components/FormularioInversion"), "FormularioInversion")
const PantallaImportar = cargarPantalla(() => import("@/components/PantallaImportar"), "PantallaImportar")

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

  // Cada cuenta ve las secciones de su perfil (perfiles.js). Una que no tiene, aunque se escriba
  // la dirección a mano, vuelve al mes.
  const perfil = perfilDe(usuario.uid)
  const soloSi = (seccion, pantalla) => (tieneSeccion(perfil, seccion) ? pantalla : <Navigate to="/" replace />)

  return (
    // min-h-svh + flex-1: la zona de abajo ocupa todo el alto, así el menú lateral llega hasta el final
    <div className="flex min-h-svh flex-col">
      <BarraSuperior usuario={usuario} />
      <AvisoSinConexion />
      <div className="mx-auto flex w-full max-w-5xl flex-1">
        <Navegacion perfil={perfil} />
        {/* En el celular, pb-24 deja lugar para que la barra de abajo no tape el contenido */}
        <main className="min-w-0 flex-1 p-4 pb-24 md:pb-4">
          {/* Mientras se descarga una pantalla por primera vez */}
          <Suspense fallback={<p className="text-muted-foreground">Cargando…</p>}>
            <Routes>
              <Route path="/" element={<PantallaMes usuario={usuario} />} />
              <Route path="/mes/:mesId" element={<PantallaMes usuario={usuario} />} />
              <Route path="/mes/:mesId/gasto/nuevo" element={<FormularioGastoSuelto usuario={usuario} />} />
              <Route path="/mes/:mesId/gasto/:itemId" element={<FormularioGastoSuelto usuario={usuario} />} />
              <Route path="/fijos" element={<PantallaFijos usuario={usuario} />} />
              <Route path="/fijos/nuevo" element={<FormularioGastoFijo usuario={usuario} />} />
              <Route path="/fijos/:id" element={<FormularioGastoFijo usuario={usuario} />} />
              <Route path="/cuotas" element={<PantallaCuotas usuario={usuario} />} />
              <Route path="/cuotas/nueva" element={<FormularioCompra usuario={usuario} />} />
              <Route path="/cuotas/:id" element={<FormularioCompra usuario={usuario} />} />
              <Route path="/resumenes" element={soloSi("resumenes", <PantallaResumenes usuario={usuario} />)} />
              <Route path="/resumenes/:mesId" element={soloSi("resumenes", <PantallaResumenes usuario={usuario} />)} />
              <Route path="/anual" element={<PantallaAnual usuario={usuario} />} />
              <Route path="/anual/:anio" element={<PantallaAnual usuario={usuario} />} />
              <Route path="/inversiones" element={soloSi("inversiones", <PantallaInversiones usuario={usuario} />)} />
              <Route path="/inversiones/nueva" element={soloSi("inversiones", <FormularioInversion usuario={usuario} />)} />
              <Route path="/inversiones/:id" element={soloSi("inversiones", <FormularioInversion usuario={usuario} />)} />
              <Route path="/importar" element={soloSi("importar", <PantallaImportar usuario={usuario} />)} />
              {/* Cualquier dirección que no existe vuelve al mes */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>
      </div>
    </div>
  )
}

export default App
