import React from "react";

export type TipoAlerta = "error" | "exito" | "advertencia" | "info";

interface AlertaProps {
    tipo: TipoAlerta;
    titulo?: string;
    mensaje: string;
    detalles?: string[];
    onCerrar?: () => void;
    className?: string;
}

const ESTILOS_POR_TIPO: Record<TipoAlerta, string> = {
    error: "border-red-600 bg-red-50 text-red-900",
    exito: "border-emerald-600 bg-emerald-50 text-emerald-900",
    advertencia: "border-amber-500 bg-amber-50 text-amber-900",
    info: "border-[#1A365D] bg-slate-100 text-[#1A365D]",
};

/**
 * Componente reutilizable para mostrar mensajes de error, éxito, advertencia o
 * información al usuario sin superponerse a los campos ni botones del formulario.
 */
export function Alerta({
    tipo,
    titulo,
    mensaje,
    detalles,
    onCerrar,
    className = "",
}: AlertaProps) {
    const rol = tipo === "error" || tipo === "advertencia" ? "alert" : "status";

    return (
        <div
            role={rol}
            className={`rounded-md border-l-4 px-4 py-3 text-sm shadow-sm ${ESTILOS_POR_TIPO[tipo]} ${className}`}
        >
            <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                    {titulo && <p className="font-semibold">{titulo}</p>}
                    <p>{mensaje}</p>
                    {detalles && detalles.length > 0 && (
                        <ul className="mt-1 list-disc pl-5 space-y-0.5 text-xs sm:text-sm">
                            {detalles.map((detalle, indice) => (
                                <li key={`${indice}-${detalle}`}>{detalle}</li>
                            ))}
                        </ul>
                    )}
                </div>

                {onCerrar && (
                    <button
                        type="button"
                        onClick={onCerrar}
                        className="shrink-0 rounded px-2 py-0.5 text-xs font-semibold opacity-75 transition hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-current"
                        aria-label="Cerrar aviso"
                    >
                        Cerrar
                    </button>
                )}
            </div>
        </div>
    );
}
