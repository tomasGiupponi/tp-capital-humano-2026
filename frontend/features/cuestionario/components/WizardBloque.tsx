"use client";

import React, { useState } from "react";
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
    const [errorObligatoriedad, setErrorObligatoriedad] = useState<string | null>(null);

    // Porcentaje para la barra de avance del wizard
    const porcentajeProgreso =
        bloque.totalBloques > 0
            ? Math.round((bloque.nroBloque / bloque.totalBloques) * 100)
            : 100;

    const tiempoCritico = tiempoRestanteSegundos <= 300;
    const tiempoAgotado = tiempoRestanteSegundos <= 0;

    // Al elegir una opción, actualizamos el mapa y sacamos el aviso rojo de esa pregunta
    const handleSeleccionar = (preguntaSeleccionadaId: string, valorOpcionId: string) => {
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

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        // Chequeamos que todas las preguntas del bloque tengan respuesta antes de enviar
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
        await onEnviarBloque(selecciones);
    };

    return (
        <section
            aria-label={`Resolución de Bloque ${bloque.nroBloque} de ${bloque.totalBloques}`}
            className="rounded-md border-l-4 border-[#1A365D] bg-[#DFDFDF] p-6 shadow-sm flex flex-col gap-5"
        >
            {/* Cabecera del Wizard: Progreso + Temporizador */}
            <div className="flex flex-col gap-3 rounded-md bg-[#FFFFFF] p-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#1A365D]">
                            Bloque {bloque.nroBloque} de {bloque.totalBloques}
                        </p>
                        <p className="text-xs text-neutral-600">
                            {bloquesContestados} de {bloque.totalBloques} bloque(s) completado(s) · Sin
                            posibilidad de retroceso
                        </p>
                    </div>

                    <div
                        className={`rounded-md px-3.5 py-2 font-mono text-sm font-semibold shadow-xs ${
                            tiempoAgotado
                                ? "bg-red-100 text-red-900 border border-red-300"
                                : tiempoCritico
                                  ? "bg-amber-100 text-amber-900 border border-amber-300"
                                  : "bg-[#1A365D] text-[#FFFFFF]"
                        }`}
                    >
                        Tiempo restante: {formatearCronometro(tiempoRestanteSegundos)}
                    </div>
                </div>

                <div
                    role="progressbar"
                    aria-valuenow={porcentajeProgreso}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-2.5 w-full overflow-hidden rounded-full bg-neutral-200"
                >
                    <div
                        className="h-full rounded-full bg-[#1A365D] transition-all duration-300"
                        style={{ width: `${porcentajeProgreso}%` }}
                    />
                </div>
            </div>

            {errorObligatoriedad && (
                <div
                    role="alert"
                    className="rounded-md border-l-4 border-red-700 bg-red-50 px-4 py-3 text-sm font-medium text-red-900 shadow-xs"
                >
                    {errorObligatoriedad}
                </div>
            )}

            {errorServidor && (
                <div
                    role="alert"
                    className="rounded-md border-l-4 border-red-700 bg-red-50 px-4 py-3 text-sm text-red-900 shadow-xs"
                >
                    {errorServidor}
                </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                {bloque.preguntas.map((pregunta) => {
                    const tieneError = Boolean(faltantes[pregunta.preguntaSeleccionadaId]);
                    const valorSeleccionado = selecciones[pregunta.preguntaSeleccionadaId] ?? "";

                    return (
                        <fieldset
                            key={pregunta.preguntaSeleccionadaId}
                            className={`rounded-md bg-[#FFFFFF] p-5 shadow-xs transition-colors ${
                                tieneError ? "ring-2 ring-red-600" : ""
                            }`}
                        >
                            <legend className="sr-only">
                                Pregunta {pregunta.orden}: {pregunta.enunciado}
                            </legend>

                            <div className="flex flex-wrap items-start justify-between gap-2">
                                <p className="text-sm font-semibold text-[#020202]">
                                    {pregunta.orden}. {pregunta.enunciado}
                                </p>
                                {tieneError && (
                                    <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">
                                        Es obligatorio responder
                                    </span>
                                )}
                            </div>

                            {pregunta.descripcion && (
                                <p className="mt-1 text-xs text-neutral-600">
                                    {pregunta.descripcion}
                                </p>
                            )}

                            <div className="mt-3.5 flex flex-col gap-2">
                                {pregunta.opciones.map((opcion) => {
                                    const marcada = valorSeleccionado === opcion.valorOpcionId;
                                    return (
                                        <label
                                            key={opcion.valorOpcionId}
                                            className={`flex cursor-pointer items-center gap-3 rounded-md border px-3.5 py-2.5 text-sm transition-colors ${
                                                marcada
                                                    ? "border-[#1A365D] bg-blue-50/70 font-medium text-[#1A365D]"
                                                    : "border-neutral-200 bg-[#FFFFFF] text-neutral-800 hover:border-neutral-400"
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
                                                className="h-4 w-4 accent-[#1A365D]"
                                            />
                                            <span>{opcion.descripcion}</span>
                                        </label>
                                    );
                                })}
                            </div>
                        </fieldset>
                    );
                })}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <p className="text-xs text-neutral-700">
                        Respondidas:{" "}
                        <strong>
                            {Object.keys(selecciones).length} / {bloque.preguntas.length}
                        </strong>{" "}
                        en este bloque
                    </p>

                    <button
                        type="submit"
                        disabled={enviando}
                        className="cursor-pointer rounded-md bg-[#1A365D] px-7 py-2.5 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#132948] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {enviando
                            ? bloque.ultimoBloque
                                ? "Finalizando evaluación..."
                                : "Guardando bloque..."
                            : bloque.ultimoBloque
                              ? "Finalizar y enviar cuestionario"
                              : "Siguiente bloque"}
                    </button>
                </div>
            </form>
        </section>
    );
}
