import React from "react";

interface SpinnerProps {
    mensaje?: string;
    tamanio?: "sm" | "md" | "lg";
    className?: string;
}

const TAMANIOS: Record<"sm" | "md" | "lg", string> = {
    sm: "h-4 w-4 border-2",
    md: "h-6 w-6 border-2",
    lg: "h-9 w-9 border-[3px]",
};

/**
 * Indicador visual de carga reutilizable para operaciones asíncronas.
 */
export function Spinner({
    mensaje,
    tamanio = "md",
    className = "",
}: SpinnerProps) {
    return (
        <div
            role="status"
            aria-live="polite"
            className={`inline-flex items-center gap-2.5 text-sm text-[#1A365D] ${className}`}
        >
            <span
                aria-hidden="true"
                className={`inline-block animate-spin rounded-full border-[#1A365D]/25 border-t-[#1A365D] ${TAMANIOS[tamanio]}`}
            />
            {mensaje && <span className="font-medium">{mensaje}</span>}
        </div>
    );
}
