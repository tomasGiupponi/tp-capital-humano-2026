"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
    AlertCircle,
    ChevronLeft,
    ChevronRight,
    Plus,
    Search,
    SlidersHorizontal,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { buscarOpciones } from "@/features/opciones/services/opcionService";
import type { OpcionRespuesta } from "@/features/opciones/types/opcion";

const ITEMS_POR_PAGINA = 5;

export default function OpcionesPage() {
    const [nombreFiltro, setNombreFiltro] = useState("");
    const [opciones, setOpciones] = useState<OpcionRespuesta[]>([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [paginaActual, setPaginaActual] = useState(1);

    const ejecutarBusqueda = useCallback(async (criterio?: string) => {
        setCargando(true);
        setError(null);

        try {
            const resultado = await buscarOpciones(criterio);
            setOpciones(resultado);
            setPaginaActual(1);
        } catch (err) {
            const mensaje =
                err instanceof Error
                    ? err.message
                    : "Ocurrió un error al consultar las opciones de respuesta.";
            setError(mensaje);
            setOpciones([]);
        } finally {
            setCargando(false);
        }
    }, []);

    useEffect(() => {
        let cancelado = false;

        buscarOpciones()
            .then((resultado) => {
                if (!cancelado) {
                    setOpciones(resultado);
                    setPaginaActual(1);
                }
            })
            .catch((err) => {
                if (!cancelado) {
                    const mensaje =
                        err instanceof Error
                            ? err.message
                            : "Ocurrió un error al consultar las opciones de respuesta.";
                    setError(mensaje);
                    setOpciones([]);
                }
            })
            .finally(() => {
                if (!cancelado) {
                    setCargando(false);
                }
            });

        return () => {
            cancelado = true;
        };
    }, []);

    const handleBuscar = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        void ejecutarBusqueda(nombreFiltro);
    };

    const handleLimpiar = () => {
        setNombreFiltro("");
        void ejecutarBusqueda("");
    };

    const totalPaginas = Math.max(
        1,
        Math.ceil(opciones.length / ITEMS_POR_PAGINA)
    );
    const indiceInicio = (paginaActual - 1) * ITEMS_POR_PAGINA;
    const opcionesPaginadas = opciones.slice(
        indiceInicio,
        indiceInicio + ITEMS_POR_PAGINA
    );

    return (
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 flex flex-col gap-6">
            <PageHeader
                titulo="Opciones de Respuesta"
                subtitulo="Escalas ordenadas reutilizables para calificar las preguntas del banco de evaluación"
                acciones={
                    <Link
                        href="/opciones/nueva"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
                    >
                        <Plus className="h-4 w-4" />
                        Nueva Opción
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
                    className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_auto] sm:items-end"
                >
                    <div className="max-w-lg">
                        <label
                            htmlFor="nombre-opcion"
                            className="mb-1.5 block text-xs font-medium text-slate-700"
                        >
                            Nombre de la opción de respuesta
                        </label>
                        <input
                            id="nombre-opcion"
                            type="text"
                            value={nombreFiltro}
                            onChange={(e) => setNombreFiltro(e.target.value)}
                            placeholder="Buscar escala por nombre..."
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
            </section>

            {/* Tarjeta de resultados */}
            <section
                aria-label="Resultados de la búsqueda"
                className="rounded-xl border border-slate-200/90 bg-white shadow-2xs overflow-hidden"
            >
                <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4">
                    <h2 className="text-[15px] font-semibold text-slate-900">
                        Escalas Registradas
                        {!cargando && !error && (
                            <span className="ml-1.5 font-normal text-slate-500">
                                ({opciones.length}{" "}
                                {opciones.length === 1
                                    ? "resultado"
                                    : "resultados"}
                                )
                            </span>
                        )}
                    </h2>
                </div>

                {cargando && (
                    <div className="py-12 text-center text-sm text-slate-500">
                        Cargando opciones de respuesta...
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
                            onClick={() => void ejecutarBusqueda(nombreFiltro)}
                            className="cursor-pointer rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                        >
                            Reintentar
                        </button>
                    </div>
                )}

                {!cargando && !error && opciones.length === 0 && (
                    <div className="py-12 text-center text-sm text-slate-500">
                        No se encontraron opciones de respuesta que coincidan con la
                        búsqueda.
                    </div>
                )}

                {!cargando && !error && opcionesPaginadas.length > 0 && (
                    <>
                        <ul className="divide-y divide-slate-100">
                            {opcionesPaginadas.map((opcion) => (
                                <li
                                    key={opcion.codigo}
                                    className="px-5 py-4 transition-colors hover:bg-slate-50/60"
                                >
                                    <div className="flex flex-wrap items-center gap-2.5">
                                        <span className="text-sm font-semibold text-slate-900">
                                            {opcion.nombre}
                                        </span>
                                        <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200/70">
                                            {opcion.codigo}
                                        </span>
                                    </div>

                                    <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                                        {opcion.descripcion?.trim()
                                            ? opcion.descripcion
                                            : "Sin descripción."}
                                    </p>

                                    {opcion.valores.length > 0 && (
                                        <div className="mt-3 flex flex-wrap gap-2">
                                            {[...opcion.valores]
                                                .sort((a, b) => a.orden - b.orden)
                                                .map((valor) => (
                                                    <span
                                                        key={
                                                            valor.id ??
                                                            `${opcion.codigo}-${valor.orden}`
                                                        }
                                                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50/80 px-2.5 py-1 text-xs text-slate-700"
                                                    >
                                                        <strong className="font-mono text-indigo-600">
                                                            {valor.orden}.
                                                        </strong>
                                                        <span>
                                                            {valor.descripcion}
                                                        </span>
                                                    </span>
                                                ))}
                                        </div>
                                    )}
                                </li>
                            ))}
                        </ul>

                        {totalPaginas > 1 && (
                            <nav
                                aria-label="Paginación de opciones"
                                className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-xs text-slate-500"
                            >
                                <span>
                                    Página {paginaActual} de {totalPaginas}
                                </span>
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setPaginaActual((prev) =>
                                                Math.max(1, prev - 1)
                                            )
                                        }
                                        disabled={paginaActual === 1}
                                        aria-label="Página anterior"
                                        className="cursor-pointer rounded-md p-1 text-slate-500 hover:bg-slate-200/60 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </button>

                                    {Array.from(
                                        { length: totalPaginas },
                                        (_, idx) => idx + 1
                                    ).map((pagina) => (
                                        <button
                                            key={pagina}
                                            type="button"
                                            onClick={() => setPaginaActual(pagina)}
                                            className={`h-7 min-w-7 cursor-pointer rounded-md px-2 text-xs font-medium transition ${
                                                pagina === paginaActual
                                                    ? "bg-indigo-600 text-white shadow-2xs"
                                                    : "text-slate-600 hover:bg-slate-200/60"
                                            }`}
                                        >
                                            {pagina}
                                        </button>
                                    ))}

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setPaginaActual((prev) =>
                                                Math.min(totalPaginas, prev + 1)
                                            )
                                        }
                                        disabled={paginaActual === totalPaginas}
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
        </main>
    );
}
