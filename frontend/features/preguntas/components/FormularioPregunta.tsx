"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { OpcionRespuesta } from "@/features/opciones/types/opcion";
import { PreguntasHeader } from "@/features/preguntas/components/PreguntasHeader";
import {
    crearPregunta,
    listarCompetencias,
    listarFactoresPorCompetencia,
    listarOpcionesRespuesta,
    modificarPregunta,
} from "@/features/preguntas/services/preguntaService";
import type {
    CompetenciaCombo,
    FactorCombo,
    PreguntaDetalle,
} from "@/features/preguntas/types/pregunta";

interface FormularioPreguntaProps {
    modo: "alta" | "edicion";
    preguntaInicial?: PreguntaDetalle;
}

interface FilaPonderacionForm {
    idValorOpcion: string;
    orden: number;
    descripcion: string;
    ponderacion: string;
}

interface ErroresFormularioPregunta {
    codigoCompetencia?: string;
    codigoFactor?: string;
    nombre?: string;
    enunciado?: string;
    codigoOpcionRespuesta?: string;
    ponderaciones?: string;
    filas: Record<string, string>;
    resumen: string[];
}

const TOLERANCIA_SUMA = 1e-6;

function construirFilasIniciales(
    pregunta?: PreguntaDetalle
): FilaPonderacionForm[] {
    if (!pregunta) {
        return [];
    }

    return [...pregunta.ponderaciones]
        .sort((a, b) => a.orden - b.orden)
        .map((p) => ({
            idValorOpcion: p.idValorOpcion,
            orden: p.orden,
            descripcion: p.descripcion,
            ponderacion: String(p.ponderacion),
        }));
}

function construirFilasDesdeOpcion(
    opcion: OpcionRespuesta
): FilaPonderacionForm[] {
    return [...opcion.valores]
        .sort((a, b) => a.orden - b.orden)
        .filter((v): v is typeof v & { id: string } => Boolean(v.id))
        .map((v) => ({
            idValorOpcion: v.id,
            orden: v.orden,
            descripcion: v.descripcion,
            ponderacion: "0",
        }));
}

function validarFormularioPregunta(params: {
    modo: "alta" | "edicion";
    codigoCompetencia: string;
    codigoFactor: string;
    nombre: string;
    enunciado: string;
    codigoOpcionRespuesta: string;
    filas: FilaPonderacionForm[];
}): ErroresFormularioPregunta {
    const errores: ErroresFormularioPregunta = {
        filas: {},
        resumen: [],
    };

    if (params.modo === "alta") {
        if (!params.codigoCompetencia.trim()) {
            errores.codigoCompetencia = "La competencia es obligatoria *";
            errores.resumen.push("Debe seleccionar una Competencia.");
        }
        if (!params.codigoFactor.trim()) {
            errores.codigoFactor = "El factor es obligatorio *";
            errores.resumen.push("Debe seleccionar un Factor.");
        }
    }

    const nombreTrim = params.nombre.trim();
    if (!nombreTrim) {
        errores.nombre = "El nombre es obligatorio *";
        errores.resumen.push("El Nombre de Pregunta es obligatorio.");
    } else if (nombreTrim.length > 100) {
        errores.nombre = "Máximo 100 caracteres";
        errores.resumen.push(
            "El Nombre de Pregunta no puede superar los 100 caracteres."
        );
    }

    if (!params.enunciado.trim()) {
        errores.enunciado = "La pregunta es obligatoria *";
        errores.resumen.push("El enunciado de la Pregunta es obligatorio.");
    }

    if (!params.codigoOpcionRespuesta.trim()) {
        errores.codigoOpcionRespuesta = "La opción de respuesta es obligatoria *";
        errores.resumen.push("Debe seleccionar una Opción de Respuesta.");
        return errores;
    }

    if (params.filas.length === 0) {
        errores.ponderaciones =
            "La opción seleccionada no posee valores para ponderar.";
        errores.resumen.push(
            "La Opción de Respuesta seleccionada no tiene valores disponibles."
        );
        return errores;
    }

    let suma = 0;
    let hayErrorEnFila = false;

    for (const fila of params.filas) {
        const texto = fila.ponderacion.trim();
        const numero = Number(texto);
        if (!texto || !Number.isFinite(numero) || numero < 0 || numero > 10) {
            errores.filas[fila.idValorOpcion] = "Valor entre 0 y 10";
            hayErrorEnFila = true;
        } else {
            suma += numero;
        }
    }

    if (hayErrorEnFila) {
        errores.ponderaciones =
            "Todas las ponderaciones deben ser valores numéricos entre 0 y 10.";
        errores.resumen.push(
            "Todas las ponderaciones deben ser números válidos entre 0 y 10."
        );
    } else if (Math.abs(suma - 10) > TOLERANCIA_SUMA) {
        const sumaFormateada = Number.isInteger(suma)
            ? String(suma)
            : suma.toFixed(2);
        errores.ponderaciones = `Las ponderaciones deben sumar exactamente 10 (suma actual: ${sumaFormateada}).`;
        errores.resumen.push(
            `La suma de ponderaciones debe ser exactamente 10 (actual: ${sumaFormateada}).`
        );
    }

    return errores;
}

