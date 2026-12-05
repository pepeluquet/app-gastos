import { ListaGastosFijos } from "@/components/ListaGastosFijos"
import { TarjetaDolar } from "@/components/TarjetaDolar"

export function PantallaFijos({ usuario }) {
  return (
    <div>
      <h1 className="text-2xl font-semibold">Gastos fijos</h1>
      <TarjetaDolar uid={usuario.uid} />
      <ListaGastosFijos uid={usuario.uid} />
    </div>
  )
}
