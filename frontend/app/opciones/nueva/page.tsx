"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { OpcionesHeader } from "@/features/opciones/components/OpcionesHeader";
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
    const [opcionCreada, setOpcionCreada] = useState<OpcionRespuesta | null>(null);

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
                ...(descripcion.trim() ? { descripcion: descripcion.trim() } : {}),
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
        <div className="min-h-screen bg-[#FFFFFF] text-[#020202] flex flex-col">
            <OpcionesHeader titulo="Alta de opciones de respuesta" />

            <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-8">
                {/* Tarjeta principal del formulario (patrón CU021 / CU009) */}
                <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="rounded-md border-l-4 border-[#1A365D] bg-[#D9D9D9] p-6 sm:p-8 shadow-sm flex flex-col gap-6"
                >
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                        <div>
                            <label
                                htmlFor="opcion-codigo"
                                className="mb-1.5 block text-xs font-medium text-[#020202]"
                            >
                                Código
                            </label>
                            <input
                                id="opcion-codigo"
                                type="text"
                                value={codigo}
                                onChange={(e) => setCodigo(e.target.value)}
                                placeholder="Opcional (ej: OPC-NIVEL)"
                                className={`w-full rounded-md bg-[#FFFFFF] px-3 py-2 text-sm text-[#020202] placeholder:text-neutral-400 focus:outline-none focus:ring-2 ${
                                    errores.codigo
                                        ? "border border-red-600 focus:ring-red-600"
                                        : "focus:ring-[#1A365D]"
                                }`}
                            />
                            {errores.codigo ? (
                                <p className="mt-1 text-xs text-red-600">
                                    {errores.codigo}
                                </p>
                            ) : (
                                <p className="mt-1 text-[11px] text-neutral-600">
                                    Máx. 20 caracteres. Si queda vacío se genera automáticamente.
                                </p>
                            )}
                        </div>

                        <div>
                            <label
                                htmlFor="opcion-nombre"
                                className="mb-1.5 block text-xs font-medium text-[#020202]"
                            >
                                Nombre *
                            </label>
                            <input
                                id="opcion-nombre"
                                type="text"
                                value={nombre}
                                onChange={(e) => setNombre(e.target.value)}
                                placeholder="Ingrese el Nombre"
                                className={`w-full rounded-md bg-[#FFFFFF] px-3 py-2 text-sm text-[#020202] placeholder:text-neutral-400 focus:outline-none focus:ring-2 ${
                                    errores.nombre
                                        ? "border border-red-600 focus:ring-red-600"
                                        : "focus:ring-[#1A365D]"
                                }`}
                            />
                            {errores.nombre && (
                                <p className="mt-1 text-xs text-red-600">
                                    {errores.nombre}
                                </p>
                            )}
                        </div>

                        <div className="sm:col-span-2">
                            <label
                                htmlFor="opcion-descripcion"
                                className="mb-1.5 block text-xs font-medium text-[#020202]"
                            >
                                Descripción
                            </label>
                            <textarea
                                id="opcion-descripcion"
                                rows={3}
                                value={descripcion}
                                onChange={(e) => setDescripcion(e.target.value)}
                                placeholder="Ingrese la Descripción"
                                className="w-full rounded-md bg-[#FFFFFF] px-3 py-2 text-sm text-[#020202] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#1A365D]"
                            />
                        </div>
                    </div>

                    {/* Sub-tarjeta interna de valores (patrón Características del Puesto CU009 + grilla CU021) */}
                    <section
                        aria-label="Lista de valores de la opción"
                        className="rounded-md border-l-4 border-[#1A365D] bg-[#DFDFDF] p-5 shadow-sm flex flex-col gap-4"
                    >
                        <div>
                            <p className="text-[11px] text-neutral-600">
                                Defina los niveles en orden consecutivo comenzando en 1 (1..N)
                            </p>
                            <h2 className="text-sm font-semibold text-[#020202]">
                                Lista de Opciones / Valores *
                            </h2>
                        </div>

                        {valores.length > 0 && (
                            <div className="flex flex-col gap-3">
                                <div className="hidden sm:grid sm:grid-cols-[100px_1fr_auto] sm:gap-3 text-xs font-medium text-[#020202]">
                                    <span>Orden *</span>
                                    <span>Descripción *</span>
                                    <span className="sr-only">Acción</span>
                                </div>

                                {valores.map((fila) => {
                                    const errorFila = errores.filas[fila.key];
                                    return (
                                        <div
                                            key={fila.key}
                                            className="grid grid-cols-1 gap-2 sm:grid-cols-[100px_1fr_auto] sm:items-start sm:gap-3"
                                        >
                                            <div>
                                                <label
                                                    htmlFor={`valor-orden-${fila.key}`}
                                                    className="mb-1 block text-xs font-medium text-[#020202] sm:sr-only"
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
                                                    className={`w-full rounded-md bg-[#FFFFFF] px-3 py-2 text-sm text-[#020202] focus:outline-none focus:ring-2 ${
                                                        errorFila?.orden
                                                            ? "border border-red-600 focus:ring-red-600"
                                                            : "focus:ring-[#1A365D]"
                                                    }`}
                                                />
                                                {errorFila?.orden && (
                                                    <p className="mt-1 text-[11px] text-red-600">
                                                        {errorFila.orden}
                                                    </p>
                                                )}
                                            </div>

                                            <div>
                                                <label
                                                    htmlFor={`valor-desc-${fila.key}`}
                                                    className="mb-1 block text-xs font-medium text-[#020202] sm:sr-only"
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
                                                    className={`w-full rounded-md bg-[#FFFFFF] px-3 py-2 text-sm text-[#020202] placeholder:text-neutral-400 focus:outline-none focus:ring-2 ${
                                                        errorFila?.descripcion
                                                            ? "border border-red-600 focus:ring-red-600"
                                                            : "focus:ring-[#1A365D]"
                                                    }`}
                                                />
                                                {errorFila?.descripcion && (
                                                    <p className="mt-1 text-[11px] text-red-600">
                                                        {errorFila.descripcion}
                                                    </p>
                                                )}
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => handleEliminarValor(fila.key)}
                                                className="cursor-pointer rounded-md bg-[#020202] px-4 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-neutral-800 sm:text-sm"
                                            >
                                                Eliminar
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {errores.valoresGeneral && (
                            <p className="text-xs text-red-600 font-medium">
                                {errores.valoresGeneral}
                            </p>
                        )}

                        <div className="flex justify-center pt-1">
                            <button
                                type="button"
                                onClick={handleAgregarValor}
                                className="cursor-pointer rounded-md bg-[#1A365D] px-5 py-2 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#132948]"
                            >
                                + Agregar valor
                            </button>
                        </div>
                    </section>

                    {/* Errores de validación o respuesta del servidor (sin tapar campos ni botones) */}
                    {errores.resumen.length > 0 && (
                        <div
                            role="alert"
                            className="rounded-md border-l-4 border-red-600 bg-[#FFFFFF] px-4 py-3 text-xs text-red-700 shadow-xs"
                        >
                            <p className="font-semibold text-red-600 flex items-center gap-1.5">
                                <span aria-hidden="true">⚠</span>
                                <span>Revisá los siguientes errores antes de continuar:</span>
                            </p>
                            <ul className="mt-1.5 list-disc pl-5 space-y-0.5">
                                {errores.resumen.map((item) => (
                                    <li key={item}>{item}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {errorServidor && (
                        <div
                            role="alert"
                            className="rounded-md border-l-4 border-red-600 bg-red-50 px-4 py-3 text-sm text-red-800"
                        >
                            <p className="font-semibold">
                                No se pudo registrar la opción de respuesta
                            </p>
                            <p className="mt-0.5 text-xs sm:text-sm">{errorServidor}</p>
                        </div>
                    )}

                    {/* Botones inferiores (patrón CU021 / CU009) */}
                    <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                        <Link
                            href="/opciones"
                            className="rounded-md bg-[#020202] px-6 py-2 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-neutral-800"
                        >
                            Cancelar
                        </Link>

                        <button
                            type="submit"
                            disabled={enviando}
                            className="cursor-pointer rounded-md bg-[#1A365D] px-6 py-2 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#132948] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {enviando ? "Guardando..." : "Aceptar"}
                        </button>
                    </div>
                </form>
            </main>

            {/* Modal de confirmación post-alta (patrón CU021 / CU009) */}
            {opcionCreada && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="modal-alta-exito-titulo"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
                >
                    <div className="w-full max-w-md rounded-md border-2 border-[#1A365D] bg-[#DFDFDF] p-8 text-center shadow-xl">
                        <p
                            id="modal-alta-exito-titulo"
                            className="text-base font-medium text-[#1A365D] sm:text-lg"
                        >
                            La opción &ldquo;{opcionCreada.nombre}&rdquo; se ha creado
                            correctamente.
                        </p>
                        <p className="mt-2 text-xs font-mono text-neutral-700">
                            Código asignado: {opcionCreada.codigo}
                        </p>
                        <p className="mt-4 text-sm font-medium text-[#1A365D]">
                            ¿Desea cargar otra?
                        </p>

                        <div className="mt-7 flex items-center justify-center gap-12">
                            <button
                                type="button"
                                onClick={() => router.push("/opciones")}
                                className="cursor-pointer rounded-md bg-[#020202] px-7 py-2 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-neutral-800"
                            >
                                NO
                            </button>

                            <button
                                type="button"
                                onClick={resetearFormulario}
                                className="cursor-pointer rounded-md bg-[#1A365D] px-7 py-2 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#132948]"
                            >
                                SI
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
