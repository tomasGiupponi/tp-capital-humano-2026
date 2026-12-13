"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
    AlertCircle,
    ArrowLeft,
    ArrowRight,
    BarChart3,
    Briefcase,
    Check,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Copy,
    FileSpreadsheet,
    Plus,
    RotateCcw,
    Search,
    SlidersHorizontal,
    Trash2,
    Users,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import {
    buscarCandidatos,
    exportarClavesExcel,
    generarEvaluacion,
    listarPuestos,
    validarCandidatos,
    validarPuesto,
} from "@/features/evaluaciones/services/evaluacionService";
import type {
    CandidatoResumen,
    EvaluacionCreadaResponse,
    PuestoEvaluacion,
} from "@/features/evaluaciones/types/evaluacion";

type PasoWizard = 1 | 2 | 3;

const CANDIDATOS_POR_PAGINA = 6;

const PASOS: { numero: PasoWizard; etiqueta: string }[] = [
    { numero: 1, etiqueta: "Selección de Candidatos" },
    { numero: 2, etiqueta: "Puesto y Competencias" },
    { numero: 3, etiqueta: "Claves y Exportación" },
];

export default function NuevaEvaluacionPage() {
    const [paso, setPaso] = useState<PasoWizard>(1);

    // Estado Paso 1: Búsqueda y selección de candidatos
    const [apellidoFiltro, setApellidoFiltro] = useState("");
    const [nombreFiltro, setNombreFiltro] = useState("");
    const [nroFiltro, setNroFiltro] = useState("");
    const [resultados, setResultados] = useState<CandidatoResumen[]>([]);
    const [paginaActual, setPaginaActual] = useState(1);
    const [seleccionados, setSeleccionados] = useState<CandidatoResumen[]>([]);
    const [cargandoCandidatos, setCargandoCandidatos] = useState(true);
    const [validandoCandidatos, setValidandoCandidatos] = useState(false);

    // Estado Paso 2: Selección y validación de puesto
    const [puestos, setPuestos] = useState<PuestoEvaluacion[]>([]);
    const [cargandoPuestos, setCargandoPuestos] = useState(false);
    const [codigoPuestoElegido, setCodigoPuestoElegido] = useState("");
    const [puestoValidado, setPuestoValidado] = useState<PuestoEvaluacion | null>(
        null
    );
    const [validandoPuesto, setValidandoPuesto] = useState(false);
    const [generando, setGenerando] = useState(false);

    // Estado Paso 3: Evaluación creada, feedback de copia y descarga Excel
    const [evaluacionCreada, setEvaluacionCreada] =
        useState<EvaluacionCreadaResponse | null>(null);
    const [claveCopiada, setClaveCopiada] = useState<string | null>(null);
    const [exportandoExcel, setExportandoExcel] = useState(false);
    const [mensajeExitoExcel, setMensajeExitoExcel] = useState<string | null>(
        null
    );

    // Mensajes globales
    const [error, setError] = useState<string | null>(null);

    const ejecutarBusquedaCandidatos = useCallback(
        async (apellido?: string, nombre?: string, nroCandidato?: string) => {
            setCargandoCandidatos(true);
            setError(null);

            try {
                const lista = await buscarCandidatos({
                    apellido,
                    nombre,
                    nroCandidato,
                });
                setResultados(lista);
                setPaginaActual(1);
            } catch (err) {
                setError(
                    err instanceof Error
                        ? err.message
                        : "Error al buscar candidatos."
                );
                setResultados([]);
                setPaginaActual(1);
            } finally {
                setCargandoCandidatos(false);
            }
        },
        []
    );

    useEffect(() => {
        let cancelado = false;

        buscarCandidatos()
            .then((lista) => {
                if (!cancelado) {
                    setResultados(lista);
                    setPaginaActual(1);
                }
            })
            .catch((err) => {
                if (!cancelado) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Error al buscar candidatos."
                    );
                    setResultados([]);
                }
            })
            .finally(() => {
                if (!cancelado) {
                    setCargandoCandidatos(false);
                }
            });

        return () => {
            cancelado = true;
        };
    }, []);

    const handleBuscarCandidatos = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (nroFiltro.trim() && !/^\d+$/.test(nroFiltro.trim())) {
            setError("El número de candidato debe contener solo dígitos.");
            return;
        }
        void ejecutarBusquedaCandidatos(apellidoFiltro, nombreFiltro, nroFiltro);
    };

    const handleLimpiarFiltros = () => {
        setApellidoFiltro("");
        setNombreFiltro("");
        setNroFiltro("");
        void ejecutarBusquedaCandidatos();
    };

    const estaSeleccionado = (nroCandidato: number) =>
        seleccionados.some((c) => c.nroCandidato === nroCandidato);

    const agregarCandidato = (candidato: CandidatoResumen) => {
        if (estaSeleccionado(candidato.nroCandidato)) {
            return;
        }
        setError(null);
        setSeleccionados((prev) => [...prev, candidato]);
    };

    const quitarCandidato = (nroCandidato: number) => {
        setError(null);
        setSeleccionados((prev) =>
            prev.filter((c) => c.nroCandidato !== nroCandidato)
        );
    };

    const handleAvanzarAPuesto = async () => {
        setError(null);
        if (seleccionados.length === 0) {
            setError(
                "Debe seleccionar al menos un candidato para continuar con la evaluación."
            );
            return;
        }

        setValidandoCandidatos(true);
        try {
            const nros = seleccionados.map((c) => c.nroCandidato);
            await validarCandidatos(nros);

            setCargandoPuestos(true);
            const listaPuestos = await listarPuestos();
            setPuestos(listaPuestos);
            setPaso(2);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "No se pudieron validar los candidatos seleccionados."
            );
        } finally {
            setValidandoCandidatos(false);
            setCargandoPuestos(false);
        }
    };

    const handleSeleccionarPuesto = async (codigo: string) => {
        setCodigoPuestoElegido(codigo);
        setPuestoValidado(null);
        setError(null);

        if (!codigo) {
            return;
        }

        setValidandoPuesto(true);
        try {
            const detalle = await validarPuesto(codigo);
            setPuestoValidado(detalle);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "El puesto seleccionado no puede ser evaluado."
            );
            setPuestoValidado(null);
        } finally {
            setValidandoPuesto(false);
        }
    };

    const handleGenerarEvaluacion = async () => {
        setError(null);
        if (!puestoValidado) {
            setError("Debe seleccionar un puesto evaluable antes de generar.");
            return;
        }

        setGenerando(true);
        try {
            const nros = seleccionados.map((c) => c.nroCandidato);
            const resultado = await generarEvaluacion(
                puestoValidado.codigo,
                nros
            );
            setEvaluacionCreada(resultado);
            setPaso(3);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "No se pudo generar la evaluación."
            );
        } finally {
            setGenerando(false);
        }
    };

    const handleCopiarClave = async (clave: string) => {
        try {
            await navigator.clipboard.writeText(clave);
            setClaveCopiada(clave);
            setTimeout(() => {
                setClaveCopiada((actual) => (actual === clave ? null : actual));
            }, 2000);
        } catch {
            setError("No se pudo copiar la clave al portapapeles.");
        }
    };

    const handleExportarExcel = async () => {
        if (!evaluacionCreada) {
            return;
        }
        setError(null);
        setMensajeExitoExcel(null);
        setExportandoExcel(true);

        try {
            const { blob, nombreArchivo } = await exportarClavesExcel(
                evaluacionCreada.evaluacionId
            );
            const url = window.URL.createObjectURL(blob);
            const enlace = document.createElement("a");
            enlace.href = url;
            enlace.download = nombreArchivo;
            document.body.appendChild(enlace);
            enlace.click();
            enlace.remove();
            window.URL.revokeObjectURL(url);
            setMensajeExitoExcel(
                `Archivo "${nombreArchivo}" descargado correctamente.`
            );
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Error al exportar las claves a Excel."
            );
        } finally {
            setExportandoExcel(false);
        }
    };

    const handleReiniciarFlujo = () => {
        setPaso(1);
        setSeleccionados([]);
        setCodigoPuestoElegido("");
        setPuestoValidado(null);
        setEvaluacionCreada(null);
        setMensajeExitoExcel(null);
        setError(null);
        void ejecutarBusquedaCandidatos();
    };

    // Paginación real sobre resultados
    const totalPaginas = Math.max(
        1,
        Math.ceil(resultados.length / CANDIDATOS_POR_PAGINA)
    );
    const paginaSegura = Math.min(paginaActual, totalPaginas);
    const indiceInicio = (paginaSegura - 1) * CANDIDATOS_POR_PAGINA;
    const resultadosPaginados = resultados.slice(
        indiceInicio,
        indiceInicio + CANDIDATOS_POR_PAGINA
    );

    return (
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 flex flex-col gap-6">
            <PageHeader
                titulo="Evaluar Candidatos"
                subtitulo="Asigne evaluaciones específicas a postulantes según puesto o función"
            />

            {/* Stepper horizontal limpio */}
            <nav
                aria-label="Progreso de la evaluación"
                className="rounded-xl border border-slate-200/90 bg-white px-5 py-4 shadow-2xs"
            >
                <ol className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    {PASOS.map((item, idx) => {
                        const activo = paso === item.numero;
                        const completado = paso > item.numero;
                        return (
                            <React.Fragment key={item.numero}>
                                <li className="flex items-center gap-3">
                                    <span
                                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
                                            activo
                                                ? "bg-indigo-600 text-white shadow-2xs"
                                                : completado
                                                  ? "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200"
                                                  : "border border-slate-300 bg-white text-slate-400"
                                        }`}
                                    >
                                        {completado ? (
                                            <Check className="h-3.5 w-3.5" />
                                        ) : (
                                            item.numero
                                        )}
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <span
                                            className={`text-sm ${
                                                activo
                                                    ? "font-semibold text-slate-900"
                                                    : completado
                                                      ? "font-medium text-slate-700"
                                                      : "text-slate-400"
                                            }`}
                                        >
                                            {item.etiqueta}
                                        </span>
                                        {activo && (
                                            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-200/70">
                                                Activo
                                            </span>
                                        )}
                                    </div>
                                </li>
                                {idx < PASOS.length - 1 && (
                                    <div
                                        aria-hidden="true"
                                        className="hidden sm:flex flex-1 items-center px-2"
                                    >
                                        <div
                                            className={`h-px flex-1 ${
                                                paso > item.numero
                                                    ? "bg-emerald-300"
                                                    : "bg-slate-200"
                                            }`}
                                        />
                                        <ArrowRight
                                            className={`ml-1 h-3.5 w-3.5 shrink-0 ${
                                                paso > item.numero
                                                    ? "text-emerald-500"
                                                    : "text-slate-300"
                                            }`}
                                        />
                                    </div>
                                )}
                            </React.Fragment>
                        );
                    })}
                </ol>
            </nav>

            {/* Banner de error global */}
            {error && (
                <div
                    role="alert"
                    className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-800 shadow-2xs"
                >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <div>
                        <strong className="font-semibold">Atención: </strong>
                        {error}
                    </div>
                </div>
            )}

            {/* ==================== PASO 1: CANDIDATOS ==================== */}
            {paso === 1 && (
                <div className="flex flex-col gap-6">
                    {/* Tarjeta de filtros */}
                    <section
                        aria-label="Filtros de búsqueda de candidatos"
                        className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs"
                    >
                        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900">
                            <SlidersHorizontal className="h-4 w-4 text-slate-500" />
                            <span>Filtros de Búsqueda</span>
                        </div>

                        <form
                            onSubmit={handleBuscarCandidatos}
                            className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end"
                        >
                            <div>
                                <label
                                    htmlFor="filtro-apellido"
                                    className="mb-1.5 block text-xs font-medium text-slate-700"
                                >
                                    Apellido
                                </label>
                                <input
                                    id="filtro-apellido"
                                    type="text"
                                    value={apellidoFiltro}
                                    onChange={(e) =>
                                        setApellidoFiltro(e.target.value)
                                    }
                                    placeholder="Ej: Blanco"
                                    className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="filtro-nombre"
                                    className="mb-1.5 block text-xs font-medium text-slate-700"
                                >
                                    Nombre
                                </label>
                                <input
                                    id="filtro-nombre"
                                    type="text"
                                    value={nombreFiltro}
                                    onChange={(e) =>
                                        setNombreFiltro(e.target.value)
                                    }
                                    placeholder="Ej: Facundo"
                                    className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="filtro-nro"
                                    className="mb-1.5 block text-xs font-medium text-slate-700"
                                >
                                    Número
                                </label>
                                <input
                                    id="filtro-nro"
                                    type="text"
                                    inputMode="numeric"
                                    value={nroFiltro}
                                    onChange={(e) =>
                                        setNroFiltro(e.target.value)
                                    }
                                    placeholder="Ej: 1001"
                                    className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 shadow-2xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                />
                            </div>

                            <div className="flex items-center gap-2.5">
                                <button
                                    type="button"
                                    onClick={handleLimpiarFiltros}
                                    className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 hover:border-slate-300"
                                >
                                    Limpiar
                                </button>
                                <button
                                    type="submit"
                                    disabled={cargandoCandidatos}
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-2xs transition hover:bg-indigo-700 disabled:opacity-60"
                                >
                                    <Search className="h-4 w-4" />
                                    {cargandoCandidatos ? "Buscando..." : "Buscar"}
                                </button>
                            </div>
                        </form>
                    </section>

                    {/* Dos columnas: Resultados (7) vs Candidatos a Evaluar (5) */}
                    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                        {/* Resultados de la búsqueda */}
                        <section className="lg:col-span-7 rounded-xl border border-slate-200/90 bg-white shadow-2xs overflow-hidden flex flex-col">
                            <div className="border-b border-slate-100 px-5 py-4 flex items-center justify-between gap-2">
                                <h2 className="text-[15px] font-semibold text-slate-900">
                                    Resultados de la Búsqueda{" "}
                                    <span className="font-normal text-slate-500">
                                        ({resultados.length}{" "}
                                        {resultados.length === 1
                                            ? "encontrado"
                                            : "encontrados"}
                                        )
                                    </span>
                                </h2>
                            </div>

                            {cargandoCandidatos ? (
                                <div className="px-5 py-12 text-center text-sm text-slate-500">
                                    Cargando candidatos...
                                </div>
                            ) : resultados.length === 0 ? (
                                <div className="px-5 py-12 text-center text-sm text-slate-500">
                                    No se encontraron candidatos con esos criterios.
                                </div>
                            ) : (
                                <>
                                    <ul className="divide-y divide-slate-100">
                                        {resultadosPaginados.map((cand) => {
                                            const yaAgregado = estaSeleccionado(
                                                cand.nroCandidato
                                            );
                                            return (
                                                <li
                                                    key={cand.nroCandidato}
                                                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50/70"
                                                >
                                                    <div className="min-w-0 flex-1 sm:min-w-[170px]">
                                                        <p className="truncate text-sm font-semibold text-slate-900">
                                                            {cand.apellido}{" "}
                                                            {cand.nombre}
                                                        </p>
                                                        <p className="mt-0.5 text-xs text-slate-500">
                                                            <span className="font-mono">
                                                                N° {cand.nroCandidato}
                                                            </span>
                                                            {cand.email && (
                                                                <span className="hidden sm:inline text-slate-400">
                                                                    {" "}
                                                                    · {cand.email}
                                                                </span>
                                                            )}
                                                        </p>
                                                    </div>

                                                    <div className="text-left sm:w-32">
                                                        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                                                            {cand.tipoDocumento}
                                                        </p>
                                                        <p className="font-mono text-xs font-medium text-slate-700">
                                                            {cand.nroDocumento}
                                                        </p>
                                                    </div>

                                                    <div>
                                                        {yaAgregado ? (
                                                            <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-indigo-200/70">
                                                                Seleccionado
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200/70">
                                                                Disponible
                                                            </span>
                                                        )}
                                                    </div>

                                                    <div>
                                                        <button
                                                            type="button"
                                                            disabled={yaAgregado}
                                                            onClick={() =>
                                                                agregarCandidato(cand)
                                                            }
                                                            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                                                yaAgregado
                                                                    ? "cursor-default border border-emerald-200 bg-emerald-50/80 text-emerald-700"
                                                                    : "cursor-pointer border border-indigo-200 bg-white text-indigo-700 shadow-2xs hover:border-indigo-300 hover:bg-indigo-50"
                                                            }`}
                                                        >
                                                            {yaAgregado ? (
                                                                <>
                                                                    <Check className="h-3.5 w-3.5" />
                                                                    Agregado
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <Plus className="h-3.5 w-3.5" />
                                                                    Agregar
                                                                </>
                                                            )}
                                                        </button>
                                                    </div>
                                                </li>
                                            );
                                        })}
                                    </ul>

                                    {/* Pie con paginación real */}
                                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-xs text-slate-500">
                                        <span>
                                            Mostrando {indiceInicio + 1}–
                                            {Math.min(
                                                indiceInicio + CANDIDATOS_POR_PAGINA,
                                                resultados.length
                                            )}{" "}
                                            de {resultados.length} candidatos
                                        </span>

                                        {totalPaginas > 1 && (
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    disabled={paginaSegura === 1}
                                                    onClick={() =>
                                                        setPaginaActual((p) =>
                                                            Math.max(1, p - 1)
                                                        )
                                                    }
                                                    aria-label="Página anterior"
                                                    className="cursor-pointer rounded-md p-1 text-slate-500 hover:bg-slate-200/60 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
                                                >
                                                    <ChevronLeft className="h-4 w-4" />
                                                </button>
                                                {Array.from(
                                                    { length: totalPaginas },
                                                    (_, i) => i + 1
                                                ).map((nro) => (
                                                    <button
                                                        key={nro}
                                                        type="button"
                                                        onClick={() =>
                                                            setPaginaActual(nro)
                                                        }
                                                        className={`h-7 min-w-7 cursor-pointer rounded-md px-2 text-xs font-medium transition ${
                                                            nro === paginaSegura
                                                                ? "bg-indigo-600 text-white shadow-2xs"
                                                                : "text-slate-600 hover:bg-slate-200/60"
                                                        }`}
                                                    >
                                                        {nro}
                                                    </button>
                                                ))}
                                                <button
                                                    type="button"
                                                    disabled={
                                                        paginaSegura === totalPaginas
                                                    }
                                                    onClick={() =>
                                                        setPaginaActual((p) =>
                                                            Math.min(
                                                                totalPaginas,
                                                                p + 1
                                                            )
                                                        )
                                                    }
                                                    aria-label="Página siguiente"
                                                    className="cursor-pointer rounded-md p-1 text-slate-500 hover:bg-slate-200/60 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
                                                >
                                                    <ChevronRight className="h-4 w-4" />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </>
                            )}
                        </section>

                        {/* Candidatos a Evaluar */}
                        <section className="lg:col-span-5 rounded-xl border border-slate-200/90 bg-white shadow-2xs overflow-hidden flex flex-col">
                            <div className="border-b border-slate-100 px-5 py-4 flex items-center justify-between gap-2">
                                <h2 className="text-[15px] font-semibold text-slate-900">
                                    Candidatos a Evaluar{" "}
                                    <span className="font-normal text-slate-500">
                                        ({seleccionados.length}{" "}
                                        {seleccionados.length === 1
                                            ? "seleccionado"
                                            : "seleccionados"}
                                        )
                                    </span>
                                </h2>
                                {seleccionados.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setSeleccionados([])}
                                        className="cursor-pointer text-xs font-medium text-rose-600 hover:text-rose-700 hover:underline"
                                    >
                                        Vaciar
                                    </button>
                                )}
                            </div>

                            {seleccionados.length === 0 ? (
                                <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                                        <Users className="h-5 w-5" />
                                    </span>
                                    <p className="mt-3 text-sm font-medium text-slate-700">
                                        Sin candidatos seleccionados
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500">
                                        Agregá postulantes desde el listado de resultados
                                        para armar la evaluación.
                                    </p>
                                </div>
                            ) : (
                                <ul className="divide-y divide-slate-100">
                                    {seleccionados.map((cand) => (
                                        <li
                                            key={cand.nroCandidato}
                                            className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50/70"
                                        >
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-semibold text-slate-900">
                                                    {cand.apellido} {cand.nombre}
                                                </p>
                                                <p className="mt-0.5 font-mono text-xs text-slate-500">
                                                    N° {cand.nroCandidato} ·{" "}
                                                    {cand.tipoDocumento}{" "}
                                                    {cand.nroDocumento}
                                                </p>
                                            </div>

                                            <span className="hidden sm:inline-flex shrink-0 items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                                                Por evaluar
                                            </span>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    quitarCandidato(
                                                        cand.nroCandidato
                                                    )
                                                }
                                                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 shadow-2xs transition hover:border-rose-300 hover:bg-rose-50"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                                Quitar
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}

                            <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-xs text-slate-500">
                                Seleccione 1 o más candidatos para continuar
                            </div>
                        </section>
                    </div>

                    {/* Barra inferior de acciones */}
                    <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200/80 pt-5">
                        <Link
                            href="/"
                            className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50"
                        >
                            Cancelar
                        </Link>
                        <button
                            type="button"
                            disabled={validandoCandidatos}
                            onClick={() => void handleAvanzarAPuesto()}
                            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-indigo-700 disabled:opacity-60"
                        >
                            <span>
                                {validandoCandidatos
                                    ? "Validando candidatos..."
                                    : "Siguiente Paso"}
                            </span>
                            <ArrowRight className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            )}

            {/* ==================== PASO 2: PUESTO Y COMPETENCIAS ==================== */}
            {paso === 2 && (
                <div className="flex flex-col gap-6">
                    {/* Resumen de candidatos validados */}
                    <section className="rounded-xl border border-indigo-200/70 bg-indigo-50/50 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-700">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-indigo-800">
                                <Users className="h-4 w-4" />
                                Candidatos validados ({seleccionados.length}):
                            </span>
                            <span>
                                {seleccionados
                                    .map(
                                        (c) =>
                                            `${c.apellido}, ${c.nombre} (#${c.nroCandidato})`
                                    )
                                    .join(" · ")}
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                setError(null);
                                setPaso(1);
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900 hover:underline"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            Modificar candidatos
                        </button>
                    </section>

                    {/* Selector de puesto */}
                    <section
                        aria-label="Selección de puesto"
                        className="rounded-xl border border-slate-200/90 bg-white p-6 shadow-2xs"
                    >
                        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                            <Briefcase className="h-4 w-4 text-indigo-600" />
                            <label htmlFor="selector-puesto">
                                Puesto o función a evaluar
                            </label>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                            El sistema verificará que cada competencia del puesto cuente
                            con factores evaluables y suficientes preguntas activas.
                        </p>

                        <select
                            id="selector-puesto"
                            value={codigoPuestoElegido}
                            disabled={cargandoPuestos || validandoPuesto}
                            onChange={(e) =>
                                void handleSeleccionarPuesto(e.target.value)
                            }
                            className="mt-4 w-full max-w-xl rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
                        >
                            <option value="">
                                {cargandoPuestos
                                    ? "Cargando puestos..."
                                    : "-- Seleccione un puesto --"}
                            </option>
                            {puestos.map((p) => (
                                <option key={p.codigo} value={p.codigo}>
                                    {p.codigo} — {p.nombre} ({p.empresa})
                                </option>
                            ))}
                        </select>

                        {validandoPuesto && (
                            <p className="mt-2.5 text-xs font-medium text-indigo-600">
                                Validando competencias y preguntas activas del puesto...
                            </p>
                        )}
                    </section>

                    {/* Grilla de competencias del puesto validado */}
                    {puestoValidado && (
                        <section className="rounded-xl border border-emerald-200 bg-white shadow-2xs overflow-hidden">
                            <div className="border-b border-emerald-100 bg-emerald-50/70 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h2 className="text-base font-semibold text-slate-900">
                                        {puestoValidado.nombre}{" "}
                                        <span className="font-mono text-xs font-medium text-slate-500">
                                            ({puestoValidado.codigo})
                                        </span>
                                    </h2>
                                    <p className="mt-0.5 text-xs text-slate-600">
                                        Empresa: <strong>{puestoValidado.empresa}</strong>
                                        {puestoValidado.descripcion
                                            ? ` · ${puestoValidado.descripcion}`
                                            : ""}
                                    </p>
                                </div>
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white">
                                    <Check className="h-3.5 w-3.5" />
                                    Puesto evaluable
                                </span>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                        <tr>
                                            <th className="px-5 py-3">Código</th>
                                            <th className="px-5 py-3">Competencia</th>
                                            <th className="px-5 py-3">Tipo</th>
                                            <th className="px-5 py-3 text-center">
                                                Ponderación Mínima
                                            </th>
                                            <th className="px-5 py-3 text-center">
                                                Factores Evaluables
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {puestoValidado.competencias.map((comp) => (
                                            <tr
                                                key={comp.codigo}
                                                className="hover:bg-slate-50/60"
                                            >
                                                <td className="px-5 py-3 font-mono text-xs text-slate-600">
                                                    {comp.codigo}
                                                </td>
                                                <td className="px-5 py-3 font-medium text-slate-900">
                                                    {comp.nombre}
                                                </td>
                                                <td className="px-5 py-3 text-xs text-slate-600">
                                                    {comp.tipoCompetencia}
                                                </td>
                                                <td className="px-5 py-3 text-center font-mono text-sm font-semibold text-slate-900">
                                                    {comp.ponderacionMinima.toFixed(2)}
                                                </td>
                                                <td className="px-5 py-3 text-center">
                                                    <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200/70">
                                                        {comp.cantidadFactoresEvaluables}{" "}
                                                        factor(es)
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    )}

                    {/* Barra inferior */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-5">
                        <button
                            type="button"
                            onClick={() => {
                                setError(null);
                                setPaso(1);
                            }}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50"
                        >
                            <ArrowLeft className="h-4 w-4" />
                            Volver
                        </button>

                        <button
                            type="button"
                            disabled={!puestoValidado || generando}
                            onClick={() => void handleGenerarEvaluacion()}
                            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <span>
                                {generando
                                    ? "Generando cuestionarios..."
                                    : "Finalizar y Generar Evaluación"}
                            </span>
                            <ArrowRight className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            )}

            {/* ==================== PASO 3: CLAVES GENERADAS ==================== */}
            {paso === 3 && evaluacionCreada && (
                <div className="flex flex-col gap-6">
                    <section className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-2xs flex flex-wrap items-start justify-between gap-4">
                        <div className="flex items-start gap-3">
                            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                                <CheckCircle2 className="h-5 w-5" />
                            </span>
                            <div>
                                <h2 className="text-base font-semibold text-emerald-950">
                                    Evaluación generada y guardada exitosamente
                                </h2>
                                <p className="mt-1 text-sm text-emerald-900">
                                    Puesto:{" "}
                                    <strong>
                                        {evaluacionCreada.nombrePuesto} (
                                        {evaluacionCreada.codigoPuesto})
                                    </strong>{" "}
                                    — {evaluacionCreada.empresa} · Fecha:{" "}
                                    <strong>{evaluacionCreada.fechaCreacion}</strong> ·
                                    Cuestionarios creados:{" "}
                                    <strong>
                                        {evaluacionCreada.cantidadCuestionarios}
                                    </strong>
                                </p>
                                <p className="mt-1 font-mono text-xs text-emerald-700">
                                    ID Evaluación: {evaluacionCreada.evaluacionId}
                                </p>
                            </div>
                        </div>
                    </section>

                    <section className="rounded-xl border border-slate-200/90 bg-white shadow-2xs overflow-hidden">
                        <div className="border-b border-slate-100 px-5 py-4 flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-[15px] font-semibold text-slate-900">
                                Claves de acceso generadas para candidatos
                            </h3>
                            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200/70">
                                Estado inicial: ACTIVO
                            </span>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                    <tr>
                                        <th className="px-5 py-3">N°</th>
                                        <th className="px-5 py-3">Apellido y Nombre</th>
                                        <th className="px-5 py-3">Documento</th>
                                        <th className="px-5 py-3 text-center">Bloques</th>
                                        <th className="px-5 py-3 text-center">Estado</th>
                                        <th className="px-5 py-3 text-center">Clave</th>
                                        <th className="px-5 py-3 text-right">Acción</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {evaluacionCreada.cuestionarios.map((item) => (
                                        <tr
                                            key={item.cuestionarioId}
                                            className="hover:bg-slate-50/60"
                                        >
                                            <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                                                {item.nroCandidato}
                                            </td>
                                            <td className="px-5 py-3.5 font-semibold text-slate-900">
                                                {item.apellido}, {item.nombre}
                                            </td>
                                            <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                                                {item.tipoDocumento} {item.nroDocumento}
                                            </td>
                                            <td className="px-5 py-3.5 text-center text-xs text-slate-700">
                                                {item.cantidadBloques}
                                            </td>
                                            <td className="px-5 py-3.5 text-center">
                                                <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200/70">
                                                    {item.estado}
                                                </span>
                                            </td>
                                            <td className="px-5 py-3.5 text-center">
                                                <span className="inline-block rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-1 font-mono text-sm font-bold tracking-widest text-indigo-700">
                                                    {item.clave}
                                                </span>
                                            </td>
                                            <td className="px-5 py-3.5 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        void handleCopiarClave(
                                                            item.clave
                                                        )
                                                    }
                                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50"
                                                >
                                                    {claveCopiada === item.clave ? (
                                                        <>
                                                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                                                            Copiada
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Copy className="h-3.5 w-3.5 text-slate-500" />
                                                            Copiar
                                                        </>
                                                    )}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    {mensajeExitoExcel && (
                        <div
                            role="status"
                            className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 shadow-2xs"
                        >
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                            <span>{mensajeExitoExcel}</span>
                        </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-5">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <button
                                type="button"
                                onClick={handleReiniciarFlujo}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50"
                            >
                                <RotateCcw className="h-4 w-4 text-slate-500" />
                                Nueva evaluación
                            </button>
                            <Link
                                href="/orden-merito"
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50"
                            >
                                <BarChart3 className="h-4 w-4 text-slate-500" />
                                Ir a Orden de Mérito
                            </Link>
                        </div>

                        <button
                            type="button"
                            disabled={exportandoExcel}
                            onClick={() => void handleExportarExcel()}
                            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-emerald-700 disabled:opacity-60"
                        >
                            <FileSpreadsheet className="h-4 w-4" />
                            {exportandoExcel
                                ? "Generando archivo Excel..."
                                : "Exportar claves a Excel (.xls)"}
                        </button>
                    </div>
                </div>
            )}
        </main>
    );
}
