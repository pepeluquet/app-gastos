import { mesActual, nombreMes } from "@/lib/fechas"

export function PantallaMes() {
  const mes = mesActual()

  return (
    <main className="mx-auto max-w-3xl p-4">
      <h1 className="text-2xl font-semibold">{nombreMes(mes)}</h1>
      <section className="mt-6 rounded-lg border bg-card p-8 text-center">
        <p className="font-medium">Todavía no hay gastos este mes</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Cuando cargues tus gastos fijos, van a aparecer acá.
        </p>
      </section>
    </main>
  )
}
