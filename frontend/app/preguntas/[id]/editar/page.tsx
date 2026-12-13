"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Spinner } from "@/components/ui/Spinner";
import { FormularioPregunta } from "@/features/preguntas/components/FormularioPregunta";
import { obtenerPreguntaPorId } from "@/features/preguntas/services/preguntaService";
import type { PreguntaDetalle } from "@/features/preguntas/types/pregunta";

function CargandoPreguntaShell() {
    return (
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 lg:px-8 flex flex-col gap-6">
            <PageHeader
                titulo="Modificar Pregunta"
                subtitulo="Editá los datos de la pregunta y sus ponderaciones de respuesta"
            />
            <div className="rounded-xl border border-slate-200/90 bg-white p-10 text-center shadow-2xs">
                <Spinner mensaje="Cargando datos de la pregunta..." />
            </div>
        </main>
    );
}

function EditarPreguntaContenido() {
    const params = useParams<{ id: string }>();
    const idParam = Array.isArray(params.id) ? params.id[0] : params.id;

    const [pregunta, setPregunta] = useState<PreguntaDetalle | null>(null);
    const [cargando, setCargando] = useState(Boolean(idParam));
    const [error, setError] = useState<string | null>(
        idParam ? null : "Identificador de pregunta inválido."
    );

    useEffect(() => {
        if (!idParam) {
            return;
        }

        let cancelado = false;

        obtenerPreguntaPorId(idParam)
            .then((detalle) => {
                if (!cancelado) {
                    setPregunta(detalle);
                }
            })
            .catch((err) => {
                if (!cancelado) {
                    const mensaje =
                        err instanceof Error
                            ? err.message
                            : "No se pudo cargar la pregunta solicitada.";
                    setError(mensaje);
                }
            })
            .finally(() => {
                if (!cancelado) {
                    setCargando(false);
                }
            });

        return () => {
            cancelado = true;
        };
    }, [idParam]);

    if (cargando) {
        return <CargandoPreguntaShell />;
    }

    if (error || !pregunta) {
        return (
            <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 lg:px-8 flex flex-col gap-6">
                <PageHeader titulo="Modificar Pregunta" />
                <div
                    role="alert"
                    className="flex flex-col gap-4 rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800 shadow-2xs sm:flex-row sm:items-center sm:justify-between"
                >
                    <div className="flex items-center gap-2.5">
                        <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
                        <span>
                            {error ?? "No se encontró la pregunta solicitada."}
                        </span>
                    </div>
                    <Link
                        href="/preguntas"
                        className="inline-flex shrink-0 items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                        Volver a Preguntas
                    </Link>
                </div>
            </main>
        );
    }

    return <FormularioPregunta modo="edicion" preguntaInicial={pregunta} />;
}

export default function EditarPreguntaPage() {
    return (
        <Suspense fallback={<CargandoPreguntaShell />}>
            <EditarPreguntaContenido />
        </Suspense>
    );
}
