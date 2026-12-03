import { clsx } from "clsx"
import { twMerge } from "tailwind-merge"

// Junta clases de Tailwind y, si dos chocan (ej. "px-2" y "px-4"), se queda con la última
export function cn(...inputs) {
  return twMerge(clsx(inputs))
}
