import { TarjetaDolar } from "@/components/TarjetaDolar"

export function PantallaFijos({ usuario }) {
  return (
    <div>
      <h1 className="text-2xl font-semibold">Gastos fijos</h1>
      <TarjetaDolar uid={usuario.uid} />
      <section className="mt-6 rounded-lg border bg-card p-8 text-center">
        <p className="font-medium">Todavía no cargaste gastos fijos</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Son los gastos que se repiten todos los meses, como Internet o la luz.
        </p>
      </section>
    </div>
  )
}
