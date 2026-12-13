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
            className={`inline-flex items-center gap-2.5 text-sm text-indigo-600 ${className}`}
        >
            <span
                aria-hidden="true"
                className={`inline-block animate-spin rounded-full border-current/25 border-t-current ${TAMANIOS[tamanio]}`}
            />
            {mensaje && <span className="font-medium">{mensaje}</span>}
        </div>
    );
}
