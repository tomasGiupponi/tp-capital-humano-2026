import React from "react";

interface CuestionarioHeaderProps {
    titulo: string;
    subtitulo?: string;
    nombreCandidato?: string | null;
}

export function CuestionarioHeader({
    titulo,
    subtitulo,
    nombreCandidato,
}: CuestionarioHeaderProps) {
    const etiquetaUsuario = nombreCandidato?.trim()
        ? `Candidato: ${nombreCandidato.trim()}`
        : "Usuario: Candidato";

    return (
        <header className="w-full bg-[#1A365D] text-[#FFFFFF] shadow-sm">
            <div className="mx-auto max-w-6xl px-6 pt-3 pb-6">
                <div className="flex items-start justify-between gap-4">
                    <div className="leading-tight">
                        <p className="text-[11px] font-normal text-white/70">
                            Consultora
                        </p>
                        <p className="text-sm font-semibold tracking-tight text-[#FFFFFF]">
                            Capit@l Humano
                        </p>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-white/90">
                        <svg
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={1.8}
                            className="h-4 w-4"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.5 20.118a7.5 7.5 0 0 1 15 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.5-1.632Z"
                            />
                        </svg>
                        <span>{etiquetaUsuario}</span>
                    </div>
                </div>

                <h1 className="mt-2 text-center text-2xl font-normal tracking-tight text-[#FFFFFF] sm:text-3xl">
                    {titulo}
                </h1>
                {subtitulo && (
                    <p className="mt-1 text-center text-xs text-white/80 sm:text-sm">
                        {subtitulo}
                    </p>
                )}
            </div>
        </header>
    );
}
