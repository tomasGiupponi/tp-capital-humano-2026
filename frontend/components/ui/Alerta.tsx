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
    error: "border-rose-200 bg-rose-50/90 text-rose-900",
    exito: "border-emerald-200 bg-emerald-50/90 text-emerald-900",
    advertencia: "border-amber-200 bg-amber-50/90 text-amber-900",
    info: "border-indigo-200 bg-indigo-50/90 text-indigo-900",
};

const ACENTO_POR_TIPO: Record<TipoAlerta, string> = {
    error: "bg-rose-500",
    exito: "bg-emerald-500",
    advertencia: "bg-amber-500",
    info: "bg-indigo-500",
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
            className={`relative overflow-hidden rounded-xl border px-4 py-3.5 text-sm shadow-2xs ${ESTILOS_POR_TIPO[tipo]} ${className}`}
        >
            <span
                aria-hidden="true"
                className={`absolute inset-y-0 left-0 w-1 ${ACENTO_POR_TIPO[tipo]}`}
            />
            <div className="flex items-start justify-between gap-3 pl-1.5">
                <div className="space-y-1">
                    {titulo && <p className="font-semibold">{titulo}</p>}
                    <p className="leading-relaxed">{mensaje}</p>
                    {detalles && detalles.length > 0 && (
                        <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-xs sm:text-sm">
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
                        className="shrink-0 cursor-pointer rounded-lg border border-current/20 bg-white/60 px-2.5 py-1 text-xs font-semibold transition hover:bg-white focus:outline-none focus:ring-2 focus:ring-current"
                        aria-label="Cerrar aviso"
                    >
                        Cerrar
                    </button>
                )}
            </div>
        </div>
    );
}
