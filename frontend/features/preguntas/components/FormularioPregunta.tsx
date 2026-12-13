"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import type { OpcionRespuesta } from "@/features/opciones/types/opcion";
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
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 lg:px-8 flex flex-col gap-6">
            <PageHeader
                titulo={esEdicion ? "Modificar Pregunta" : "Alta de Pregunta"}
                subtitulo={
                    esEdicion
                        ? "Actualizá el enunciado, la escala y la distribución de ponderaciones (suma = 10)"
                        : "Cargá una nueva pregunta asignando competencia, factor y ponderaciones que sumen exactamente 10"
                }
            />

            <form
                onSubmit={handleSubmit}
                noValidate
                className="rounded-xl border border-slate-200/90 bg-white p-6 shadow-2xs sm:p-8 flex flex-col gap-6"
            >
                {/* Fila superior: Competencia, Factor y Nombre de Pregunta */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div>
                        <label
                            htmlFor="pregunta-competencia"
                            className="mb-1.5 block text-xs font-medium text-slate-700"
                        >
                            Competencia <span className="text-rose-600">*</span>
                        </label>
                        <select
                            id="pregunta-competencia"
                            value={codigoCompetencia}
                            disabled={esEdicion}
                            onChange={handleCambioCompetencia}
                            className={`w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-slate-900 shadow-2xs transition focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
                                errores.codigoCompetencia
                                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                                    : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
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
                            <p className="mt-1 text-xs text-rose-600">
                                {errores.codigoCompetencia}
                            </p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="pregunta-factor"
                            className="mb-1.5 block text-xs font-medium text-slate-700"
                        >
                            Factor <span className="text-rose-600">*</span>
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
                            className={`w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-slate-900 shadow-2xs transition focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
                                errores.codigoFactor
                                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                                    : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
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
                            <p className="mt-1 text-xs text-rose-600">
                                {errores.codigoFactor}
                            </p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="pregunta-nombre"
                            className="mb-1.5 block text-xs font-medium text-slate-700"
                        >
                            Nombre de Pregunta{" "}
                            <span className="text-rose-600">*</span>
                        </label>
                        <input
                            id="pregunta-nombre"
                            type="text"
                            value={nombre}
                            onChange={(e) => setNombre(e.target.value)}
                            placeholder="Ingrese Nombre"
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
                </div>

                {avisoCatalogos && (
                    <p className="text-xs text-amber-700">{avisoCatalogos}</p>
                )}

                {/* Fila principal: izquierda (Enunciado + Descripción) / derecha (Opción + Tabla ponderaciones) */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <div className="flex flex-col gap-5">
                        <div>
                            <label
                                htmlFor="pregunta-enunciado"
                                className="mb-1.5 block text-xs font-medium text-slate-700"
                            >
                                Enunciado de la Pregunta{" "}
                                <span className="text-rose-600">*</span>
                            </label>
                            <textarea
                                id="pregunta-enunciado"
                                rows={4}
                                value={enunciado}
                                onChange={(e) => setEnunciado(e.target.value)}
                                placeholder="Escriba el enunciado que verá el candidato..."
                                className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:outline-none focus:ring-2 ${
                                    errores.enunciado
                                        ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                                        : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                                }`}
                            />
                            {errores.enunciado && (
                                <p className="mt-1 text-xs text-rose-600">
                                    {errores.enunciado}
                                </p>
                            )}
                        </div>

                        <div>
                            <label
                                htmlFor="pregunta-descripcion"
                                className="mb-1.5 block text-xs font-medium text-slate-700"
                            >
                                Descripción / Aclaración (opcional)
                            </label>
                            <textarea
                                id="pregunta-descripcion"
                                rows={3}
                                value={descripcion}
                                onChange={(e) => setDescripcion(e.target.value)}
                                placeholder="Información adicional o contexto..."
                                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                        </div>
                    </div>

                    <div className="flex flex-col gap-4">
                        <div>
                            <label
                                htmlFor="pregunta-opcion"
                                className="mb-1.5 block text-xs font-medium text-slate-700"
                            >
                                Opción de Respuesta{" "}
                                <span className="text-rose-600">*</span>
                            </label>
                            <select
                                id="pregunta-opcion"
                                value={codigoOpcionRespuesta}
                                onChange={handleCambioOpcion}
                                className={`w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-slate-900 shadow-2xs transition focus:outline-none focus:ring-2 ${
                                    errores.codigoOpcionRespuesta
                                        ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                                        : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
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
                                <p className="mt-1 text-xs text-rose-600">
                                    {errores.codigoOpcionRespuesta}
                                </p>
                            )}
                        </div>

                        {filas.length > 0 && (
                            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                                <div className="overflow-x-auto">
                                    <table className="w-full border-collapse text-xs sm:text-sm">
                                        <thead>
                                            <tr className="border-b border-slate-200 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                                <th className="py-2 px-2 w-14">
                                                    Orden
                                                </th>
                                                <th className="py-2 px-2">
                                                    Descripción
                                                </th>
                                                <th className="py-2 px-2 w-28">
                                                    Ponderación
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-200/70">
                                            {filas.map((fila) => {
                                                const errorFila =
                                                    errores.filas[
                                                        fila.idValorOpcion
                                                    ];
                                                return (
                                                    <tr key={fila.idValorOpcion}>
                                                        <td className="py-2.5 px-2 font-mono text-xs text-slate-500">
                                                            {fila.orden}
                                                        </td>
                                                        <td className="py-2.5 px-2 font-medium text-slate-800">
                                                            {fila.descripcion}
                                                        </td>
                                                        <td className="py-2.5 px-2">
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
                                                                        e.target
                                                                            .value
                                                                    )
                                                                }
                                                                className={`w-full rounded-lg border bg-white px-2.5 py-1.5 font-mono text-sm text-slate-900 shadow-2xs transition focus:outline-none focus:ring-2 ${
                                                                    errorFila
                                                                        ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                                                                        : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                                                                }`}
                                                            />
                                                            {errorFila && (
                                                                <p className="mt-0.5 text-[11px] text-rose-600">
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
                                    className={`mt-3.5 flex items-center justify-between rounded-lg border px-3.5 py-2 text-xs font-semibold ${
                                        sumaEsDiez
                                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                            : "border-rose-200 bg-rose-50 text-rose-800"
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
                                    <p className="mt-2 text-xs font-medium text-rose-600">
                                        {errores.ponderaciones}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Errores globales */}
                {errores.resumen.length > 0 && (
                    <div
                        role="alert"
                        className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-xs text-rose-800"
                    >
                        <p className="flex items-center gap-1.5 font-semibold text-rose-700">
                            <AlertCircle className="h-4 w-4 shrink-0" />
                            <span>
                                Completar campos obligatorios y validaciones:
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
                                No se pudo guardar la pregunta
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
                        href="/preguntas"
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

            {/* Modal de éxito post-alta (CU 21) o post-modificación (CU 22) */}
            {preguntaGuardada && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="modal-pregunta-exito-titulo"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
                >
                    <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-2xl">
                        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                            <CheckCircle2 className="h-6 w-6" />
                        </span>

                        {esEdicion ? (
                            <>
                                <p
                                    id="modal-pregunta-exito-titulo"
                                    className="mt-4 text-base font-semibold text-slate-900"
                                >
                                    La operación ha culminado con éxito
                                </p>

                                <div className="mt-6 flex justify-center">
                                    <button
                                        type="button"
                                        onClick={() => router.push("/preguntas")}
                                        className="cursor-pointer rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
                                    >
                                        Aceptar
                                    </button>
                                </div>
                            </>
                        ) : (
                            <>
                                <p
                                    id="modal-pregunta-exito-titulo"
                                    className="mt-4 text-base font-semibold text-slate-900"
                                >
                                    La pregunta &ldquo;{preguntaGuardada.nombre}
                                    &rdquo; se ha cargado correctamente.
                                </p>
                                <p className="mt-2 text-sm text-slate-600">
                                    ¿Desea cargar otra pregunta?
                                </p>

                                <div className="mt-6 flex items-center justify-center gap-3">
                                    <button
                                        type="button"
                                        onClick={() => router.push("/preguntas")}
                                        className="cursor-pointer rounded-lg border border-slate-200 bg-white px-6 py-2.5 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50"
                                    >
                                        No
                                    </button>

                                    <button
                                        type="button"
                                        onClick={resetearParaOtra}
                                        className="cursor-pointer rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
                                    >
                                        Sí
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
        </main>
    );
}
