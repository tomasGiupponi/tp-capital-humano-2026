"use client";

import React, { useState } from "react";
import {
    AlertCircle,
    AlertTriangle,
    ArrowRight,
    CheckCircle2,
    Clock,
} from "lucide-react";
import type { BloqueCuestionario } from "../types/cuestionario";

interface WizardBloqueProps {
    bloque: BloqueCuestionario;
    bloquesContestados: number;
    tiempoRestanteSegundos: number;
    enviando: boolean;
    errorServidor: string | null;
    onEnviarBloque: (respuestas: Record<string, string>) => Promise<void>;
}

function formatearCronometro(segundosTotales: number): string {
    const segs = Math.max(0, Math.floor(segundosTotales));
    const horas = Math.floor(segs / 3600);
    const minutos = Math.floor((segs % 3600) / 60);
    const segundos = segs % 60;

    if (horas > 0) {
        return `${String(horas).padStart(2, "0")}:${String(minutos).padStart(
            2,
            "0"
        )}:${String(segundos).padStart(2, "0")}`;
    }
    return `${String(minutos).padStart(2, "0")}:${String(segundos).padStart(2, "0")}`;
}

export function WizardBloque({
    bloque,
    bloquesContestados,
    tiempoRestanteSegundos,
    enviando,
    errorServidor,
    onEnviarBloque,
}: WizardBloqueProps) {
    // Guardamos las respuestas elegidas acá para no perder lo ya marcado si falta alguna pregunta
    const [selecciones, setSelecciones] = useState<Record<string, string>>({});
    const [faltantes, setFaltantes] = useState<Record<string, boolean>>({});
    const [errorObligatoriedad, setErrorObligatoriedad] = useState<
        string | null
    >(null);
    const [confirmacionAbierta, setConfirmacionAbierta] = useState(false);

    // Porcentaje para la barra de avance del wizard
    const porcentajeProgreso =
        bloque.totalBloques > 0
            ? Math.round((bloque.nroBloque / bloque.totalBloques) * 100)
            : 100;

    const tiempoCritico = tiempoRestanteSegundos <= 300;
    const tiempoAgotado = tiempoRestanteSegundos <= 0;

    // Al elegir una opción, actualizamos el mapa y sacamos el aviso rojo de esa pregunta
    const handleSeleccionar = (
        preguntaSeleccionadaId: string,
        valorOpcionId: string
    ) => {
        setSelecciones((prev) => ({
            ...prev,
            [preguntaSeleccionadaId]: valorOpcionId,
        }));

        setFaltantes((prev) => {
            if (!prev[preguntaSeleccionadaId]) {
                return prev;
            }
            const copia = { ...prev };
            delete copia[preguntaSeleccionadaId];
            return copia;
        });
        setErrorObligatoriedad(null);
    };

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        // Chequeamos que todas las preguntas del bloque tengan respuesta antes de pedir confirmación
        const nuevasFaltantes: Record<string, boolean> = {};
        for (const pregunta of bloque.preguntas) {
            if (!selecciones[pregunta.preguntaSeleccionadaId]) {
                nuevasFaltantes[pregunta.preguntaSeleccionadaId] = true;
            }
        }

        if (Object.keys(nuevasFaltantes).length > 0) {
            setFaltantes(nuevasFaltantes);
            setErrorObligatoriedad(
                "Es obligatorio responder todas las preguntas del bloque para poder continuar."
            );
            return;
        }

        setFaltantes({});
        setErrorObligatoriedad(null);
        setConfirmacionAbierta(true);
    };

    const handleConfirmarEnvio = async () => {
        setConfirmacionAbierta(false);
        await onEnviarBloque(selecciones);
    };

    return (
        <section
            aria-label={`Resolución de Bloque ${bloque.nroBloque} de ${bloque.totalBloques}`}
            className="flex flex-col gap-5"
        >
            {/* Cabecera del Wizard: Progreso + Temporizador */}
            <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs flex flex-col gap-3.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                            Bloque {bloque.nroBloque} de {bloque.totalBloques}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                            {bloquesContestados} de {bloque.totalBloques}{" "}
                            bloque(s) completado(s) · Sin posibilidad de
                            retroceso
                        </p>
                    </div>

                    <div
                        className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 font-mono text-sm font-semibold ring-1 ${
                            tiempoAgotado
                                ? "bg-rose-50 text-rose-800 ring-rose-200"
                                : tiempoCritico
                                  ? "bg-amber-50 text-amber-800 ring-amber-200"
                                  : "bg-indigo-50 text-indigo-700 ring-indigo-200"
                        }`}
                    >
                        <Clock className="h-4 w-4 shrink-0" />
                        <span>{formatearCronometro(tiempoRestanteSegundos)}</span>
                    </div>
                </div>

                <div
                    role="progressbar"
                    aria-valuenow={porcentajeProgreso}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
                >
                    <div
                        className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                        style={{ width: `${porcentajeProgreso}%` }}
                    />
                </div>
            </div>

            {errorObligatoriedad && (
                <div
                    role="alert"
                    className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800 shadow-2xs"
                >
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                    <span>{errorObligatoriedad}</span>
                </div>
            )}

            {errorServidor && (
                <div
                    role="alert"
                    className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 shadow-2xs"
                >
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                    <span>{errorServidor}</span>
                </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                {bloque.preguntas.map((pregunta) => {
                    const tieneError = Boolean(
                        faltantes[pregunta.preguntaSeleccionadaId]
                    );
                    const valorSeleccionado =
                        selecciones[pregunta.preguntaSeleccionadaId] ?? "";

                    return (
                        <fieldset
                            key={pregunta.preguntaSeleccionadaId}
                            className={`rounded-xl border bg-white p-5 shadow-2xs transition-colors ${
                                tieneError
                                    ? "border-rose-400 ring-2 ring-rose-500/20"
                                    : "border-slate-200/90"
                            }`}
                        >
                            <legend className="sr-only">
                                Pregunta {pregunta.orden}: {pregunta.enunciado}
                            </legend>

                            <div className="flex flex-wrap items-start justify-between gap-2">
                                <p className="text-[15px] font-semibold text-slate-900 leading-snug">
                                    <span className="mr-1.5 font-mono text-indigo-600">
                                        {pregunta.orden}.
                                    </span>
                                    {pregunta.enunciado}
                                </p>
                                {tieneError && (
                                    <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
                                        Obligatoria
                                    </span>
                                )}
                            </div>

                            {pregunta.descripcion && (
                                <p className="mt-1.5 text-xs text-slate-500">
                                    {pregunta.descripcion}
                                </p>
                            )}

                            <div className="mt-4 flex flex-col gap-2">
                                {pregunta.opciones.map((opcion) => {
                                    const marcada =
                                        valorSeleccionado ===
                                        opcion.valorOpcionId;
                                    return (
                                        <label
                                            key={opcion.valorOpcionId}
                                            className={`flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 text-sm transition ${
                                                marcada
                                                    ? "border-indigo-500 bg-indigo-50/60 font-medium text-indigo-900 shadow-2xs"
                                                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50/70"
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                name={`pregunta-${pregunta.preguntaSeleccionadaId}`}
                                                value={opcion.valorOpcionId}
                                                checked={marcada}
                                                disabled={enviando}
                                                onChange={() =>
                                                    handleSeleccionar(
                                                        pregunta.preguntaSeleccionadaId,
                                                        opcion.valorOpcionId
                                                    )
                                                }
                                                className="h-4 w-4 accent-indigo-600"
                                            />
                                            <span>{opcion.descripcion}</span>
                                        </label>
                                    );
                                })}
                            </div>
                        </fieldset>
                    );
                })}

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white px-5 py-4 shadow-2xs">
                    <p className="text-xs text-slate-600">
                        Respondidas:{" "}
                        <strong className="font-semibold text-slate-900">
                            {Object.keys(selecciones).length} /{" "}
                            {bloque.preguntas.length}
                        </strong>{" "}
                        en este bloque
                    </p>

                    <button
                        type="submit"
                        disabled={enviando}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {bloque.ultimoBloque ? (
                            <CheckCircle2 className="h-4 w-4" />
                        ) : null}
                        <span>
                            {enviando
                                ? bloque.ultimoBloque
                                    ? "Finalizando evaluación..."
                                    : "Guardando bloque..."
                                : bloque.ultimoBloque
                                  ? "Finalizar y enviar cuestionario"
                                  : "Siguiente bloque"}
                        </span>
                        {!bloque.ultimoBloque && (
                            <ArrowRight className="h-4 w-4" />
                        )}
                    </button>
                </div>
            </form>

            {/* Modal de confirmación antes de avanzar de bloque o finalizar (sin retroceso) */}
            {confirmacionAbierta && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="titulo-confirmacion-bloque"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
                >
                    <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
                        <div className="flex items-start gap-3.5">
                            <span
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${
                                    bloque.ultimoBloque
                                        ? "bg-indigo-50 text-indigo-600 ring-indigo-200/70"
                                        : "bg-amber-50 text-amber-600 ring-amber-200/70"
                                }`}
                            >
                                {bloque.ultimoBloque ? (
                                    <CheckCircle2 className="h-5 w-5" />
                                ) : (
                                    <AlertTriangle className="h-5 w-5" />
                                )}
                            </span>
                            <div>
                                <h3
                                    id="titulo-confirmacion-bloque"
                                    className="text-base font-bold text-slate-900"
                                >
                                    {bloque.ultimoBloque
                                        ? "¿Estás seguro de finalizar el cuestionario?"
                                        : "¿Seguro que querés avanzar al siguiente bloque?"}
                                </h3>
                                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                                    {bloque.ultimoBloque
                                        ? `Al confirmar, se enviará el Bloque ${bloque.nroBloque} de ${bloque.totalBloques} y tu evaluación quedará finalizada de forma definitiva. No podrás volver atrás ni modificar tus respuestas.`
                                        : `Una vez confirmadas las respuestas del Bloque ${bloque.nroBloque} de ${bloque.totalBloques}, quedarán guardadas y no podrás volver atrás para modificarlas.`}
                                </p>
                            </div>
                        </div>

                        <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                            <button
                                type="button"
                                disabled={enviando}
                                onClick={() => setConfirmacionAbierta(false)}
                                className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-60"
                            >
                                Revisar respuestas
                            </button>
                            <button
                                type="button"
                                disabled={enviando}
                                onClick={() => void handleConfirmarEnvio()}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-2xs transition hover:bg-indigo-700 disabled:opacity-60"
                            >
                                {bloque.ultimoBloque ? (
                                    <>
                                        <CheckCircle2 className="h-4 w-4" />
                                        <span>Sí, finalizar cuestionario</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Sí, confirmar y avanzar</span>
                                        <ArrowRight className="h-4 w-4" />
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}
