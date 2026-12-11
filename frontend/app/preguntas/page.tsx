"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ModalBajaPregunta } from "@/features/preguntas/components/ModalBajaPregunta";
import { PreguntasHeader } from "@/features/preguntas/components/PreguntasHeader";
import {
    buscarPreguntas,
    darDeBajaPregunta,
    listarCompetencias,
    listarFactoresPorCompetencia,
} from "@/features/preguntas/services/preguntaService";
import type {
    BajaPreguntaResponse,
    CompetenciaCombo,
    FactorCombo,
    FiltrosPreguntas,
    PaginaDTO,
    PreguntaResumen,
} from "@/features/preguntas/types/pregunta";

const TAMANIO_PAGINA = 5;

const PAGINA_VACIA: PaginaDTO<PreguntaResumen> = {
    contenido: [],
    pagina: 0,
    tamanio: TAMANIO_PAGINA,
    totalElementos: 0,
    totalPaginas: 0,
};

export default function PreguntasPage() {
    const [codigoCompetencia, setCodigoCompetencia] = useState("");
    const [codigoFactor, setCodigoFactor] = useState("");
    const [nombreFiltro, setNombreFiltro] = useState("");

    const [competencias, setCompetencias] = useState<CompetenciaCombo[]>([]);
    const [factores, setFactores] = useState<FactorCombo[]>([]);
    const [cargandoFactores, setCargandoFactores] = useState(false);
    const [avisoCombos, setAvisoCombos] = useState<string | null>(null);

    const [paginaData, setPaginaData] =
        useState<PaginaDTO<PreguntaResumen>>(PAGINA_VACIA);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [filtrosAplicados, setFiltrosAplicados] = useState<FiltrosPreguntas>({
        page: 0,
        size: TAMANIO_PAGINA,
    });

    const [preguntaAEliminar, setPreguntaAEliminar] =
        useState<PreguntaResumen | null>(null);
    const [bajaConfirmada, setBajaConfirmada] =
        useState<BajaPreguntaResponse | null>(null);
    const [eliminando, setEliminando] = useState(false);
    const [errorBaja, setErrorBaja] = useState<string | null>(null);

    const cargarPreguntas = useCallback(async (filtros: FiltrosPreguntas) => {
        setCargando(true);
        setError(null);

        try {
            const resultado = await buscarPreguntas(filtros);
            setPaginaData(resultado);
            setFiltrosAplicados(filtros);
        } catch (err) {
            const mensaje =
                err instanceof Error
                    ? err.message
                    : "Ocurrió un error al consultar las preguntas.";
            setError(mensaje);
            setPaginaData(PAGINA_VACIA);
        } finally {
            setCargando(false);
        }
    }, []);

    useEffect(() => {
        let cancelado = false;

        buscarPreguntas({ page: 0, size: TAMANIO_PAGINA })
            .then((resultado) => {
                if (!cancelado) {
                    setPaginaData(resultado);
                }
            })
            .catch((err) => {
                if (!cancelado) {
                    const mensaje =
                        err instanceof Error
                            ? err.message
                            : "Ocurrió un error al consultar las preguntas.";
                    setError(mensaje);
                    setPaginaData(PAGINA_VACIA);
                }
            })
            .finally(() => {
                if (!cancelado) {
                    setCargando(false);
                }
            });

        listarCompetencias()
            .then((lista) => {
                if (!cancelado) {
                    setCompetencias(lista);
                }
            })
            .catch(() => {
                if (!cancelado) {
                    setAvisoCombos(
                        "Los combos de Competencia y Factor estarán disponibles cuando los endpoints de estructura estén activos."
                    );
                }
            });

        return () => {
            cancelado = true;
        };
    }, []);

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
            const listaFactores = await listarFactoresPorCompetencia(nuevoCodigo);
            setFactores(listaFactores);
            setAvisoCombos(null);
        } catch {
            setFactores([]);
            setAvisoCombos(
                "No se pudieron cargar los factores de la competencia seleccionada."
            );
        } finally {
            setCargandoFactores(false);
        }
    };

    const handleBuscar = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        void cargarPreguntas({
            codigoCompetencia,
            codigoFactor,
            nombre: nombreFiltro,
            page: 0,
            size: TAMANIO_PAGINA,
        });
    };

    const handleLimpiar = () => {
        setCodigoCompetencia("");
        setCodigoFactor("");
        setFactores([]);
        setNombreFiltro("");
        void cargarPreguntas({
            page: 0,
            size: TAMANIO_PAGINA,
        });
    };

    const handleIrAPagina = (nuevaPagina: number) => {
        void cargarPreguntas({
            ...filtrosAplicados,
            page: nuevaPagina,
            size: TAMANIO_PAGINA,
        });
    };

    const handleAbrirModalBaja = (pregunta: PreguntaResumen) => {
        setErrorBaja(null);
        setBajaConfirmada(null);
        setPreguntaAEliminar(pregunta);
    };

    const handleCancelarBaja = () => {
        setPreguntaAEliminar(null);
        setErrorBaja(null);
    };

    const handleConfirmarBaja = async () => {
        if (!preguntaAEliminar) {
            return;
        }

        setEliminando(true);
        setErrorBaja(null);

        try {
            const respuesta = await darDeBajaPregunta(
                preguntaAEliminar.id,
                "CONSULTOR"
            );
            setPreguntaAEliminar(null);
            setBajaConfirmada(respuesta);
        } catch (err) {
            const mensaje =
                err instanceof Error
                    ? err.message
                    : "No se pudo dar de baja la pregunta.";
            setErrorBaja(mensaje);
        } finally {
            setEliminando(false);
        }
    };

    const handleCerrarExitoBaja = useCallback(() => {
        setBajaConfirmada(null);
        const eraUltimoElementoDePagina =
            paginaData.contenido.length === 1 && paginaData.pagina > 0;
        const paginaObjetivo = eraUltimoElementoDePagina
            ? paginaData.pagina - 1
            : paginaData.pagina;

        void cargarPreguntas({
            ...filtrosAplicados,
            page: paginaObjetivo,
            size: TAMANIO_PAGINA,
        });
    }, [cargarPreguntas, filtrosAplicados, paginaData.contenido.length, paginaData.pagina]);

    return (
        <div className="min-h-screen bg-[#FFFFFF] text-[#020202] flex flex-col">
            <PreguntasHeader titulo="Gestión de preguntas" />

            <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8 flex flex-col gap-8">
                {/* Tarjeta de filtros (diseño exacto CU020) */}
                <section
                    aria-label="Filtros de búsqueda"
                    className="rounded-md border-l-4 border-[#1A365D] bg-[#D9D9D9] p-6 shadow-sm"
                >
                    <form onSubmit={handleBuscar} className="flex flex-col gap-5">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                            <div>
                                <label
                                    htmlFor="filtro-competencia"
                                    className="mb-1.5 block text-xs font-medium text-[#020202]"
                                >
                                    Competencia
                                </label>
                                <select
                                    id="filtro-competencia"
                                    value={codigoCompetencia}
                                    onChange={handleCambioCompetencia}
                                    className="w-full rounded-md bg-[#FFFFFF] px-3 py-2 text-sm text-[#020202] shadow-xs focus:outline-none focus:ring-2 focus:ring-[#1A365D]"
                                >
                                    <option value="">Seleccionar Competencia</option>
                                    {competencias.map((comp) => (
                                        <option key={comp.codigo} value={comp.codigo}>
                                            {comp.nombre}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="filtro-factor"
                                    className="mb-1.5 block text-xs font-medium text-[#020202]"
                                >
                                    Factor
                                </label>
                                <select
                                    id="filtro-factor"
                                    value={codigoFactor}
                                    disabled={!codigoCompetencia || cargandoFactores}
                                    onChange={(e) => setCodigoFactor(e.target.value)}
                                    className="w-full rounded-md bg-[#FFFFFF] px-3 py-2 text-sm text-[#020202] shadow-xs focus:outline-none focus:ring-2 focus:ring-[#1A365D] disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-500"
                                >
                                    <option value="">
                                        {cargandoFactores
                                            ? "Cargando factores..."
                                            : "Seleccionar Factor"}
                                    </option>
                                    {factores.map((factor) => (
                                        <option key={factor.codigo} value={factor.codigo}>
                                            {factor.nombre}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="filtro-nombre-pregunta"
                                    className="mb-1.5 block text-xs font-medium text-[#020202]"
                                >
                                    Nombre de pregunta
                                </label>
                                <input
                                    id="filtro-nombre-pregunta"
                                    type="text"
                                    value={nombreFiltro}
                                    onChange={(e) => setNombreFiltro(e.target.value)}
                                    placeholder="Ingrese el nombre de la Pregunta"
                                    className="w-full rounded-md bg-[#FFFFFF] px-3 py-2 text-sm text-[#020202] placeholder:text-neutral-400 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#1A365D]"
                                />
                            </div>
                        </div>

                        {avisoCombos && (
                            <p className="text-xs text-neutral-700">{avisoCombos}</p>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="flex flex-wrap items-center gap-3">
                                <Link
                                    href="/preguntas/nueva"
                                    className="rounded-md bg-[#1A365D] px-6 py-2 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#132948]"
                                >
                                    Nuevo
                                </Link>

                                <button
                                    type="submit"
                                    disabled={cargando}
                                    className="cursor-pointer rounded-md bg-[#1A365D] px-6 py-2 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#132948] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {cargando ? "Buscando..." : "Buscar"}
                                </button>

                                <button
                                    type="button"
                                    onClick={handleLimpiar}
                                    disabled={cargando}
                                    className="cursor-pointer rounded-md bg-[#020202] px-5 py-2 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    Limpiar
                                </button>
                            </div>

                            <div className="max-w-xs text-[11px] text-neutral-600">
                                <p className="font-medium text-neutral-700">
                                    * Sugerencia de uso
                                </p>
                                <p>
                                    Utilice los filtros de Competencia y Factor para acotar la
                                    búsqueda. Presioná el botón &apos;Nuevo&apos; para agregar
                                    una pregunta.
                                </p>
                            </div>
                        </div>
                    </form>
                </section>

                {/* Tarjeta de resultados (diseño exacto CU020) */}
                <section
                    aria-label="Resultados de la búsqueda"
                    className="mx-auto w-full max-w-3xl rounded-md border-l-4 border-[#1A365D] bg-[#DFDFDF] p-6 shadow-sm"
                >
                    <div className="flex items-end justify-between gap-4 border-b border-black/10 pb-3">
                        <div>
                            <p className="text-xs text-neutral-600">
                                Resultados de la búsqueda
                            </p>
                            <h2 className="text-sm font-semibold text-[#020202]">
                                Preguntas
                            </h2>
                        </div>

                        {!cargando && !error && (
                            <span className="text-xs text-neutral-700">
                                {paginaData.totalElementos}{" "}
                                {paginaData.totalElementos === 1
                                    ? "resultado"
                                    : "resultados"}
                            </span>
                        )}
                    </div>

                    {cargando && (
                        <div className="py-10 text-center text-sm text-neutral-700">
                            Cargando preguntas...
                        </div>
                    )}

                    {!cargando && error && (
                        <div
                            role="alert"
                            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded border-l-4 border-red-600 bg-red-50 p-4 text-sm text-red-800"
                        >
                            <span>{error}</span>
                            <button
                                type="button"
                                onClick={() => void cargarPreguntas(filtrosAplicados)}
                                className="cursor-pointer rounded bg-[#1A365D] px-4 py-1.5 text-xs font-medium text-[#FFFFFF] hover:bg-[#132948]"
                            >
                                Reintentar
                            </button>
                        </div>
                    )}

                    {!cargando && !error && paginaData.contenido.length === 0 && (
                        <div className="py-10 text-center text-sm text-neutral-700">
                            No se encontraron preguntas activas que coincidan con los
                            filtros ingresados.
                        </div>
                    )}

                    {!cargando && !error && paginaData.contenido.length > 0 && (
                        <>
                            <ul className="divide-y divide-black/10">
                                {paginaData.contenido.map((pregunta) => (
                                    <li
                                        key={pregunta.id}
                                        className="flex items-center justify-between gap-4 py-4"
                                    >
                                        <div className="min-w-0 flex-1 text-xs text-[#020202] sm:text-sm">
                                            <p>
                                                <span className="font-medium">
                                                    Competencia:
                                                </span>{" "}
                                                {pregunta.nombreCompetencia}
                                            </p>
                                            <p>
                                                <span className="font-medium">Factor:</span>{" "}
                                                {pregunta.nombreFactor}
                                            </p>
                                            <p>
                                                <span className="font-medium">
                                                    Pregunta:
                                                </span>{" "}
                                                <span className="font-semibold">
                                                    {pregunta.nombre}
                                                </span>
                                            </p>
                                            <p className="mt-0.5 truncate text-xs text-neutral-600">
                                                {pregunta.enunciado}
                                            </p>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-4">
                                            <Link
                                                href={`/preguntas/${pregunta.id}/editar`}
                                                aria-label={`Modificar pregunta ${pregunta.nombre}`}
                                                title="Modificar pregunta"
                                                className="rounded p-1.5 text-[#020202] transition-colors hover:bg-black/10"
                                            >
                                                <svg
                                                    aria-hidden="true"
                                                    viewBox="0 0 24 24"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    strokeWidth={1.8}
                                                    className="h-5 w-5"
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10"
                                                    />
                                                </svg>
                                            </Link>

                                            <button
                                                type="button"
                                                onClick={() => handleAbrirModalBaja(pregunta)}
                                                aria-label={`Eliminar pregunta ${pregunta.nombre}`}
                                                title="Eliminar pregunta"
                                                className="cursor-pointer rounded p-1.5 text-red-600 transition-colors hover:bg-red-100 hover:text-red-700"
                                            >
                                                <svg
                                                    aria-hidden="true"
                                                    viewBox="0 0 24 24"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    strokeWidth={1.8}
                                                    className="h-5 w-5"
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                                                    />
                                                </svg>
                                            </button>
                                        </div>
                                    </li>
                                ))}
                            </ul>

                            {paginaData.totalPaginas > 1 && (
                                <nav
                                    aria-label="Paginación de preguntas"
                                    className="mt-5 flex items-center justify-center gap-2 border-t border-black/10 pt-3"
                                >
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleIrAPagina(
                                                Math.max(0, paginaData.pagina - 1)
                                            )
                                        }
                                        disabled={paginaData.pagina === 0}
                                        className="cursor-pointer rounded px-2 py-1 text-xs text-[#020202] hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        ←
                                    </button>

                                    {Array.from(
                                        { length: paginaData.totalPaginas },
                                        (_, idx) => idx
                                    ).map((nroPagina) => (
                                        <button
                                            key={nroPagina}
                                            type="button"
                                            onClick={() => handleIrAPagina(nroPagina)}
                                            className={`cursor-pointer h-7 w-7 rounded text-xs font-medium transition-colors ${
                                                nroPagina === paginaData.pagina
                                                    ? "bg-[#020202] text-[#FFFFFF]"
                                                    : "text-[#020202] hover:bg-black/10"
                                            }`}
                                        >
                                            {nroPagina + 1}
                                        </button>
                                    ))}

                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleIrAPagina(
                                                Math.min(
                                                    paginaData.totalPaginas - 1,
                                                    paginaData.pagina + 1
                                                )
                                            )
                                        }
                                        disabled={
                                            paginaData.pagina >=
                                            paginaData.totalPaginas - 1
                                        }
                                        className="cursor-pointer rounded px-2 py-1 text-xs text-[#020202] hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        →
                                    </button>
                                </nav>
                            )}
                        </>
                    )}
                </section>

                <div className="mt-auto flex justify-end pt-2">
                    <Link
                        href="/"
                        className="rounded-md bg-[#1A365D] px-7 py-2 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#132948]"
                    >
                        Salir
                    </Link>
                </div>
            </main>

            <ModalBajaPregunta
                preguntaPendiente={preguntaAEliminar}
                bajaConfirmada={bajaConfirmada}
                eliminando={eliminando}
                errorBaja={errorBaja}
                onCancelar={handleCancelarBaja}
                onConfirmar={handleConfirmarBaja}
                onCerrarExito={handleCerrarExitoBaja}
            />
        </div>
    );
}
