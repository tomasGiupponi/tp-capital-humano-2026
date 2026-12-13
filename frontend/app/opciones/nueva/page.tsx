"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { crearOpcion } from "@/features/opciones/services/opcionService";
import type { OpcionRespuesta } from "@/features/opciones/types/opcion";

interface ValorFormItem {
    key: number;
    orden: string;
    descripcion: string;
}

interface ErroresFormulario {
    codigo?: string;
    nombre?: string;
    valoresGeneral?: string;
    filas: Record<number, { orden?: string; descripcion?: string }>;
    resumen: string[];
}

function crearFilasIniciales(): ValorFormItem[] {
    return [
        { key: 1, orden: "1", descripcion: "" },
        { key: 2, orden: "2", descripcion: "" },
    ];
}

function validarFormulario(
    codigo: string,
    nombre: string,
    valores: ValorFormItem[]
): ErroresFormulario {
    const errores: ErroresFormulario = {
        filas: {},
        resumen: [],
    };

    const nombreTrim = nombre.trim();
    const codigoTrim = codigo.trim();

    if (!nombreTrim) {
        errores.nombre = "El Nombre es obligatorio *";
        errores.resumen.push("El Nombre es obligatorio.");
    } else if (nombreTrim.length > 100) {
        errores.nombre = "El Nombre no puede superar los 100 caracteres";
        errores.resumen.push("El Nombre no puede superar los 100 caracteres.");
    }

    if (codigoTrim.length > 20) {
        errores.codigo = "El Código no puede superar los 20 caracteres";
        errores.resumen.push("El Código no puede superar los 20 caracteres.");
    }

    if (valores.length === 0) {
        errores.valoresGeneral = "Agregue por lo menos un valor de respuesta *";
        errores.resumen.push("Debe cargar al menos un valor de respuesta.");
        return errores;
    }

    const ordenesParsed: number[] = [];
    const descripcionesVistas = new Map<string, number[]>();
    let hayErrorEnFila = false;

    for (const fila of valores) {
        const filaError: { orden?: string; descripcion?: string } = {};
        const ordenNum = Number(fila.orden);

        if (
            !fila.orden.trim() ||
            !Number.isInteger(ordenNum) ||
            ordenNum < 1
        ) {
            filaError.orden = "Debe ser entero ≥ 1";
            hayErrorEnFila = true;
        } else {
            ordenesParsed.push(ordenNum);
        }

        const descTrim = fila.descripcion.trim();
        if (!descTrim) {
            filaError.descripcion = "La descripción es obligatoria *";
            hayErrorEnFila = true;
        } else if (descTrim.length > 150) {
            filaError.descripcion = "Máximo 150 caracteres";
            hayErrorEnFila = true;
        } else {
            const clave = descTrim.toLowerCase();
            const lista = descripcionesVistas.get(clave) ?? [];
            lista.push(fila.key);
            descripcionesVistas.set(clave, lista);
        }

        if (filaError.orden || filaError.descripcion) {
            errores.filas[fila.key] = filaError;
        }
    }

    if (hayErrorEnFila) {
        errores.resumen.push(
            "Todos los valores deben tener orden ≥ 1 y descripción válida (máx. 150 caracteres)."
        );
    }

    let hayDescripcionesDuplicadas = false;
    for (const keysDuplicadas of descripcionesVistas.values()) {
        if (keysDuplicadas.length > 1) {
            hayDescripcionesDuplicadas = true;
            for (const key of keysDuplicadas) {
                errores.filas[key] = {
                    ...errores.filas[key],
                    descripcion: "Descripción duplicada",
                };
            }
        }
    }
    if (hayDescripcionesDuplicadas) {
        errores.resumen.push(
            "No pueden existir descripciones duplicadas dentro de la misma opción."
        );
    }

    if (ordenesParsed.length === valores.length) {
        const ordenados = [...ordenesParsed].sort((a, b) => a - b);
        const esConsecutivo = ordenados.every((val, idx) => val === idx + 1);
        if (!esConsecutivo) {
            errores.valoresGeneral =
                "El orden debe ser estrictamente consecutivo comenzando en 1 (1..N)";
            errores.resumen.push(
                "El orden de los valores debe ser estrictamente consecutivo (1..N)."
            );
        }
    }

    return errores;
}

