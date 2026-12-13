import React from "react";
import { User } from "lucide-react";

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
        ? nombreCandidato.trim()
        : null;

    return (
        <div className="mx-auto w-full max-w-4xl px-4 pt-6 sm:px-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[26px]">
                        {titulo}
                    </h1>
                    {subtitulo && (
                        <p className="mt-1 text-sm text-slate-500">
                            {subtitulo}
                        </p>
                    )}
                </div>

                {etiquetaUsuario && (
                    <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs">
                        <User className="h-3.5 w-3.5 text-indigo-600" />
                        <span>{etiquetaUsuario}</span>
                    </span>
                )}
            </div>
        </div>
    );
}
