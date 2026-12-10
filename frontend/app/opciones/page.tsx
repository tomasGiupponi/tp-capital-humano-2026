"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { OpcionesHeader } from "@/features/opciones/components/OpcionesHeader";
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

    const totalPaginas = Math.max(1, Math.ceil(opciones.length / ITEMS_POR_PAGINA));
    const indiceInicio = (paginaActual - 1) * ITEMS_POR_PAGINA;
    const opcionesPaginadas = opciones.slice(
        indiceInicio,
        indiceInicio + ITEMS_POR_PAGINA
    );

    return (
        <div className="min-h-screen bg-[#FFFFFF] text-[#020202] flex flex-col">
            <OpcionesHeader
                titulo="Gestión de opciones de respuesta"
                mostrarUsuario
            />

            <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8 flex flex-col gap-8">
                {/* Tarjeta de filtros (patrón CU020 / CU008) */}
                <section
                    aria-label="Filtros de búsqueda"
                    className="rounded-md border-l-4 border-[#1A365D] bg-[#D9D9D9] p-6 shadow-sm"
                >
                    <form onSubmit={handleBuscar} className="flex flex-col gap-5">
                        <div className="max-w-md">
                            <label
                                htmlFor="nombre-opcion"
                                className="mb-1.5 block text-xs font-medium text-[#020202] sm:text-sm"
                            >
                                Nombre de la opción de respuesta
                            </label>
                            <input
                                id="nombre-opcion"
                                type="text"
                                value={nombreFiltro}
                                onChange={(e) => setNombreFiltro(e.target.value)}
                                placeholder="Ingrese el nombre de la opción de respuesta"
                                className="w-full rounded-md bg-[#FFFFFF] px-3 py-2 text-sm text-[#020202] placeholder:text-neutral-400 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#1A365D]"
                            />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="flex flex-wrap items-center gap-3">
                                <Link
                                    href="/opciones/nueva"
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

                            <div className="text-xs text-neutral-600 max-w-xs">
                                <p className="font-medium text-neutral-700">
                                    * Sugerencia de uso
                                </p>
                                <p>
                                    Dejá el campo vacío y presioná Buscar para ver todas las
                                    opciones, o presioná &apos;Nuevo&apos; para cargar una escala.
                                </p>
                            </div>
                        </div>
                    </form>
                </section>

                {/* Tarjeta de resultados (patrón CU020 / CU008) */}
                <section
                    aria-label="Resultados de la búsqueda"
                    className="mx-auto w-full max-w-4xl rounded-md border-l-4 border-[#1A365D] bg-[#DFDFDF] p-6 shadow-sm"
                >
                    <div className="border-b border-black/10 pb-3 flex items-end justify-between gap-4">
                        <div>
                            <p className="text-xs text-neutral-600">
                                Resultados de la búsqueda
                            </p>
                            <h2 className="text-sm font-semibold text-[#020202]">
                                Opciones de respuesta
                            </h2>
                        </div>

                        {!cargando && !error && (
                            <span className="text-xs text-neutral-700">
                                {opciones.length}{" "}
                                {opciones.length === 1 ? "resultado" : "resultados"}
                            </span>
                        )}
                    </div>

                    {cargando && (
                        <div className="py-10 text-center text-sm text-neutral-700">
                            Cargando opciones de respuesta...
                        </div>
                    )}

                    {!cargando && error && (
                        <div
                            role="alert"
                            className="mt-4 rounded border-l-4 border-red-600 bg-red-50 p-4 text-sm text-red-800 flex flex-wrap items-center justify-between gap-3"
                        >
                            <span>{error}</span>
                            <button
                                type="button"
                                onClick={() => void ejecutarBusqueda(nombreFiltro)}
                                className="cursor-pointer rounded bg-[#1A365D] px-4 py-1.5 text-xs font-medium text-[#FFFFFF] hover:bg-[#132948]"
                            >
                                Reintentar
                            </button>
                        </div>
                    )}

                    {!cargando && !error && opciones.length === 0 && (
                        <div className="py-10 text-center text-sm text-neutral-700">
                            No se encontraron opciones de respuesta que coincidan con la
                            búsqueda.
                        </div>
                    )}

                    {!cargando && !error && opcionesPaginadas.length > 0 && (
                        <>
                            <ul className="divide-y divide-black/10">
                                {opcionesPaginadas.map((opcion) => (
                                    <li key={opcion.codigo} className="py-4">
                                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                                            <div className="flex flex-wrap items-center gap-2.5">
                                                <span className="text-sm font-semibold text-[#020202]">
                                                    {opcion.nombre}
                                                </span>
                                                <span className="rounded border border-black/10 bg-[#FFFFFF] px-2 py-0.5 font-mono text-xs text-[#1A365D]">
                                                    {opcion.codigo}
                                                </span>
                                            </div>
                                        </div>

                                        <p className="mt-1 text-xs text-neutral-700 sm:text-sm">
                                            {opcion.descripcion?.trim()
                                                ? opcion.descripcion
                                                : "Sin descripción."}
                                        </p>

                                        {opcion.valores.length > 0 && (
                                            <div className="mt-2.5 flex flex-wrap gap-2">
                                                {[...opcion.valores]
                                                    .sort((a, b) => a.orden - b.orden)
                                                    .map((valor) => (
                                                        <span
                                                            key={
                                                                valor.id ??
                                                                `${opcion.codigo}-${valor.orden}`
                                                            }
                                                            className="inline-flex items-center gap-1 rounded border border-black/10 bg-[#FFFFFF] px-2.5 py-1 text-xs text-[#020202]"
                                                        >
                                                            <strong className="text-[#1A365D]">
                                                                {valor.orden}.
                                                            </strong>
                                                            <span>{valor.descripcion}</span>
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
                                    className="mt-5 flex items-center justify-center gap-2 pt-3 border-t border-black/10"
                                >
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setPaginaActual((prev) => Math.max(1, prev - 1))
                                        }
                                        disabled={paginaActual === 1}
                                        className="cursor-pointer rounded px-2 py-1 text-xs text-[#020202] hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        ←
                                    </button>

                                    {Array.from({ length: totalPaginas }, (_, idx) => idx + 1).map(
                                        (pagina) => (
                                            <button
                                                key={pagina}
                                                type="button"
                                                onClick={() => setPaginaActual(pagina)}
                                                className={`cursor-pointer h-7 w-7 rounded text-xs font-medium transition-colors ${
                                                    pagina === paginaActual
                                                        ? "bg-[#020202] text-[#FFFFFF]"
                                                        : "text-[#020202] hover:bg-black/10"
                                                }`}
                                            >
                                                {pagina}
                                            </button>
                                        )
                                    )}

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setPaginaActual((prev) =>
                                                Math.min(totalPaginas, prev + 1)
                                            )
                                        }
                                        disabled={paginaActual === totalPaginas}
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
        </div>
    );
}
