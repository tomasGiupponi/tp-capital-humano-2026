"use client";

import React, { useEffect } from "react";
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
            <div className="w-full max-w-md rounded-md border-2 border-[#1A365D] bg-[#DFDFDF] p-8 text-center shadow-xl">
                {bajaConfirmada ? (
                    <>
                        <p
                            id="modal-baja-pregunta-titulo"
                            className="text-base font-medium text-[#1A365D] sm:text-lg"
                        >
                            Los datos de la Pregunta &ldquo;{bajaConfirmada.nombre}
                            &rdquo; han sido eliminados del sistema
                        </p>

                        <div className="mt-7 flex justify-center">
                            <button
                                type="button"
                                onClick={onCerrarExito}
                                className="cursor-pointer rounded-md bg-[#1A365D] px-7 py-2 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#132948]"
                            >
                                Aceptar
                            </button>
                        </div>
                    </>
                ) : (
                    preguntaPendiente && (
                        <>
                            <p
                                id="modal-baja-pregunta-titulo"
                                className="text-base font-medium text-[#1A365D] sm:text-lg"
                            >
                                Los datos de la Pregunta &ldquo;
                                {preguntaPendiente.nombre}&rdquo; serán
                                eliminados del sistema
                            </p>

                            {errorBaja && (
                                <div
                                    role="alert"
                                    className="mt-4 rounded border-l-4 border-red-600 bg-red-50 px-3 py-2 text-left text-xs text-red-800"
                                >
                                    {errorBaja}
                                </div>
                            )}

                            <div className="mt-7 flex items-center justify-center gap-12">
                                <button
                                    type="button"
                                    disabled={eliminando}
                                    onClick={onCancelar}
                                    className="cursor-pointer rounded-md bg-[#020202] px-6 py-2 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    CANCELAR
                                </button>

                                <button
                                    type="button"
                                    disabled={eliminando}
                                    onClick={onConfirmar}
                                    className="cursor-pointer rounded-md bg-[#1A365D] px-6 py-2 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#132948] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {eliminando ? "Eliminando..." : "ELIMINAR"}
                                </button>
                            </div>
                        </>
                    )
                )}
            </div>
        </div>
    );
}
