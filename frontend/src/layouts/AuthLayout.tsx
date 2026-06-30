import type { ReactNode } from 'react';

interface AuthLayoutProps {
  children: ReactNode;
}

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen">
      {/* Panel izquierdo — branding */}
      <div className="relative hidden w-1/2 overflow-hidden bg-gradient-to-br from-primary-800 via-primary-700 to-primary-900 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: `radial-gradient(circle at 25% 25%, white 1px, transparent 1px),
                              radial-gradient(circle at 75% 75%, white 1px, transparent 1px)`,
            backgroundSize: '40px 40px',
          }}
        />
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 backdrop-blur-sm">
              <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
                <circle cx="12" cy="9" r="4" stroke="white" strokeWidth="1.5" />
                <path d="M6 20c0-3.3 2.7-6 6-6s6 2.7 6 6" stroke="white" strokeWidth="1.5" />
                <circle cx="17" cy="7" r="2.5" fill="#C4B5FD" />
              </svg>
            </div>
            <div>
              <p className="text-xl font-bold text-white">GemelaAI</p>
              <p className="text-sm text-primary-200">Gemelas Digitales</p>
            </div>
          </div>
        </div>

        <div className="relative z-10">
          <h2 className="text-3xl font-bold leading-tight text-white">
            Inteligencia Artificial al servicio de la salud femenina
          </h2>
          <p className="mt-4 max-w-md text-primary-100">
            Crea gemelos digitales de tus pacientes para análisis preventivos
            informativos respaldados por IA.
          </p>
        </div>

        <p className="relative z-10 text-xs text-primary-300">
          © 2026 GemelaAI — Proyecto académico demostrativo
        </p>
      </div>

      {/* Panel derecho — formulario */}
      <div className="flex w-full flex-col items-center justify-center bg-white px-6 py-12 lg:w-1/2">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
