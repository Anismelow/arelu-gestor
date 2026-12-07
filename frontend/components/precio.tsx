import { formatearEuros, partirPrecio } from "@/lib/formato";

type Props = {
  valor: number;
  /** "kg", "L", "h"... se pinta como "€/kg" */
  unidad?: string;
  tamano?: "sm" | "md" | "lg";
  className?: string;
};

/**
 * Un precio con forma de etiqueta de mercado: los céntimos pequeños y arriba (4,⁸⁰ €).
 * Se lee de un vistazo, como en la balda del súper.
 */
export function Precio({ valor, unidad, tamano = "md", className = "" }: Props) {
  const { enteros, centimos } = partirPrecio(valor);
  const textoCompleto = `${formatearEuros(valor)}${unidad ? ` por ${unidad}` : ""}`;

  return (
    <span className={`precio precio-${tamano} ${className}`} role="img" aria-label={textoCompleto}>
      <span>{enteros}</span>
      <span className="precio-centimos">,{centimos}</span>
      <span className="precio-moneda">
        €{unidad && <span className="precio-unidad">/{unidad}</span>}
      </span>
    </span>
  );
}
