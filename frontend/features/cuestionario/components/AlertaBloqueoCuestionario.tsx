import React from "react";
import type {
    MotivoBloqueoCuestionario,
    NombreEstadoCuestionario,
} from "../types/cuestionario";

interface AlertaBloqueoCuestionarioProps {
    motivo: MotivoBloqueoCuestionario;
    titulo: string;
    mensaje: string;
    estadoResultante?: NombreEstadoCuestionario | null;
}

// Elige color y recomendación según por qué se bloqueó el cuestionario
function obtenerEstilosPorMotivo(motivo: MotivoBloqueoCuestionario): {
    contenedor: string;
    insignia: string;
    recomendacion: string;
} {
    switch (motivo) {
        case "PLAZO_VENCIDO":
            return {
                contenedor: "border-l-4 border-amber-700 bg-amber-50 text-amber-950",
                insignia: "bg-amber-200 text-amber-900",
                recomendacion:
                    "El período habilitado para iniciar la evaluación caducó. Comunicate con la consultora si necesitás una nueva asignación.",
            };
        case "MAXIMO_ACCESOS":
            return {
                contenedor: "border-l-4 border-red-800 bg-red-50 text-red-950",
                insignia: "bg-red-200 text-red-900",
                recomendacion:
                    "Superaste la cantidad máxima de ingresos permitidos para retomar el cuestionario.",
            };
        case "TIEMPO_AGOTADO":
            return {
                contenedor: "border-l-4 border-rose-700 bg-rose-50 text-rose-950",
                insignia: "bg-rose-200 text-rose-900",
                recomendacion:
                    "El cronómetro de resolución del examen llegó a su límite desde tu primer ingreso.",
            };
        case "YA_COMPLETADO":
            return {
                contenedor: "border-l-4 border-[#1A365D] bg-blue-50 text-slate-900",
                insignia: "bg-blue-200 text-[#1A365D]",
                recomendacion:
                    "Tus respuestas ya fueron registradas exitosamente. No se requiere ninguna acción adicional.",
            };
        case "CLAVE_NO_ENCONTRADA":
        case "VALIDACION":
            return {
                contenedor: "border-l-4 border-neutral-700 bg-neutral-100 text-neutral-900",
                insignia: "bg-neutral-300 text-neutral-900",
                recomendacion:
                    "Revisá que la clave alfanumérica de 8 caracteres coincida exactamente con la provista por el consultor.",
            };
        default:
            return {
                contenedor: "border-l-4 border-red-700 bg-red-50 text-red-950",
                insignia: "bg-red-200 text-red-900",
                recomendacion:
                    "No es posible continuar con este cuestionario. Verificá el estado con el consultor asignado.",
            };
    }
}

export function AlertaBloqueoCuestionario({
    motivo,
    titulo,
    mensaje,
    estadoResultante,
}: AlertaBloqueoCuestionarioProps) {
    const estilos = obtenerEstilosPorMotivo(motivo);

    return (
        <div
            role="alert"
            className={`rounded-md p-4 shadow-xs ${estilos.contenedor}`}
        >
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold">{titulo}</p>
                {estadoResultante && (
                    <span
                        className={`rounded px-2 py-0.5 text-[11px] font-semibold tracking-wide ${estilos.insignia}`}
                    >
                        Estado: {estadoResultante}
                    </span>
                )}
            </div>
            <p className="mt-1.5 text-sm">{mensaje}</p>
            <p className="mt-2 text-xs opacity-85">{estilos.recomendacion}</p>
        </div>
    );
}