function calcularSumaPonderaciones(filas: FilaPonderacionForm[]): {
    suma: number;
    todasValidas: boolean;
} {
    if (filas.length === 0) {
        return { suma: 0, todasValidas: false };
    }

    let suma = 0;
    let todasValidas = true;

    for (const fila of filas) {
        const texto = fila.ponderacion.trim();
        const numero = Number(texto);
        if (!texto || !Number.isFinite(numero) || numero < 0 || numero > 10) {
            todasValidas = false;
        } else {
            suma += numero;
        }
    }

    return { suma, todasValidas };
}

export function FormularioPregunta({
    modo,
    preguntaInicial,
}: FormularioPreguntaProps) {
    const router = useRouter();
    const esEdicion = modo === "edicion";

    const [codigoCompetencia, setCodigoCompetencia] = useState(
        preguntaInicial?.codigoCompetencia ?? ""
    );
    const [codigoFactor, setCodigoFactor] = useState(
        preguntaInicial?.codigoFactor ?? ""
    );
    const [nombre, setNombre] = useState(preguntaInicial?.nombre ?? "");
    const [enunciado, setEnunciado] = useState(preguntaInicial?.enunciado ?? "");
    const [descripcion, setDescripcion] = useState(
        preguntaInicial?.descripcion ?? ""
    );
    const [codigoOpcionRespuesta, setCodigoOpcionRespuesta] = useState(
        preguntaInicial?.codigoOpcionRespuesta ?? ""
    );
    const [filas, setFilas] = useState<FilaPonderacionForm[]>(() =>
        construirFilasIniciales(preguntaInicial)
    );

    const [competencias, setCompetencias] = useState<CompetenciaCombo[]>([]);
    const [factores, setFactores] = useState<FactorCombo[]>([]);
    const [opciones, setOpciones] = useState<OpcionRespuesta[]>([]);
    const [cargandoFactores, setCargandoFactores] = useState(false);
    const [avisoCatalogos, setAvisoCatalogos] = useState<string | null>(null);

    const [errores, setErrores] = useState<ErroresFormularioPregunta>({
        filas: {},
        resumen: [],
    });
    const [errorServidor, setErrorServidor] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);
    const [preguntaGuardada, setPreguntaGuardada] =
        useState<PreguntaDetalle | null>(null);

    useEffect(() => {
        let cancelado = false;

        listarOpcionesRespuesta()
            .then((listaOpciones) => {
                if (!cancelado) {
                    setOpciones(listaOpciones);
                }
            })
            .catch(() => {
                if (!cancelado) {
                    setAvisoCatalogos(
                        "No se pudieron cargar las opciones de respuesta. Verificá el backend."
                    );
                }
            });

        if (modo === "alta") {
            listarCompetencias()
                .then((listaCompetencias) => {
                    if (!cancelado) {
                        setCompetencias(listaCompetencias);
                    }
                })
                .catch(() => {
                    if (!cancelado) {
                        setAvisoCatalogos(
                            "Los combos de Competencia y Factor estarán disponibles cuando los endpoints de estructura estén activos."
                        );
                    }
                });
        }

        return () => {
            cancelado = true;
        };
    }, [modo]);

    const handleCambioCompetencia = async (
        e: React.ChangeEvent<HTMLSelectElement>
    ) => {
        const nuevoCodigo = e.target.value;
        setCodigoCompetencia(nuevoCodigo);
        setCodigoFactor("");
        setFactores([]);

        if (!nuevoCodigo) {
            return;
        }

        setCargandoFactores(true);
        try {
            const lista = await listarFactoresPorCompetencia(nuevoCodigo);
            setFactores(lista);
            setAvisoCatalogos(null);
        } catch {
            setFactores([]);
            setAvisoCatalogos(
                "No se pudieron cargar los factores de la competencia seleccionada."
            );
        } finally {
            setCargandoFactores(false);
        }
    };

    const handleCambioOpcion = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const nuevoCodigo = e.target.value;
        setCodigoOpcionRespuesta(nuevoCodigo);
        setErrores((prev) => ({
            ...prev,
            codigoOpcionRespuesta: undefined,
            ponderaciones: undefined,
            filas: {},
        }));

        if (!nuevoCodigo) {
            setFilas([]);
            return;
        }

        if (
            esEdicion &&
            preguntaInicial &&
            nuevoCodigo === preguntaInicial.codigoOpcionRespuesta
        ) {
            setFilas(construirFilasIniciales(preguntaInicial));
            return;
        }

        const opcionEncontrada = opciones.find((o) => o.codigo === nuevoCodigo);
        if (opcionEncontrada) {
            setFilas(construirFilasDesdeOpcion(opcionEncontrada));
        } else {
            setFilas([]);
        }
    };

    const handleCambioPonderacion = (idValorOpcion: string, valor: string) => {
        setFilas((prev) =>
            prev.map((fila) =>
                fila.idValorOpcion === idValorOpcion
                    ? { ...fila, ponderacion: valor }
                    : fila
            )
        );
    };

    const resetearParaOtra = () => {
        setCodigoCompetencia("");
        setCodigoFactor("");
        setFactores([]);
        setNombre("");
        setEnunciado("");
        setDescripcion("");
        setCodigoOpcionRespuesta("");
        setFilas([]);
        setErrores({ filas: {}, resumen: [] });
        setErrorServidor(null);
        setPreguntaGuardada(null);
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setErrorServidor(null);

        const validacion = validarFormularioPregunta({
            modo,
            codigoCompetencia,
            codigoFactor,
            nombre,
            enunciado,
            codigoOpcionRespuesta,
            filas,
        });
        setErrores(validacion);

        if (validacion.resumen.length > 0) {
            return;
        }

        const ponderacionesPayload = filas.map((f) => ({
            idValorOpcion: f.idValorOpcion,
            ponderacion: Number(f.ponderacion),
        }));

        setEnviando(true);
        try {
            let guardada: PreguntaDetalle;

            if (esEdicion && preguntaInicial) {
                guardada = await modificarPregunta(preguntaInicial.id, {
                    nombre: nombre.trim(),
                    enunciado: enunciado.trim(),
                    ...(descripcion.trim()
                        ? { descripcion: descripcion.trim() }
                        : {}),
                    codigoOpcionRespuesta,
                    ponderaciones: ponderacionesPayload,
                });
            } else {
                guardada = await crearPregunta({
                    codigoCompetencia,
                    codigoFactor,
                    nombre: nombre.trim(),
                    enunciado: enunciado.trim(),
                    ...(descripcion.trim()
                        ? { descripcion: descripcion.trim() }
                        : {}),
                    codigoOpcionRespuesta,
                    ponderaciones: ponderacionesPayload,
                });
            }

            setPreguntaGuardada(guardada);
        } catch (err) {
            const mensaje =
                err instanceof Error
                    ? err.message
                    : "No se pudo guardar la pregunta.";
            setErrorServidor(mensaje);
        } finally {
            setEnviando(false);
        }
    };

    const { suma, todasValidas } = calcularSumaPonderaciones(filas);
    const sumaEsDiez = todasValidas && Math.abs(suma - 10) <= TOLERANCIA_SUMA;
    const sumaFormateada = Number.isInteger(suma)
        ? String(suma)
        : suma.toFixed(2);

    return (
        <div className="min-h-screen bg-[#FFFFFF] text-[#020202] flex flex-col">
            <PreguntasHeader
                titulo={esEdicion ? "Modificar pregunta" : "Alta de preguntas"}
            />

            <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">
                <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="rounded-md border-l-4 border-[#1A365D] bg-[#D9D9D9] p-6 sm:p-8 shadow-sm flex flex-col gap-6"
                >
                    {/* Fila superior: Competencia, Factor y Nombre de Pregunta */}
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                        <div>
                            <label
                                htmlFor="pregunta-competencia"
                                className="mb-1.5 block text-xs font-medium text-[#020202]"
                            >
                                Competencia *
                            </label>
                            <select
                                id="pregunta-competencia"
                                value={codigoCompetencia}
                                disabled={esEdicion}
                                onChange={handleCambioCompetencia}
                                className={`w-full rounded-md bg-[#FFFFFF] px-3 py-2 text-sm text-[#020202] focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-600 ${
                                    errores.codigoCompetencia
                                        ? "border border-red-600 focus:ring-red-600"
                                        : "focus:ring-[#1A365D]"
                                }`}
                            >
                                {esEdicion && preguntaInicial ? (
                                    <option value={preguntaInicial.codigoCompetencia}>
                                        {preguntaInicial.nombreCompetencia}
                                    </option>
                                ) : (
                                    <>
                                        <option value="">
                                            Seleccionar Competencia
                                        </option>
                                        {competencias.map((c) => (
                                            <option key={c.codigo} value={c.codigo}>
                                                {c.nombre}
                                            </option>
                                        ))}
                                    </>
                                )}
                            </select>
                            {errores.codigoCompetencia && (
                                <p className="mt-1 text-xs text-red-600">
                                    {errores.codigoCompetencia}
                                </p>
                            )}
                        </div>

                        <div>
                            <label
                                htmlFor="pregunta-factor"
                                className="mb-1.5 block text-xs font-medium text-[#020202]"
                            >
                                Factor *
                            </label>
                            <select
                                id="pregunta-factor"
                                value={codigoFactor}
                                disabled={
                                    esEdicion ||
                                    !codigoCompetencia ||
                                    cargandoFactores
                                }
                                onChange={(e) => setCodigoFactor(e.target.value)}
                                className={`w-full rounded-md bg-[#FFFFFF] px-3 py-2 text-sm text-[#020202] focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-600 ${
                                    errores.codigoFactor
                                        ? "border border-red-600 focus:ring-red-600"
                                        : "focus:ring-[#1A365D]"
                                }`}
                            >
                                {esEdicion && preguntaInicial ? (
                                    <option value={preguntaInicial.codigoFactor}>
                                        {preguntaInicial.nombreFactor}
                                    </option>
                                ) : (
                                    <>
                                        <option value="">
                                            {cargandoFactores
                                                ? "Cargando factores..."
                                                : "Seleccionar Factor"}
                                        </option>
                                        {factores.map((f) => (
                                            <option key={f.codigo} value={f.codigo}>
                                                {f.nombre}
                                            </option>
                                        ))}
                                    </>
                                )}
                            </select>
                            {errores.codigoFactor && (
                                <p className="mt-1 text-xs text-red-600">
                                    {errores.codigoFactor}
                                </p>
                            )}
                        </div>

                        <div>
                            <label
                                htmlFor="pregunta-nombre"
                                className="mb-1.5 block text-xs font-medium text-[#020202]"
                            >
                                Nombre de Pregunta *
                            </label>
                            <input
                                id="pregunta-nombre"
                                type="text"
                                value={nombre}
                                onChange={(e) => setNombre(e.target.value)}
                                placeholder="Ingrese Nombre"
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
                    </div>

                    {avisoCatalogos && (
                        <p className="text-xs text-neutral-700">{avisoCatalogos}</p>
                    )}

                    {/* Fila principal: izquierda (Pregunta + Descripción) / derecha (Opción + Tabla ponderaciones) */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <div className="flex flex-col gap-5">
                            <div>
                                <label
                                    htmlFor="pregunta-enunciado"
                                    className="mb-1.5 block text-xs font-medium text-[#020202]"
                                >
                                    Pregunta *
                                </label>
                                <textarea
                                    id="pregunta-enunciado"
                                    rows={4}
                                    value={enunciado}
                                    onChange={(e) => setEnunciado(e.target.value)}
                                    placeholder="Ingrese Pregunta"
                                    className={`w-full rounded-md bg-[#FFFFFF] px-3 py-2 text-sm text-[#020202] placeholder:text-neutral-400 focus:outline-none focus:ring-2 ${
                                        errores.enunciado
                                            ? "border border-red-600 focus:ring-red-600"
                                            : "focus:ring-[#1A365D]"
                                    }`}
                                />
                                {errores.enunciado && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errores.enunciado}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="pregunta-descripcion"
                                    className="mb-1.5 block text-xs font-medium text-[#020202]"
                                >
                                    Descripción
                                </label>
                                <textarea
                                    id="pregunta-descripcion"
                                    rows={3}
                                    value={descripcion}
                                    onChange={(e) => setDescripcion(e.target.value)}
                                    placeholder="Ingrese la Descripción"
                                    className="w-full rounded-md bg-[#FFFFFF] px-3 py-2 text-sm text-[#020202] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#1A365D]"
                                />
                            </div>
                        </div>

                        <div className="flex flex-col gap-4">
                            <div>
                                <label
                                    htmlFor="pregunta-opcion"
                                    className="mb-1.5 block text-xs font-medium text-[#020202]"
                                >
                                    Opción de Respuesta *
                                </label>
                                <select
                                    id="pregunta-opcion"
                                    value={codigoOpcionRespuesta}
                                    onChange={handleCambioOpcion}
                                    className={`w-full rounded-md bg-[#FFFFFF] px-3 py-2 text-sm text-[#020202] focus:outline-none focus:ring-2 ${
                                        errores.codigoOpcionRespuesta
                                            ? "border border-red-600 focus:ring-red-600"
                                            : "focus:ring-[#1A365D]"
                                    }`}
                                >
                                    <option value="">
                                        Seleccione Opción de Respuesta
                                    </option>
                                    {opciones.map((op) => (
                                        <option key={op.codigo} value={op.codigo}>
                                            {op.nombre}
                                        </option>
                                    ))}
                                </select>
                                {errores.codigoOpcionRespuesta && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errores.codigoOpcionRespuesta}
                                    </p>
                                )}
                            </div>

                            {filas.length > 0 && (
                                <div className="rounded-md bg-[#DFDFDF] p-3 border-l-4 border-[#1A365D] shadow-xs">
                                    <div className="overflow-x-auto">
                                        <table className="w-full border-collapse text-xs sm:text-sm">
                                            <thead>
                                                <tr className="border-b border-black/20 text-left text-neutral-700">
                                                    <th className="py-2 px-2 font-semibold w-16">
                                                        Orden
                                                    </th>
                                                    <th className="py-2 px-2 font-semibold">
                                                        DESCRIPCIÓN
                                                    </th>
                                                    <th className="py-2 px-2 font-semibold w-32">
                                                        PONDERACIÓN
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-black/15">
                                                {filas.map((fila) => {
                                                    const errorFila =
                                                        errores.filas[
                                                            fila.idValorOpcion
                                                        ];
                                                    return (
                                                        <tr key={fila.idValorOpcion}>
                                                            <td className="py-2 px-2 text-neutral-700">
                                                                {fila.orden}
                                                            </td>
                                                            <td className="py-2 px-2 text-[#020202]">
                                                                {fila.descripcion}
                                                            </td>
                                                            <td className="py-2 px-2">
                                                                <input
                                                                    type="number"
                                                                    min={0}
                                                                    max={10}
                                                                    step="0.5"
                                                                    aria-label={`Ponderación para ${fila.descripcion}`}
                                                                    value={
                                                                        fila.ponderacion
                                                                    }
                                                                    onChange={(e) =>
                                                                        handleCambioPonderacion(
                                                                            fila.idValorOpcion,
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                    className={`w-full rounded bg-[#FFFFFF] px-2.5 py-1 text-sm text-[#020202] focus:outline-none focus:ring-2 ${
                                                                        errorFila
                                                                            ? "border border-red-600 focus:ring-red-600"
                                                                            : "focus:ring-[#1A365D]"
                                                                    }`}
                                                                />
                                                                {errorFila && (
                                                                    <p className="mt-0.5 text-[11px] text-red-600">
                                                                        {errorFila}
                                                                    </p>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>

                                    {/* Indicador en vivo de suma = 10 */}
                                    <div
                                        aria-live="polite"
                                        className={`mt-3 flex items-center justify-between rounded border-l-4 px-3 py-2 text-xs font-semibold ${
                                            sumaEsDiez
                                                ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                                                : "border-red-600 bg-red-50 text-red-800"
                                        }`}
                                    >
                                        <span>
                                            Suma actual: {sumaFormateada} / 10
                                        </span>
                                        <span>
                                            {sumaEsDiez
                                                ? "Correcto"
                                                : "Debe sumar 10"}
                                        </span>
                                    </div>

                                    {errores.ponderaciones && (
                                        <p className="mt-2 text-xs font-medium text-red-600">
                                            {errores.ponderaciones}
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Errores globales sin tapar campos ni botones */}
                    {errores.resumen.length > 0 && (
                        <div
                            role="alert"
                            className="rounded-md border-l-4 border-red-600 bg-[#FFFFFF] px-4 py-3 text-xs text-red-700 shadow-xs"
                        >
                            <p className="flex items-center gap-1.5 font-semibold text-red-600">
                                <span aria-hidden="true">⚠</span>
                                <span>Completar campos obligatorios y validaciones:</span>
                            </p>
                            <ul className="mt-1.5 list-disc space-y-0.5 pl-5">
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
                                No se pudo guardar la pregunta
                            </p>
                            <p className="mt-0.5 text-xs sm:text-sm">
                                {errorServidor}
                            </p>
                        </div>
                    )}

                    {/* Botones inferiores */}
                    <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                        <Link
                            href="/preguntas"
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

            {/* Modal de éxito post-alta (CU 21) o post-modificación (CU 22) */}
            {preguntaGuardada && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="modal-pregunta-exito-titulo"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
                >
                    <div className="w-full max-w-md rounded-md border-2 border-[#1A365D] bg-[#DFDFDF] p-8 text-center shadow-xl">
                        {esEdicion ? (
                            <>
                                <p
                                    id="modal-pregunta-exito-titulo"
                                    className="text-base font-medium text-[#1A365D] sm:text-lg"
                                >
                                    La operación ha culminado con éxito
                                </p>

                                <div className="mt-7 flex justify-center">
                                    <button
                                        type="button"
                                        onClick={() => router.push("/preguntas")}
                                        className="cursor-pointer rounded-md bg-[#1A365D] px-7 py-2 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#132948]"
                                    >
                                        Aceptar
                                    </button>
                                </div>
                            </>
                        ) : (
                            <>
                                <p
                                    id="modal-pregunta-exito-titulo"
                                    className="text-base font-medium text-[#1A365D] sm:text-lg"
                                >
                                    La pregunta &ldquo;{preguntaGuardada.nombre}
                                    &rdquo; se ha cargado correctamente.
                                </p>
                                <p className="mt-4 text-sm font-medium text-[#1A365D]">
                                    ¿Desea cargar otra pregunta?
                                </p>

                                <div className="mt-7 flex items-center justify-center gap-12">
                                    <button
                                        type="button"
                                        onClick={() => router.push("/preguntas")}
                                        className="cursor-pointer rounded-md bg-[#020202] px-7 py-2 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-neutral-800"
                                    >
                                        No
                                    </button>

                                    <button
                                        type="button"
                                        onClick={resetearParaOtra}
                                        className="cursor-pointer rounded-md bg-[#1A365D] px-7 py-2 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#132948]"
                                    >
                                        Sí
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
