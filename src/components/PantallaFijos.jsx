import { Plus } from "lucide-react"
import { Link } from "react-router"
import { ListaGastosFijos } from "@/components/ListaGastosFijos"
import { TarjetaCobros } from "@/components/TarjetaCobros"
import { TarjetaDolar } from "@/components/TarjetaDolar"
import { buttonVariants } from "@/components/ui/button"
import { perfilDe } from "@/lib/perfiles"

export function PantallaFijos({ usuario }) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Gastos fijos</h1>
        {/* Es un enlace con aspecto de botón: lleva a otra pantalla */}
        <Link to="/fijos/nuevo" className={buttonVariants()}>
          <Plus aria-hidden="true" />
          Agregar gasto fijo
        </Link>
      </div>
      <TarjetaDolar uid={usuario.uid} />
      <ListaGastosFijos uid={usuario.uid} />
      {/* Los cobros fijos (el alquiler de Mauri) son solo del perfil completo */}
      {perfilDe(usuario.uid).repartos && <TarjetaCobros uid={usuario.uid} />}
    </div>
  )
}