export default function NuevaOpcionPage() {
    const router = useRouter();

    const [codigo, setCodigo] = useState("");
    const [nombre, setNombre] = useState("");
    const [descripcion, setDescripcion] = useState("");
    const [valores, setValores] = useState<ValorFormItem[]>(crearFilasIniciales);
    const [nextKey, setNextKey] = useState(3);

    const [errores, setErrores] = useState<ErroresFormulario>({
        filas: {},
        resumen: [],
    });
    const [errorServidor, setErrorServidor] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);
    const [opcionCreada, setOpcionCreada] = useState<OpcionRespuesta | null>(
        null
    );

    const resetearFormulario = () => {
        setCodigo("");
        setNombre("");
        setDescripcion("");
        setValores(crearFilasIniciales());
        setNextKey(3);
        setErrores({ filas: {}, resumen: [] });
        setErrorServidor(null);
        setOpcionCreada(null);
    };

    const handleAgregarValor = () => {
        const mayorOrden = valores.reduce((max, item) => {
            const parsed = Number(item.orden);
            return Number.isInteger(parsed) && parsed > max ? parsed : max;
        }, 0);

        setValores((prev) => [
            ...prev,
            { key: nextKey, orden: String(mayorOrden + 1), descripcion: "" },
        ]);
        setNextKey((prev) => prev + 1);
    };

    const handleEliminarValor = (key: number) => {
        setValores((prev) => prev.filter((item) => item.key !== key));
        setErrores((prev) => {
            const nuevasFilas = { ...prev.filas };
            delete nuevasFilas[key];
            return { ...prev, filas: nuevasFilas };
        });
    };

    const handleCambioFila = (
        key: number,
        campo: "orden" | "descripcion",
        valor: string
    ) => {
        setValores((prev) =>
            prev.map((item) =>
                item.key === key ? { ...item, [campo]: valor } : item
            )
        );
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setErrorServidor(null);

        const validacion = validarFormulario(codigo, nombre, valores);
        setErrores(validacion);

        if (validacion.resumen.length > 0) {
            return;
        }

        setEnviando(true);
        try {
            const payload = {
                ...(codigo.trim() ? { codigo: codigo.trim() } : {}),
                nombre: nombre.trim(),
                ...(descripcion.trim()
                    ? { descripcion: descripcion.trim() }
                    : {}),
                valores: valores.map((v) => ({
                    orden: Number(v.orden),
                    descripcion: v.descripcion.trim(),
                })),
            };

            const creada = await crearOpcion(payload);
            setOpcionCreada(creada);
        } catch (err) {
            const mensaje =
                err instanceof Error
                    ? err.message
                    : "No se pudo registrar la opción de respuesta.";
            setErrorServidor(mensaje);
        } finally {
            setEnviando(false);
        }
    };

    return (
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6 lg:px-8 flex flex-col gap-6">
            <PageHeader
                titulo="Alta de Opciones de Respuesta"
                subtitulo="Definí una nueva escala de valores ordenados (1..N) para reutilizar en preguntas"
            />

            <form
                onSubmit={handleSubmit}
                noValidate
                className="rounded-xl border border-slate-200/90 bg-white p-6 shadow-2xs sm:p-8 flex flex-col gap-6"
            >
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                        <label
                            htmlFor="opcion-codigo"
                            className="mb-1.5 block text-xs font-medium text-slate-700"
                        >
                            Código (opcional)
                        </label>
                        <input
                            id="opcion-codigo"
                            type="text"
                            value={codigo}
                            onChange={(e) => setCodigo(e.target.value)}
                            placeholder="Ej: OPC-NIVEL"
                            className={`w-full rounded-lg border bg-white px-3.5 py-2 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 shadow-2xs transition focus:outline-none focus:ring-2 ${
                                errores.codigo
                                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                                    : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                            }`}
                        />
                        {errores.codigo ? (
                            <p className="mt-1 text-xs text-rose-600">
                                {errores.codigo}
                            </p>
                        ) : (
                            <p className="mt-1 text-[11px] text-slate-500">
                                Máx. 20 caracteres. Si queda vacío se genera
                                automáticamente.
                            </p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="opcion-nombre"
                            className="mb-1.5 block text-xs font-medium text-slate-700"
                        >
                            Nombre <span className="text-rose-600">*</span>
                        </label>
                        <input
                            id="opcion-nombre"
                            type="text"
                            value={nombre}
                            onChange={(e) => setNombre(e.target.value)}
                            placeholder="Ej: Escala de Frecuencia (1 a 4)"
                            className={`w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:outline-none focus:ring-2 ${
                                errores.nombre
                                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                                    : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                            }`}
                        />
                        {errores.nombre && (
                            <p className="mt-1 text-xs text-rose-600">
                                {errores.nombre}
                            </p>
                        )}
                    </div>

                    <div className="sm:col-span-2">
                        <label
                            htmlFor="opcion-descripcion"
                            className="mb-1.5 block text-xs font-medium text-slate-700"
                        >
                            Descripción
                        </label>
                        <textarea
                            id="opcion-descripcion"
                            rows={3}
                            value={descripcion}
                            onChange={(e) => setDescripcion(e.target.value)}
                            placeholder="Breve descripción del propósito de esta escala..."
                            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        />
                    </div>
                </div>

                {/* Sub-sección de valores */}
                <section
                    aria-label="Lista de valores de la opción"
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 flex flex-col gap-4"
                >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h2 className="text-sm font-semibold text-slate-900">
                                Lista de Opciones / Valores{" "}
                                <span className="text-rose-600">*</span>
                            </h2>
                            <p className="text-xs text-slate-500">
                                Definí los niveles en orden consecutivo comenzando en 1
                                (1..N)
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={handleAgregarValor}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-indigo-700 shadow-2xs transition hover:border-indigo-300 hover:bg-indigo-50"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            Agregar valor
                        </button>
                    </div>

                    {valores.length > 0 && (
                        <div className="flex flex-col gap-3">
                            <div className="hidden sm:grid sm:grid-cols-[96px_1fr_auto] sm:gap-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                <span>Orden *</span>
                                <span>Descripción *</span>
                                <span className="sr-only">Acción</span>
                            </div>

                            {valores.map((fila) => {
                                const errorFila = errores.filas[fila.key];
                                return (
                                    <div
                                        key={fila.key}
                                        className="grid grid-cols-1 gap-2 sm:grid-cols-[96px_1fr_auto] sm:items-start sm:gap-3"
                                    >
                                        <div>
                                            <label
                                                htmlFor={`valor-orden-${fila.key}`}
                                                className="mb-1 block text-xs font-medium text-slate-700 sm:sr-only"
                                            >
                                                Orden *
                                            </label>
                                            <input
                                                id={`valor-orden-${fila.key}`}
                                                type="number"
                                                min={1}
                                                step={1}
                                                value={fila.orden}
                                                onChange={(e) =>
                                                    handleCambioFila(
                                                        fila.key,
                                                        "orden",
                                                        e.target.value
                                                    )
                                                }
                                                className={`w-full rounded-lg border bg-white px-3 py-2 font-mono text-sm text-slate-900 shadow-2xs transition focus:outline-none focus:ring-2 ${
                                                    errorFila?.orden
                                                        ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                                                        : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                                                }`}
                                            />
                                            {errorFila?.orden && (
                                                <p className="mt-1 text-[11px] text-rose-600">
                                                    {errorFila.orden}
                                                </p>
                                            )}
                                        </div>

                                        <div>
                                            <label
                                                htmlFor={`valor-desc-${fila.key}`}
                                                className="mb-1 block text-xs font-medium text-slate-700 sm:sr-only"
                                            >
                                                Descripción *
                                            </label>
                                            <input
                                                id={`valor-desc-${fila.key}`}
                                                type="text"
                                                value={fila.descripcion}
                                                onChange={(e) =>
                                                    handleCambioFila(
                                                        fila.key,
                                                        "descripcion",
                                                        e.target.value
                                                    )
                                                }
                                                placeholder="Ej: Nunca / Totalmente en desacuerdo"
                                                className={`w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:outline-none focus:ring-2 ${
                                                    errorFila?.descripcion
                                                        ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                                                        : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                                                }`}
                                            />
                                            {errorFila?.descripcion && (
                                                <p className="mt-1 text-[11px] text-rose-600">
                                                    {errorFila.descripcion}
                                                </p>
                                            )}
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleEliminarValor(fila.key)
                                            }
                                            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 shadow-2xs transition hover:border-rose-300 hover:bg-rose-50"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                            Eliminar
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {errores.valoresGeneral && (
                        <p className="text-xs font-medium text-rose-600">
                            {errores.valoresGeneral}
                        </p>
                    )}
                </section>

                {/* Errores de validación o servidor */}
                {errores.resumen.length > 0 && (
                    <div
                        role="alert"
                        className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-xs text-rose-800"
                    >
                        <p className="flex items-center gap-1.5 font-semibold text-rose-700">
                            <AlertCircle className="h-4 w-4 shrink-0" />
                            <span>
                                Revisá los siguientes errores antes de continuar:
                            </span>
                        </p>
                        <ul className="mt-1.5 list-disc space-y-0.5 pl-6">
                            {errores.resumen.map((item) => (
                                <li key={item}>{item}</li>
                            ))}
                        </ul>
                    </div>
                )}

                {errorServidor && (
                    <div
                        role="alert"
                        className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-800"
                    >
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                        <div>
                            <p className="font-semibold">
                                No se pudo registrar la opción de respuesta
                            </p>
                            <p className="mt-0.5 text-xs sm:text-sm">
                                {errorServidor}
                            </p>
                        </div>
                    </div>
                )}

                {/* Botones inferiores */}
                <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
                    <Link
                        href="/opciones"
                        className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50"
                    >
                        Cancelar
                    </Link>

                    <button
                        type="submit"
                        disabled={enviando}
                        className="cursor-pointer rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {enviando ? "Guardando..." : "Aceptar"}
                    </button>
                </div>
            </form>

            {/* Modal de confirmación post-alta */}
            {opcionCreada && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="modal-alta-exito-titulo"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
                >
                    <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-2xl">
                        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                            <CheckCircle2 className="h-6 w-6" />
                        </span>
                        <p
                            id="modal-alta-exito-titulo"
                            className="mt-4 text-base font-semibold text-slate-900"
                        >
                            La opción &ldquo;{opcionCreada.nombre}&rdquo; se ha
                            creado correctamente.
                        </p>
                        <p className="mt-2 inline-block rounded-md bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-700">
                            Código asignado: {opcionCreada.codigo}
                        </p>
                        <p className="mt-4 text-sm text-slate-600">
                            ¿Desea cargar otra?
                        </p>

                        <div className="mt-6 flex items-center justify-center gap-3">
                            <button
                                type="button"
                                onClick={() => router.push("/opciones")}
                                className="cursor-pointer rounded-lg border border-slate-200 bg-white px-6 py-2.5 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50"
                            >
                                No
                            </button>

                            <button
                                type="button"
                                onClick={resetearFormulario}
                                className="cursor-pointer rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
                            >
                                Sí
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}
