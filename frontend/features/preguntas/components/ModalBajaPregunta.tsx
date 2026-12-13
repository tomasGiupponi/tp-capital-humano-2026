"use client";

import React, { useEffect } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import type {
    BajaPreguntaResponse,
    PreguntaResumen,
} from "../types/pregunta";

interface ModalBajaPreguntaProps {
    preguntaPendiente: PreguntaResumen | null;
    bajaConfirmada: BajaPreguntaResponse | null;
    eliminando: boolean;
    errorBaja: string | null;
    onCancelar: () => void;
    onConfirmar: () => void;
    onCerrarExito: () => void;
}

export function ModalBajaPregunta({
    preguntaPendiente,
    bajaConfirmada,
    eliminando,
    errorBaja,
    onCancelar,
    onConfirmar,
    onCerrarExito,
}: ModalBajaPreguntaProps) {
    useEffect(() => {
        if (!bajaConfirmada) {
            return;
        }

        const manejarTecla = (e: KeyboardEvent) => {
            if (e.key === "Enter" || e.key === "Escape") {
                e.preventDefault();
                onCerrarExito();
            }
        };

        window.addEventListener("keydown", manejarTecla);
        return () => window.removeEventListener("keydown", manejarTecla);
    }, [bajaConfirmada, onCerrarExito]);

    if (!preguntaPendiente && !bajaConfirmada) {
        return null;
    }

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-baja-pregunta-titulo"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
        >
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-2xl">
                {bajaConfirmada ? (
                    <>
                        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                            <CheckCircle2 className="h-6 w-6" />
                        </span>

                        <p
                            id="modal-baja-pregunta-titulo"
                            className="mt-4 text-base font-semibold text-slate-900"
                        >
                            Los datos de la Pregunta &ldquo;
                            {bajaConfirmada.nombre}&rdquo; han sido eliminados
                            del sistema
                        </p>

                        <div className="mt-6 flex justify-center">
                            <button
                                type="button"
                                onClick={onCerrarExito}
                                className="cursor-pointer rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
                            >
                                Aceptar
                            </button>
                        </div>
                    </>
                ) : (
                    preguntaPendiente && (
                        <>
                            <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                                <AlertTriangle className="h-6 w-6" />
                            </span>

                            <p
                                id="modal-baja-pregunta-titulo"
                                className="mt-4 text-base font-semibold text-slate-900"
                            >
                                Los datos de la Pregunta &ldquo;
                                {preguntaPendiente.nombre}&rdquo; serán
                                eliminados del sistema
                            </p>

                            {errorBaja && (
                                <div
                                    role="alert"
                                    className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-left text-xs text-rose-800"
                                >
                                    {errorBaja}
                                </div>
                            )}

                            <div className="mt-6 flex items-center justify-center gap-3">
                                <button
                                    type="button"
                                    disabled={eliminando}
                                    onClick={onCancelar}
                                    className="cursor-pointer rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    Cancelar
                                </button>

                                <button
                                    type="button"
                                    disabled={eliminando}
                                    onClick={onConfirmar}
                                    className="cursor-pointer rounded-lg bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {eliminando ? "Eliminando..." : "Eliminar"}
                                </button>
                            </div>
                        </>
                    )
                )}
            </div>
        </div>
    );
}
