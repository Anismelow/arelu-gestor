/** Iconos propios en SVG (sin librerías): mismo trazo y tamaño en todos. */

type PropsIcono = { className?: string };

function Svg({ className = "size-6", children }: PropsIcono & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function IconoInicio(props: PropsIcono) {
  return (
    <Svg {...props}>
      <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />
    </Svg>
  );
}

/** Tres barras que suben */
export function IconoVentas(props: PropsIcono) {
  return (
    <Svg {...props}>
      <path d="M4 20h16" />
      <path d="M7 16v-4M12 16V8M17 16V4.5" />
    </Svg>
  );
}

/** Una libreta de encargos */
export function IconoPedidos(props: PropsIcono) {
  return (
    <Svg {...props}>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4V3h6v1" />
      <path d="M8.5 9.5h7M8.5 13.5h7M8.5 17.5h4" />
    </Svg>
  );
}

/** Un saco de harina */
export function IconoIngredientes(props: PropsIcono) {
  return (
    <Svg {...props}>
      <path d="M8 4h8l-1.2 3C17.6 8.6 19 11.4 19 14.5 19 18 16.5 20 13.5 20h-3C7.5 20 5 18 5 14.5 5 11.4 6.4 8.6 9.2 7z" />
      <path d="M9.2 7h5.6" />
      <path d="M10 13.5h4" />
    </Svg>
  );
}

/** Una tarta con vela */
export function IconoProductos(props: PropsIcono) {
  return (
    <Svg {...props}>
      <path d="M4 20h16" />
      <path d="M5 20v-6.5a1.5 1.5 0 0 1 1.5-1.5h11a1.5 1.5 0 0 1 1.5 1.5V20" />
      <path d="M5 15.5c1.2 1 2.3 1 3.5 0s2.3-1 3.5 0 2.3 1 3.5 0 2.3-1 3.5 0" />
      <path d="M12 12V8" />
      <path d="M12 4.5c.8.8.8 1.7 0 2.2-.8-.5-.8-1.4 0-2.2z" />
    </Svg>
  );
}

/** Una calculadora */
export function IconoCalcular(props: PropsIcono) {
  return (
    <Svg {...props}>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M8 7h8" />
      <path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01M8.5 15h.01M12 15h.01M15.5 15h.01M8.5 18h.01M12 18h.01M15.5 18h.01" strokeWidth={2.25} />
    </Svg>
  );
}

export function IconoQuitar(props: PropsIcono) {
  return (
    <Svg {...props}>
      <path d="M6 6l12 12M18 6 6 18" />
    </Svg>
  );
}

export function IconoAjustes(props: PropsIcono) {
  return (
    <Svg {...props}>
      <path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="12" r="2" />
      <circle cx="17" cy="17" r="2" />
    </Svg>
  );
}

export function IconoMas(props: PropsIcono) {
  return (
    <Svg {...props}>
      <path d="M12 5v14M5 12h14" />
    </Svg>
  );
}

export function IconoFlecha(props: PropsIcono) {
  return (
    <Svg {...props}>
      <path d="m9 6 6 6-6 6" />
    </Svg>
  );
}

export function IconoVolver(props: PropsIcono) {
  return (
    <Svg {...props}>
      <path d="m15 6-6 6 6 6" />
    </Svg>
  );
}
