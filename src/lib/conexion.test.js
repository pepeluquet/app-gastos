import { describe, expect, it, vi } from "vitest"
import { guardarSinTrabar } from "./conexion"

describe("guardarSinTrabar", () => {
  it("con conexión devuelve la misma escritura (se espera al servidor)", async () => {
    const escritura = Promise.resolve("listo")
    expect(guardarSinTrabar(escritura, () => true)).toBe(escritura)
  })

  it("sin conexión termina enseguida aunque la escritura siga pendiente", async () => {
    const pendiente = new Promise(() => {}) // nunca termina, como sin señal
    await expect(guardarSinTrabar(pendiente, () => false)).resolves.toBeUndefined()
  })

  it("sin conexión, si después falla, lo anota en la consola y no rompe la pantalla", async () => {
    const consola = vi.spyOn(console, "error").mockImplementation(() => {})
    let fallar
    const escritura = new Promise((_, reject) => (fallar = reject))
    await guardarSinTrabar(escritura, () => false)
    fallar({ code: "permission-denied", message: "no" })
    await Promise.resolve()
    expect(consola).toHaveBeenCalled()
    consola.mockRestore()
  })
})
