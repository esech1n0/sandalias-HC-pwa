"use client";

// ==============================================================================
// Decoraciones navideñas (solo visuales)
// - Todas son decorativas: aria-hidden y pointer-events-none, nunca bloquean
//   un toque ni un clic sobre botones o campos.
// - Respetan "reducir movimiento" del sistema (ver globals.css).
// - Se muestran únicamente cuando useChristmas().active es verdadero.
// ==============================================================================

const FLAKE_COUNT = 28;

// Valores pseudoaleatorios deterministas: mismos copos en cada render.
function seeded(i: number, salt: number): number {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

const FLAKES = Array.from({ length: FLAKE_COUNT }, (_, i) => ({
  left: seeded(i, 1) * 100,
  size: 3 + seeded(i, 2) * 5,
  duration: 9 + seeded(i, 3) * 10,
  delay: -seeded(i, 4) * 18,
  drift: (seeded(i, 5) - 0.5) * 60,
  opacity: 0.45 + seeded(i, 6) * 0.5,
}));

interface SnowfallProps {
  /** "fixed" cubre la ventana; "absolute" cubre el contenedor padre (relative). */
  position?: "fixed" | "absolute";
  /** Copos blancos sobre fondos oscuros o fotos (por ejemplo, el login). */
  variant?: "auto" | "white";
  className?: string;
}

export function Snowfall({ position = "fixed", variant = "auto", className = "" }: SnowfallProps) {
  return (
    <div
      aria-hidden="true"
      className={`hc-snowfall ${variant === "white" ? "hc-snow-white" : ""} ${position} inset-0 overflow-hidden pointer-events-none select-none ${className}`}
    >
      {FLAKES.map((f, i) => (
        <span
          key={i}
          className="hc-snowflake"
          style={
            {
              left: `${f.left}%`,
              width: `${f.size}px`,
              height: `${f.size}px`,
              opacity: f.opacity,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
              "--hc-drift": `${f.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

/**
 * Posición del gorro sobre el logo "HC" (logo cuadrado). Se usan porcentajes del
 * tamaño del logo para que el gorro quede apoyado sobre el asta izquierda de la H
 * en cualquier tamaño (header, menú lateral, login).
 */
export const LOGO_HAT_CLASS = "absolute left-[10%] -top-[30%] w-[60%] h-auto -rotate-[14deg]";

interface SantaHatProps {
  className?: string;
}

/** Gorro navideño pequeño para colocar sobre la esquina de un logo. */
export function SantaHat({ className = "" }: SantaHatProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 56"
      className={`pointer-events-none select-none drop-shadow-sm ${className}`}
    >
      {/* Cuerpo del gorro */}
      <path d="M8 44 C14 22 30 6 48 8 C56 9 60 16 58 24 C52 18 44 20 40 30 L36 44 Z" fill="#d42a2a" />
      <path d="M40 30 C44 20 52 18 58 24 C56 20 50 17 44 20 C41 22 40 26 40 30 Z" fill="#a91e1e" />
      {/* Borde de peluche */}
      <rect x="4" y="40" width="38" height="11" rx="5.5" fill="#ffffff" />
      <rect x="4" y="40" width="38" height="11" rx="5.5" fill="none" stroke="#e2e8f0" strokeWidth="1" />
      {/* Pompón */}
      <circle cx="58" cy="26" r="6" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />
    </svg>
  );
}

const LIGHT_COLORS = ["#f5c542", "#ffffff", "#e23b3b", "#f5c542", "#3fa66b", "#ffffff"];
const LIGHT_SPACING = 34;

/** Guirnalda de luces delgada para el borde inferior del header. */
export function ChristmasGarland({ className = "" }: { className?: string }) {
  const count = 60; // suficiente para pantallas muy anchas; el exceso se recorta
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none overflow-hidden h-3 ${className}`}
    >
      <svg width={count * LIGHT_SPACING} height="12" className="block">
        {/* Cable continuo: cada tramo es una curva "Q" que cuelga entre dos ganchos */}
        <path
          d={
            "M 0 1" +
            Array.from({ length: count }, (_, i) => {
              const x = i * LIGHT_SPACING;
              return ` Q ${x + LIGHT_SPACING / 2} 7 ${x + LIGHT_SPACING} 1`;
            }).join("")
          }
          fill="none"
          className="text-slate-600 dark:text-slate-400"
          stroke="currentColor"
          strokeOpacity="0.7"
          strokeWidth="1.2"
        />
        {Array.from({ length: count }, (_, i) => (
          <ellipse
            key={i}
            className="hc-light"
            cx={i * LIGHT_SPACING + LIGHT_SPACING / 2}
            cy="8"
            rx="2.6"
            ry="3.4"
            fill={LIGHT_COLORS[i % LIGHT_COLORS.length]}
            style={{ animationDelay: `${(i % 5) * 0.6}s` }}
          />
        ))}
      </svg>
    </div>
  );
}
