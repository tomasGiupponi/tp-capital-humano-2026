import React from "react";
import { AlertCircle, CheckCircle2, Clock, Lock } from "lucide-react";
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

// Elige color, ícono y recomendación según por qué se bloqueó el cuestionario
function obtenerEstilosPorMotivo(motivo: MotivoBloqueoCuestionario): {
    contenedor: string;
    insignia: string;
    recomendacion: string;
    Icono: React.ComponentType<{ className?: string }>;
} {
    switch (motivo) {
        case "PLAZO_VENCIDO":
            return {
                contenedor: "border-amber-200 bg-amber-50/90 text-amber-950",
                insignia: "bg-amber-100 text-amber-800 ring-amber-200",
                recomendacion:
                    "El período habilitado para iniciar la evaluación caducó. Comunicate con la consultora si necesitás una nueva asignación.",
                Icono: Clock,
            };
        case "MAXIMO_ACCESOS":
            return {
                contenedor: "border-rose-200 bg-rose-50/90 text-rose-950",
                insignia: "bg-rose-100 text-rose-800 ring-rose-200",
                recomendacion:
                    "Superaste la cantidad máxima de ingresos permitidos para retomar el cuestionario.",
                Icono: Lock,
            };
        case "TIEMPO_AGOTADO":
            return {
                contenedor: "border-rose-200 bg-rose-50/90 text-rose-950",
                insignia: "bg-rose-100 text-rose-800 ring-rose-200",
                recomendacion:
                    "El cronómetro de resolución del examen llegó a su límite desde tu primer ingreso.",
                Icono: Clock,
            };
        case "YA_COMPLETADO":
            return {
                contenedor: "border-indigo-200 bg-indigo-50/90 text-indigo-950",
                insignia: "bg-indigo-100 text-indigo-800 ring-indigo-200",
                recomendacion:
                    "Tus respuestas ya fueron registradas exitosamente. No se requiere ninguna acción adicional.",
                Icono: CheckCircle2,
            };
        case "CLAVE_NO_ENCONTRADA":
        case "VALIDACION":
            return {
                contenedor: "border-slate-200 bg-slate-100/90 text-slate-900",
                insignia: "bg-slate-200 text-slate-800 ring-slate-300",
                recomendacion:
                    "Revisá que la clave alfanumérica de 8 caracteres coincida exactamente con la provista por el consultor.",
                Icono: AlertCircle,
            };
        default:
            return {
                contenedor: "border-rose-200 bg-rose-50/90 text-rose-950",
                insignia: "bg-rose-100 text-rose-800 ring-rose-200",
                recomendacion:
                    "No es posible continuar con este cuestionario. Verificá el estado con el consultor asignado.",
                Icono: AlertCircle,
            };
    }
}

export function AlertaBloqueoCuestionario({
    motivo,
    titulo,
    mensaje,
    estadoResultante,
}: AlertaBloqueoCuestionarioProps) {
    const { contenedor, insignia, recomendacion, Icono } =
        obtenerEstilosPorMotivo(motivo);

    return (
        <div
            role="alert"
            className={`rounded-xl border p-4 shadow-2xs ${contenedor}`}
        >
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-2 text-sm font-semibold">
                    <Icono className="h-4 w-4 shrink-0" />
                    <span>{titulo}</span>
                </p>
                {estadoResultante && (
                    <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ring-1 ${insignia}`}
                    >
                        Estado: {estadoResultante}
                    </span>
                )}
            </div>
            <p className="mt-1.5 text-sm leading-relaxed">{mensaje}</p>
            <p className="mt-2 text-xs opacity-80">{recomendacion}</p>
        </div>
    );
}
