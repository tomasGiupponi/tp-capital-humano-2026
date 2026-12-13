"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
    AlertCircle,
    ArrowLeft,
    Award,
    CheckCircle2,
    Clock,
    FileCheck2,
    Printer,
    Search,
    SlidersHorizontal,
    Users,
    X,
    XCircle,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import {
    buscarPuestosOrdenMerito,
    emitirOrdenMerito,
    obtenerEvaluacionesDePuesto,
} from "@/features/orden-merito/services/ordenMeritoService";
import type {
    EvaluacionResumen,
    NombreEstadoCuestionario,
    OrdenMeritoReporte,
    PuestoResumenOrden,
} from "@/features/orden-merito/types/ordenMerito";

function formatearFechaHora(iso: string | null): string {
    if (!iso) {
        return "-";
    }
    const fecha = new Date(iso);
    if (Number.isNaN(fecha.getTime())) {
        return iso;
    }
    return fecha.toLocaleString("es-AR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function estiloBadgeEstado(estado: NombreEstadoCuestionario): string {
    switch (estado) {
        case "COMPLETO":
            return "bg-emerald-50 text-emerald-700 ring-emerald-200/80";
        case "EN_PROCESO":
            return "bg-sky-50 text-sky-700 ring-sky-200/80";
        case "INCOMPLETO":
            return "bg-amber-50 text-amber-700 ring-amber-200/80";
        case "ACTIVO":
            return "bg-indigo-50 text-indigo-700 ring-indigo-200/80";
        case "SIN_CONTESTAR":
            return "bg-slate-100 text-slate-600 ring-slate-200/80";
    }
}

export default function OrdenMeritoPage() {
    // Filtros de búsqueda de puestos
    const [codigoFiltro, setCodigoFiltro] = useState("");
    const [nombreFiltro, setNombreFiltro] = useState("");
    const [empresaFiltro, setEmpresaFiltro] = useState("");

    // Resultados de puestos
    const [puestos, setPuestos] = useState<PuestoResumenOrden[]>([]);
    const [cargandoPuestos, setCargandoPuestos] = useState(true);

    // Selección de evaluación (Modal Paso 6)
    const [puestoSeleccionado, setPuestoSeleccionado] =
        useState<PuestoResumenOrden | null>(null);
    const [evaluacionesPuesto, setEvaluacionesPuesto] = useState<
        EvaluacionResumen[]
    >([]);
    const [modalAbierto, setModalAbierto] = useState(false);
    const [modoTodas, setModoTodas] = useState(true);
    const [evaluacionesElegidas, setEvaluacionesElegidas] = useState<string[]>(
        []
    );
    const [cargandoEvaluaciones, setCargandoEvaluaciones] = useState(false);
    const [errorModal, setErrorModal] = useState<string | null>(null);

    // Reporte emitido (Paso 7-10)
    const [reporte, setReporte] = useState<OrdenMeritoReporte | null>(null);
    const [emitiendoReporte, setEmitiendoReporte] = useState(false);

    // Error global
    const [error, setError] = useState<string | null>(null);

    const ejecutarBusquedaPuestos = useCallback(
        async (codigo?: string, nombre?: string, empresa?: string) => {
            setCargandoPuestos(true);
            setError(null);
            try {
                const lista = await buscarPuestosOrdenMerito({
                    codigo,
                    nombre,
                    empresa,
                });
                setPuestos(lista);
            } catch (err) {
                setError(
                    err instanceof Error
                        ? err.message
                        : "Error al buscar los puestos."
                );
                setPuestos([]);
            } finally {
                setCargandoPuestos(false);
            }
        },
        []
    );

    useEffect(() => {
        let cancelado = false;

        buscarPuestosOrdenMerito()
            .then((lista) => {
                if (!cancelado) {
                    setPuestos(lista);
                }
            })
            .catch((err) => {
                if (!cancelado) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Error al buscar los puestos."
                    );
                    setPuestos([]);
                }
            })
            .finally(() => {
                if (!cancelado) {
                    setCargandoPuestos(false);
                }
            });

        return () => {
            cancelado = true;
        };
    }, []);

    const handleBuscar = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        void ejecutarBusquedaPuestos(codigoFiltro, nombreFiltro, empresaFiltro);
    };

    const handleLimpiar = () => {
        setCodigoFiltro("");
        setNombreFiltro("");
        setEmpresaFiltro("");
        void ejecutarBusquedaPuestos();
    };

    const handleAbrirSeleccionEvaluacion = async (puesto: PuestoResumenOrden) => {
        setError(null);
        setErrorModal(null);
        setCargandoEvaluaciones(true);
        setPuestoSeleccionado(puesto);

        try {
            const lista = await obtenerEvaluacionesDePuesto(puesto.codigo);
            setEvaluacionesPuesto(lista);
            setModoTodas(true);
            setEvaluacionesElegidas(lista.map((ev) => ev.evaluacionId));
            setModalAbierto(true);
        } catch (err) {
            // Flujo 6.A: puesto sin evaluaciones asociadas
            setError(
                err instanceof Error
                    ? err.message
                    : "El puesto seleccionado no posee evaluaciones asociadas."
            );
            setModalAbierto(false);
        } finally {
            setCargandoEvaluaciones(false);
        }
    };

    const toggleEvaluacion = (evaluacionId: string) => {
        setErrorModal(null);
        setModoTodas(false);
        setEvaluacionesElegidas((prev) =>
            prev.includes(evaluacionId)
                ? prev.filter((id) => id !== evaluacionId)
                : [...prev, evaluacionId]
        );
    };

    const handleConfirmarEmision = async () => {
        if (!puestoSeleccionado) {
            return;
        }
        if (!modoTodas && evaluacionesElegidas.length === 0) {
            setErrorModal(
                "Debe seleccionar al menos una evaluación o elegir la opción TODAS."
            );
            return;
        }

        setError(null);
        setErrorModal(null);
        setEmitiendoReporte(true);
        try {
            const idsAEnviar = modoTodas ? undefined : evaluacionesElegidas;
            const resultado = await emitirOrdenMerito(
                puestoSeleccionado.codigo,
                idsAEnviar
            );
            setReporte(resultado);
            setModalAbierto(false);
        } catch (err) {
            setErrorModal(
                err instanceof Error
                    ? err.message
                    : "Ocurrió un error al emitir el orden de mérito."
            );
        } finally {
            setEmitiendoReporte(false);
        }
    };

    const handleImprimir = () => {
        window.print();
    };

    const handleVolverABusqueda = () => {
        setReporte(null);
        setError(null);
    };

    return (
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 print:max-w-none print:px-0 print:py-0 flex flex-col gap-6">
            <div className="print:hidden">
                <PageHeader
                    titulo="Emitir Orden de Mérito"
                    subtitulo="Clasificación de candidatos aprobados, no aprobados y cuestionarios no completos por puesto"
                />
            </div>

            {error && (
                <div
                    role="alert"
                    className="print:hidden flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-800 shadow-2xs"
                >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <div>
                        <strong className="font-semibold">Atención: </strong>
                        {error}
                    </div>
                </div>
            )}

            {/* ==================== VISTA 1: BÚSQUEDA DE PUESTOS ==================== */}
            {!reporte && (
                <div className="flex flex-col gap-6">
                    <section
                        aria-label="Filtros de búsqueda de puestos"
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
                                    htmlFor="filtro-codigo"
                                    className="mb-1.5 block text-xs font-medium text-slate-700"
                                >
                                    Código de Puesto
                                </label>
                                <input
                                    id="filtro-codigo"
                                    type="text"
                                    value={codigoFiltro}
                                    onChange={(e) =>
                                        setCodigoFiltro(e.target.value)
                                    }
                                    placeholder="Ej: PUE-DEV-JR"
                                    className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 shadow-2xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="filtro-nombre"
                                    className="mb-1.5 block text-xs font-medium text-slate-700"
                                >
                                    Nombre del Puesto
                                </label>
                                <input
                                    id="filtro-nombre"
                                    type="text"
                                    value={nombreFiltro}
                                    onChange={(e) =>
                                        setNombreFiltro(e.target.value)
                                    }
                                    placeholder="Ej: Desarrollador"
                                    className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="filtro-empresa"
                                    className="mb-1.5 block text-xs font-medium text-slate-700"
                                >
                                    Empresa
                                </label>
                                <input
                                    id="filtro-empresa"
                                    type="text"
                                    value={empresaFiltro}
                                    onChange={(e) =>
                                        setEmpresaFiltro(e.target.value)
                                    }
                                    placeholder="Ej: TechSantaFe"
                                    className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                />
                            </div>

                            <div className="flex items-center gap-2.5">
                                <button
                                    type="button"
                                    onClick={handleLimpiar}
                                    className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 hover:border-slate-300"
                                >
                                    Limpiar
                                </button>
                                <button
                                    type="submit"
                                    disabled={cargandoPuestos}
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-2xs transition hover:bg-indigo-700 disabled:opacity-60"
                                >
                                    <Search className="h-4 w-4" />
                                    {cargandoPuestos ? "Buscando..." : "Buscar"}
                                </button>
                            </div>
                        </form>
                    </section>

                    <section className="rounded-xl border border-slate-200/90 bg-white shadow-2xs overflow-hidden">
                        <div className="border-b border-slate-100 px-5 py-4 flex items-center justify-between">
                            <h2 className="text-[15px] font-semibold text-slate-900">
                                Puestos encontrados{" "}
                                <span className="font-normal text-slate-500">
                                    ({puestos.length})
                                </span>
                            </h2>
                        </div>

                        <div className="overflow-x-auto">
                            {cargandoPuestos ? (
                                <p className="p-10 text-center text-sm text-slate-500">
                                    Cargando puestos...
                                </p>
                            ) : puestos.length === 0 ? (
                                <p className="p-10 text-center text-sm text-slate-500">
                                    No se encontraron puestos activos con los filtros
                                    ingresados.
                                </p>
                            ) : (
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                        <tr>
                                            <th className="px-5 py-3">Código</th>
                                            <th className="px-5 py-3">Nombre</th>
                                            <th className="px-5 py-3">Empresa</th>
                                            <th className="px-5 py-3 text-center">
                                                Candidatos
                                            </th>
                                            <th className="px-5 py-3 text-center">
                                                Completas
                                            </th>
                                            <th className="px-5 py-3 text-right">
                                                Acción
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {puestos.map((puesto) => (
                                            <tr
                                                key={puesto.codigo}
                                                className="transition-colors hover:bg-slate-50/70"
                                            >
                                                <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-600">
                                                    {puesto.codigo}
                                                </td>
                                                <td className="px-5 py-3.5 font-semibold text-slate-900">
                                                    {puesto.nombre}
                                                </td>
                                                <td className="px-5 py-3.5 text-slate-600">
                                                    {puesto.empresa}
                                                </td>
                                                <td className="px-5 py-3.5 text-center font-medium text-slate-700">
                                                    {puesto.cantidadCandidatos}
                                                </td>
                                                <td className="px-5 py-3.5 text-center">
                                                    <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200/70">
                                                        {puesto.evaluacionesCompletas}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3.5 text-right">
                                                    <button
                                                        type="button"
                                                        disabled={cargandoEvaluaciones}
                                                        onClick={() =>
                                                            void handleAbrirSeleccionEvaluacion(
                                                                puesto
                                                            )
                                                        }
                                                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700 disabled:opacity-50"
                                                    >
                                                        <Award className="h-3.5 w-3.5" />
                                                        Emitir orden
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </section>
                </div>
            )}

            {/* ==================== MODAL PASO 6: SELECCIÓN DE EVALUACIÓN ==================== */}
            {modalAbierto && puestoSeleccionado && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="modal-eval-titulo"
                    className="print:hidden fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
                >
                    <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
                        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4">
                            <div>
                                <h2
                                    id="modal-eval-titulo"
                                    className="text-base font-semibold text-slate-900"
                                >
                                    Seleccionar evaluación — {puestoSeleccionado.nombre}
                                </h2>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    Elegí una o más evaluaciones del puesto, o incluí TODAS
                                    en el orden de mérito.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setModalAbierto(false)}
                                aria-label="Cerrar modal"
                                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="max-h-96 overflow-y-auto p-6 flex flex-col gap-3.5">
                            {errorModal && (
                                <div
                                    role="alert"
                                    className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
                                >
                                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                                    {errorModal}
                                </div>
                            )}

                            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-sm font-semibold text-indigo-800">
                                <input
                                    type="checkbox"
                                    checked={modoTodas}
                                    onChange={(e) => {
                                        const marcarTodas = e.target.checked;
                                        setErrorModal(null);
                                        setModoTodas(marcarTodas);
                                        setEvaluacionesElegidas(
                                            marcarTodas
                                                ? evaluacionesPuesto.map(
                                                      (ev) => ev.evaluacionId
                                                  )
                                                : []
                                        );
                                    }}
                                    className="h-4 w-4 accent-indigo-600"
                                />
                                <span>
                                    TODAS las evaluaciones ({evaluacionesPuesto.length})
                                </span>
                            </label>

                            <div className="flex flex-col gap-2">
                                {evaluacionesPuesto.map((ev, index) => {
                                    const marcada =
                                        modoTodas ||
                                        evaluacionesElegidas.includes(ev.evaluacionId);
                                    return (
                                        <label
                                            key={ev.evaluacionId}
                                            className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm transition ${
                                                marcada
                                                    ? "border-indigo-200 bg-indigo-50/30"
                                                    : "border-slate-200 hover:bg-slate-50"
                                            }`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <input
                                                    type="checkbox"
                                                    checked={marcada}
                                                    onChange={() =>
                                                        toggleEvaluacion(
                                                            ev.evaluacionId
                                                        )
                                                    }
                                                    className="h-4 w-4 accent-indigo-600"
                                                />
                                                <div>
                                                    <p className="font-semibold text-slate-900">
                                                        Evaluación #{index + 1} —{" "}
                                                        {ev.fechaCreacion}
                                                    </p>
                                                    <p className="font-mono text-[11px] text-slate-400">
                                                        {ev.evaluacionId}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="text-right text-xs text-slate-600">
                                                <p>
                                                    Candidatos:{" "}
                                                    <strong className="text-slate-900">
                                                        {ev.cantidadCandidatos}
                                                    </strong>
                                                </p>
                                                <p>
                                                    Completos:{" "}
                                                    <strong className="text-emerald-700">
                                                        {ev.cuestionariosCompletos}
                                                    </strong>
                                                </p>
                                            </div>
                                        </label>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-4">
                            <button
                                type="button"
                                onClick={() => setModalAbierto(false)}
                                className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50"
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                disabled={emitiendoReporte}
                                onClick={() => void handleConfirmarEmision()}
                                className="cursor-pointer rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-2xs transition hover:bg-indigo-700 disabled:opacity-60"
                            >
                                {emitiendoReporte
                                    ? "Generando..."
                                    : "Emitir Orden de Mérito"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ==================== VISTA 2: REPORTE ORDEN DE MÉRITO ==================== */}
            {reporte && (
                <article className="flex flex-col gap-6">
                    {/* Barra de acciones (oculta al imprimir) */}
                    <div className="print:hidden flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <button
                                type="button"
                                onClick={handleVolverABusqueda}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50"
                            >
                                <ArrowLeft className="h-4 w-4" />
                                Volver a búsqueda
                            </button>
                            {puestoSeleccionado && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        void handleAbrirSeleccionEvaluacion(
                                            puestoSeleccionado
                                        )
                                    }
                                    className="cursor-pointer rounded-lg border border-indigo-200 bg-indigo-50/70 px-4 py-2 text-sm font-medium text-indigo-700 transition hover:bg-indigo-100/70"
                                >
                                    Cambiar evaluación
                                </button>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={handleImprimir}
                            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
                        >
                            <Printer className="h-4 w-4" />
                            Imprimir Orden de Mérito
                        </button>
                    </div>

                    {/* Encabezado formal del reporte (pantalla + impresión) */}
                    <header className="rounded-xl border border-slate-200 border-t-4 border-t-indigo-600 bg-white p-6 shadow-2xs print:shadow-none">
                        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                                    Consultora Capit@l Humano — Reporte Oficial
                                </p>
                                <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900">
                                    Orden de Mérito: {reporte.puestoNombre}
                                </h2>
                            </div>
                            <div className="text-right text-xs text-slate-600 space-y-0.5">
                                <p>
                                    Fecha de emisión:{" "}
                                    <strong className="text-slate-900">
                                        {formatearFechaHora(reporte.fechaEmision)}
                                    </strong>
                                </p>
                                <p>
                                    Alcance:{" "}
                                    <strong className="text-slate-900">
                                        {reporte.incluyeTodasLasEvaluaciones
                                            ? "Todas las evaluaciones"
                                            : `Evaluación del ${reporte.fechaEvaluacion ?? "-"}`}
                                    </strong>
                                </p>
                            </div>
                        </div>

                        <div className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
                            <div>
                                <span className="text-xs text-slate-500 block">
                                    Código de Puesto
                                </span>
                                <strong className="font-mono text-slate-900">
                                    {reporte.puestoCodigo}
                                </strong>
                            </div>
                            <div>
                                <span className="text-xs text-slate-500 block">
                                    Empresa
                                </span>
                                <strong className="text-slate-900">
                                    {reporte.empresa}
                                </strong>
                            </div>
                            <div>
                                <span className="text-xs text-slate-500 block">
                                    Candidatos Evaluados
                                </span>
                                <strong className="text-slate-900">
                                    {reporte.totalCandidatos}
                                </strong>
                            </div>
                        </div>
                    </header>

                    {/* Tarjetas resumen de totales */}
                    <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 break-inside-avoid">
                        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
                            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                                <span>Total Candidatos</span>
                                <Users className="h-4 w-4 text-slate-400" />
                            </div>
                            <p className="mt-2 text-2xl font-bold text-slate-900">
                                {reporte.totalCandidatos}
                            </p>
                        </div>
                        <div className="rounded-xl border border-emerald-200/90 bg-emerald-50/50 p-4 shadow-2xs">
                            <div className="flex items-center justify-between text-xs font-medium text-emerald-700">
                                <span>Aprobados</span>
                                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            </div>
                            <p className="mt-2 text-2xl font-bold text-emerald-900">
                                {reporte.totalAprobados}
                            </p>
                        </div>
                        <div className="rounded-xl border border-amber-200/90 bg-amber-50/50 p-4 shadow-2xs">
                            <div className="flex items-center justify-between text-xs font-medium text-amber-700">
                                <span>No Aprobados</span>
                                <XCircle className="h-4 w-4 text-amber-600" />
                            </div>
                            <p className="mt-2 text-2xl font-bold text-amber-900">
                                {reporte.totalNoAprobados}
                            </p>
                        </div>
                        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
                            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                                <span>No Completos</span>
                                <Clock className="h-4 w-4 text-slate-400" />
                            </div>
                            <p className="mt-2 text-2xl font-bold text-slate-700">
                                {reporte.totalNoCompletos}
                            </p>
                        </div>
                    </section>

                    {/* BLOQUE 1: APROBADOS */}
                    <section className="rounded-xl border border-emerald-200/90 bg-white shadow-2xs overflow-hidden break-inside-avoid">
                        <div className="border-b border-emerald-100 bg-emerald-50/60 px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
                            <h3 className="flex items-center gap-2 text-sm font-bold text-emerald-950">
                                <FileCheck2 className="h-4 w-4 text-emerald-600" />
                                1. Candidatos Aprobados ({reporte.aprobados.length})
                            </h3>
                            <span className="text-xs text-emerald-800">
                                Superan la ponderación mínima en todas las competencias
                            </span>
                        </div>

                        {reporte.aprobados.length === 0 ? (
                            <p className="p-5 text-sm text-slate-500">
                                Ningún candidato alcanzó el mínimo requerido en todas las
                                competencias del puesto.
                            </p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                        <tr>
                                            <th className="px-5 py-3 text-center">
                                                Posición
                                            </th>
                                            <th className="px-5 py-3">N°</th>
                                            <th className="px-5 py-3">
                                                Apellido y Nombre
                                            </th>
                                            <th className="px-5 py-3">Documento</th>
                                            <th className="px-5 py-3 text-center">
                                                Puntaje Obtenido
                                            </th>
                                            <th className="px-5 py-3">
                                                Datos Adicionales
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {reporte.aprobados.map((item, idx) => (
                                            <tr
                                                key={`ap-${item.nroCandidato}-${idx}`}
                                                className="hover:bg-slate-50/60"
                                            >
                                                <td className="px-5 py-3.5 text-center">
                                                    <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-emerald-100 px-2 text-xs font-bold text-emerald-800">
                                                        {item.posicion}°
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                                                    {item.nroCandidato}
                                                </td>
                                                <td className="px-5 py-3.5 font-semibold text-slate-900">
                                                    {item.apellidoCandidato},{" "}
                                                    {item.nombreCandidato}
                                                </td>
                                                <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                                                    {item.tipoDocumento}{" "}
                                                    {item.nroDocumento}
                                                </td>
                                                <td className="px-5 py-3.5 text-center font-mono text-sm font-bold text-indigo-700">
                                                    {item.puntajeObtenido !== null
                                                        ? item.puntajeObtenido.toFixed(2)
                                                        : "-"}
                                                </td>
                                                <td className="px-5 py-3.5 text-xs text-slate-600">
                                                    {item.datosAdicionales ?? "-"}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>

                    {/* BLOQUE 2: NO APROBADOS */}
                    <section className="rounded-xl border border-amber-200/90 bg-white shadow-2xs overflow-hidden break-inside-avoid">
                        <div className="border-b border-amber-100 bg-amber-50/60 px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-sm font-bold text-amber-950">
                                2. Candidatos No Aprobados ({reporte.noAprobados.length})
                            </h3>
                            <span className="text-xs text-amber-800">
                                Cuestionario completo sin alcanzar el mínimo en alguna
                                competencia
                            </span>
                        </div>

                        {reporte.noAprobados.length === 0 ? (
                            <p className="p-5 text-sm text-slate-500">
                                No se registran candidatos completos no aprobados.
                            </p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                        <tr>
                                            <th className="px-5 py-3">N°</th>
                                            <th className="px-5 py-3">
                                                Apellido y Nombre
                                            </th>
                                            <th className="px-5 py-3">Documento</th>
                                            <th className="px-5 py-3 text-center">
                                                Puntaje Obtenido
                                            </th>
                                            <th className="px-5 py-3">Detalle</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {reporte.noAprobados.map((item, idx) => (
                                            <tr
                                                key={`na-${item.nroCandidato}-${idx}`}
                                                className="hover:bg-slate-50/60"
                                            >
                                                <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                                                    {item.nroCandidato}
                                                </td>
                                                <td className="px-5 py-3.5 font-semibold text-slate-900">
                                                    {item.apellidoCandidato},{" "}
                                                    {item.nombreCandidato}
                                                </td>
                                                <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                                                    {item.tipoDocumento}{" "}
                                                    {item.nroDocumento}
                                                </td>
                                                <td className="px-5 py-3.5 text-center font-mono text-sm font-semibold text-amber-700">
                                                    {item.puntajeObtenido !== null
                                                        ? item.puntajeObtenido.toFixed(2)
                                                        : "-"}
                                                </td>
                                                <td className="px-5 py-3.5 text-xs text-slate-600">
                                                    {item.datosAdicionales ?? "-"}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>

                    {/* BLOQUE 3: CUESTIONARIOS NO COMPLETOS */}
                    <section className="rounded-xl border border-slate-200/90 bg-white shadow-2xs overflow-hidden break-inside-avoid">
                        <div className="border-b border-slate-100 bg-slate-50/80 px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-sm font-bold text-slate-900">
                                3. Cuestionarios No Completos (
                                {reporte.noCompletos.length})
                            </h3>
                            <span className="text-xs text-slate-500">
                                Agrupados por estado (En Proceso, Incompleto, Activo,
                                Sin Contestar)
                            </span>
                        </div>

                        {reporte.noCompletos.length === 0 ? (
                            <p className="p-5 text-sm text-slate-500">
                                Todos los candidatos de la evaluación completaron su
                                cuestionario.
                            </p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                        <tr>
                                            <th className="px-5 py-3">N°</th>
                                            <th className="px-5 py-3">
                                                Apellido y Nombre
                                            </th>
                                            <th className="px-5 py-3">Documento</th>
                                            <th className="px-5 py-3 text-center">
                                                Estado
                                            </th>
                                            <th className="px-5 py-3">
                                                Datos Adicionales
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {reporte.noCompletos.map((item, idx) => (
                                            <tr
                                                key={`nc-${item.nroCandidato}-${idx}`}
                                                className="hover:bg-slate-50/60"
                                            >
                                                <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                                                    {item.nroCandidato}
                                                </td>
                                                <td className="px-5 py-3.5 font-semibold text-slate-900">
                                                    {item.apellidoCandidato},{" "}
                                                    {item.nombreCandidato}
                                                </td>
                                                <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                                                    {item.tipoDocumento}{" "}
                                                    {item.nroDocumento}
                                                </td>
                                                <td className="px-5 py-3.5 text-center">
                                                    <span
                                                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${estiloBadgeEstado(
                                                            item.estadoCuestionario
                                                        )}`}
                                                    >
                                                        {item.estadoCuestionario}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3.5 text-xs text-slate-600">
                                                    {item.datosAdicionales ?? "-"}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </article>
            )}
        </main>
    );
}
