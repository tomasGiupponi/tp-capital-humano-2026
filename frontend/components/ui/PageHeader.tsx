import React from "react";

interface PageHeaderProps {
    titulo: string;
    subtitulo?: string;
    badge?: string;
    acciones?: React.ReactNode;
}

/**
 * Encabezado limpio y homogéneo para todas las pantallas del panel de gestión.
 */
export function PageHeader({
    titulo,
    subtitulo,
    badge,
    acciones,
}: PageHeaderProps) {
    return (
        <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[26px]">
                        {titulo}
                    </h1>
                    {badge && (
                        <span className="inline-flex items-center rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                            {badge}
                        </span>
                    )}
                </div>
                {subtitulo && (
                    <p className="mt-1 text-sm text-slate-500">{subtitulo}</p>
                )}
            </div>
            {acciones && (
                <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                    {acciones}
                </div>
            )}
        </div>
    );
}
