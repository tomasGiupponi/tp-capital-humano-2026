"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
    AlertCircle,
    ChevronLeft,
    ChevronRight,
    Pencil,
    Plus,
    Search,
    SlidersHorizontal,
    Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { ModalBajaPregunta } from "@/features/preguntas/components/ModalBajaPregunta";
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
import { useSesion } from "@/lib/sesion";

const TAMANIO_PAGINA = 5;

const PAGINA_VACIA: PaginaDTO<PreguntaResumen> = {
    contenido: [],
    pagina: 0,
    tamanio: TAMANIO_PAGINA,
    totalElementos: 0,
    totalPaginas: 0,
};

export default function PreguntasPage() {
    const sesion = useSesion();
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
            const usuarioAuditoria = sesion?.nombreUsuario?.trim() || "CONSULTOR";
            const respuesta = await darDeBajaPregunta(
                preguntaAEliminar.id,
                usuarioAuditoria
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
    }, [
        cargarPreguntas,
        filtrosAplicados,
        paginaData.contenido.length,
        paginaData.pagina,
    ]);

    return (
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 flex flex-col gap-6">
            <PageHeader
                titulo="Gestión de Preguntas"
                subtitulo="Consultá, filtrá, creá, modificá o dá de baja lógica las preguntas del banco de evaluación"
                acciones={
                    <Link
                        href="/preguntas/nueva"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
                    >
                        <Plus className="h-4 w-4" />
                        Nueva Pregunta
                    </Link>
                }
            />

            {/* Tarjeta de filtros */}
            <section
                aria-label="Filtros de búsqueda"
                className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs"
            >
                <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <SlidersHorizontal className="h-4 w-4 text-slate-500" />
                    <span>Filtros de Búsqueda</span>
                </div>

                <form
                    onSubmit={handleBuscar}
                    className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end"
                >
                    <div>
                        <label
                            htmlFor="filtro-competencia"
                            className="mb-1.5 block text-xs font-medium text-slate-700"
                        >
                            Competencia
                        </label>
                        <select
                            id="filtro-competencia"
                            value={codigoCompetencia}
                            onChange={handleCambioCompetencia}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-2xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        >
                            <option value="">Todas las competencias</option>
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
                            className="mb-1.5 block text-xs font-medium text-slate-700"
                        >
                            Factor
                        </label>
                        <select
                            id="filtro-factor"
                            value={codigoFactor}
                            disabled={!codigoCompetencia || cargandoFactores}
                            onChange={(e) => setCodigoFactor(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-2xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
                        >
                            <option value="">
                                {cargandoFactores
                                    ? "Cargando factores..."
                                    : "Todos los factores"}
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
                            className="mb-1.5 block text-xs font-medium text-slate-700"
                        >
                            Nombre de pregunta
                        </label>
                        <input
                            id="filtro-nombre-pregunta"
                            type="text"
                            value={nombreFiltro}
                            onChange={(e) => setNombreFiltro(e.target.value)}
                            placeholder="Buscar por nombre..."
                            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        />
                    </div>

                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={handleLimpiar}
                            disabled={cargando}
                            className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 hover:border-slate-300 disabled:opacity-60"
                        >
                            Limpiar
                        </button>
                        <button
                            type="submit"
                            disabled={cargando}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-2xs transition hover:bg-indigo-700 disabled:opacity-60"
                        >
                            <Search className="h-4 w-4" />
                            {cargando ? "Buscando..." : "Buscar"}
                        </button>
                    </div>
                </form>

                {avisoCombos && (
                    <p className="mt-3 text-xs text-amber-700">{avisoCombos}</p>
                )}
            </section>

            {/* Tarjeta de resultados */}
            <section
                aria-label="Resultados de la búsqueda"
                className="rounded-xl border border-slate-200/90 bg-white shadow-2xs overflow-hidden"
            >
                <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4">
                    <h2 className="text-[15px] font-semibold text-slate-900">
                        Preguntas Activas
                        {!cargando && !error && (
                            <span className="ml-1.5 font-normal text-slate-500">
                                ({paginaData.totalElementos}{" "}
                                {paginaData.totalElementos === 1
                                    ? "resultado"
                                    : "resultados"}
                                )
                            </span>
                        )}
                    </h2>
                </div>

                {cargando && (
                    <div className="py-12 text-center text-sm text-slate-500">
                        Cargando preguntas...
                    </div>
                )}

                {!cargando && error && (
                    <div
                        role="alert"
                        className="m-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-800"
                    >
                        <div className="flex items-center gap-2">
                            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                            <span>{error}</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => void cargarPreguntas(filtrosAplicados)}
                            className="cursor-pointer rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                        >
                            Reintentar
                        </button>
                    </div>
                )}

                {!cargando && !error && paginaData.contenido.length === 0 && (
                    <div className="py-12 text-center text-sm text-slate-500">
                        No se encontraron preguntas activas que coincidan con los
                        filtros ingresados.
                    </div>
                )}

                {!cargando && !error && paginaData.contenido.length > 0 && (
                    <>
                        <ul className="divide-y divide-slate-100">
                            {paginaData.contenido.map((pregunta) => (
                                <li
                                    key={pregunta.id}
                                    className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-200/70">
                                                {pregunta.nombreCompetencia}
                                            </span>
                                            <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                                                {pregunta.nombreFactor}
                                            </span>
                                        </div>
                                        <p className="mt-2 text-sm font-semibold text-slate-900">
                                            {pregunta.nombre}
                                        </p>
                                        <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                                            {pregunta.enunciado}
                                        </p>
                                    </div>

                                    <div className="flex shrink-0 items-center gap-2">
                                        <Link
                                            href={`/preguntas/${pregunta.id}/editar`}
                                            aria-label={`Modificar pregunta ${pregunta.nombre}`}
                                            title="Modificar pregunta"
                                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700"
                                        >
                                            <Pencil className="h-3.5 w-3.5" />
                                            Editar
                                        </Link>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleAbrirModalBaja(pregunta)
                                            }
                                            aria-label={`Eliminar pregunta ${pregunta.nombre}`}
                                            title="Eliminar pregunta"
                                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 shadow-2xs transition hover:border-rose-300 hover:bg-rose-50"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                            Eliminar
                                        </button>
                                    </div>
                                </li>
                            ))}
                        </ul>

                        {paginaData.totalPaginas > 1 && (
                            <nav
                                aria-label="Paginación de preguntas"
                                className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-xs text-slate-500"
                            >
                                <span>
                                    Página {paginaData.pagina + 1} de{" "}
                                    {paginaData.totalPaginas}
                                </span>
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleIrAPagina(
                                                Math.max(0, paginaData.pagina - 1)
                                            )
                                        }
                                        disabled={paginaData.pagina === 0}
                                        aria-label="Página anterior"
                                        className="cursor-pointer rounded-md p-1 text-slate-500 hover:bg-slate-200/60 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </button>

                                    {Array.from(
                                        { length: paginaData.totalPaginas },
                                        (_, idx) => idx
                                    ).map((nroPagina) => (
                                        <button
                                            key={nroPagina}
                                            type="button"
                                            onClick={() =>
                                                handleIrAPagina(nroPagina)
                                            }
                                            className={`h-7 min-w-7 cursor-pointer rounded-md px-2 text-xs font-medium transition ${
                                                nroPagina === paginaData.pagina
                                                    ? "bg-indigo-600 text-white shadow-2xs"
                                                    : "text-slate-600 hover:bg-slate-200/60"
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
                                        aria-label="Página siguiente"
                                        className="cursor-pointer rounded-md p-1 text-slate-500 hover:bg-slate-200/60 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </button>
                                </div>
                            </nav>
                        )}
                    </>
                )}
            </section>

            <ModalBajaPregunta
                preguntaPendiente={preguntaAEliminar}
                bajaConfirmada={bajaConfirmada}
                eliminando={eliminando}
                errorBaja={errorBaja}
                onCancelar={handleCancelarBaja}
                onConfirmar={handleConfirmarBaja}
                onCerrarExito={handleCerrarExitoBaja}
            />
        </main>
    );
}
