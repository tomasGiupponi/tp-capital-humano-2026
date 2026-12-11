"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { FormularioPregunta } from "@/features/preguntas/components/FormularioPregunta";
import { PreguntasHeader } from "@/features/preguntas/components/PreguntasHeader";
import { obtenerPreguntaPorId } from "@/features/preguntas/services/preguntaService";
import type { PreguntaDetalle } from "@/features/preguntas/types/pregunta";

function CargandoPreguntaShell() {
    return (
        <div className="min-h-screen bg-[#FFFFFF] text-[#020202] flex flex-col">
            <PreguntasHeader titulo="Modificar pregunta" />
            <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-12">
                <div className="rounded-md border-l-4 border-[#1A365D] bg-[#DFDFDF] p-8 text-center text-sm text-neutral-700 shadow-sm">
                    Cargando datos de la pregunta...
                </div>
            </main>
        </div>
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
            <div className="min-h-screen bg-[#FFFFFF] text-[#020202] flex flex-col">
                <PreguntasHeader titulo="Modificar pregunta" />
                <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-12">
                    <div
                        role="alert"
                        className="rounded-md border-l-4 border-red-600 bg-red-50 p-6 text-sm text-red-800 shadow-sm flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                        <span>
                            {error ?? "No se encontró la pregunta solicitada."}
                        </span>
                        <Link
                            href="/preguntas"
                            className="inline-block rounded-md bg-[#1A365D] px-5 py-2 text-xs font-medium text-[#FFFFFF] hover:bg-[#132948]"
                        >
                            Volver a Preguntas
                        </Link>
                    </div>
                </main>
            </div>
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
