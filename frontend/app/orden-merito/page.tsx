"use client";

import React, { useCallback, useEffect, useState } from "react";
import { EvaluacionHeader } from "@/features/evaluaciones/components/EvaluacionHeader";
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
            return "bg-emerald-100 text-emerald-800 border-emerald-200";
        case "EN_PROCESO":
            return "bg-blue-100 text-blue-800 border-blue-200";
        case "INCOMPLETO":
            return "bg-amber-100 text-amber-800 border-amber-200";
        case "ACTIVO":
            return "bg-indigo-100 text-indigo-800 border-indigo-200";
        case "SIN_CONTESTAR":
            return "bg-neutral-200 text-neutral-700 border-neutral-300";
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
        <div className="min-h-screen bg-[#FFFFFF] text-[#020202] flex flex-col">
            <div className="print:hidden">
                <EvaluacionHeader
                    titulo="Emitir Orden de Mérito"
                    subtitulo="CU 28 — Clasificación de candidatos aprobados, no aprobados y cuestionarios no completos"
                />
            </div>

            <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8 print:px-0 print:py-0 flex flex-col gap-6">
                {error && (
                    <div
                        role="alert"
                        className="print:hidden rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 shadow-xs"
                    >
                        <strong className="font-semibold">Atención: </strong>
                        {error}
                    </div>
                )}

                {/* ==================== VISTA 1: BÚSQUEDA DE PUESTOS ==================== */}
                {!reporte && (
                    <div className="flex flex-col gap-6">
                        <section
                            aria-label="Filtros de búsqueda de puestos"
                            className="rounded-md border-l-4 border-[#1A365D] bg-[#D9D9D9] p-6 shadow-sm"
                        >
                            <form
                                onSubmit={handleBuscar}
                                className="flex flex-col gap-5"
                            >
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                    <div>
                                        <label
                                            htmlFor="filtro-codigo"
                                            className="mb-1.5 block text-xs font-medium text-[#020202] sm:text-sm"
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
                                            className="w-full rounded-md bg-[#FFFFFF] px-3 py-2 text-sm text-[#020202] placeholder:text-neutral-400 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#1A365D]"
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="filtro-nombre"
                                            className="mb-1.5 block text-xs font-medium text-[#020202] sm:text-sm"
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
                                            className="w-full rounded-md bg-[#FFFFFF] px-3 py-2 text-sm text-[#020202] placeholder:text-neutral-400 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#1A365D]"
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="filtro-empresa"
                                            className="mb-1.5 block text-xs font-medium text-[#020202] sm:text-sm"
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
                                            className="w-full rounded-md bg-[#FFFFFF] px-3 py-2 text-sm text-[#020202] placeholder:text-neutral-400 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#1A365D]"
                                        />
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center justify-end gap-3">
                                    <button
                                        type="button"
                                        onClick={handleLimpiar}
                                        className="rounded-md border border-neutral-400 bg-white px-4 py-2 text-sm font-medium text-[#020202] hover:bg-neutral-100 cursor-pointer"
                                    >
                                        Limpiar
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={cargandoPuestos}
                                        className="rounded-md bg-[#1A365D] px-5 py-2 text-sm font-medium text-white shadow-xs hover:bg-[#142a48] disabled:opacity-60 cursor-pointer"
                                    >
                                        {cargandoPuestos ? "Buscando..." : "Buscar"}
                                    </button>
                                </div>
                            </form>
                        </section>

                        <section className="rounded-md border border-neutral-200 bg-white shadow-xs">
                            <div className="border-b border-neutral-200 bg-neutral-50 px-5 py-3 flex items-center justify-between">
                                <h2 className="text-sm font-semibold text-[#1A365D]">
                                    Puestos encontrados ({puestos.length})
                                </h2>
                            </div>

                            <div className="overflow-x-auto">
                                {cargandoPuestos ? (
                                    <p className="p-6 text-center text-sm text-neutral-500">
                                        Cargando puestos...
                                    </p>
                                ) : puestos.length === 0 ? (
                                    <p className="p-6 text-center text-sm text-neutral-500">
                                        No se encontraron puestos activos con los filtros
                                        ingresados.
                                    </p>
                                ) : (
                                    <table className="w-full text-left text-sm">
                                        <thead className="bg-neutral-100 text-xs uppercase text-neutral-600">
                                            <tr>
                                                <th className="px-4 py-3">Código</th>
                                                <th className="px-4 py-3">Nombre</th>
                                                <th className="px-4 py-3">Empresa</th>
                                                <th className="px-4 py-3 text-center">
                                                    Candidatos
                                                </th>
                                                <th className="px-4 py-3 text-center">
                                                    Evaluaciones Completas
                                                </th>
                                                <th className="px-4 py-3 text-right">
                                                    Acción
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-neutral-200">
                                            {puestos.map((puesto) => (
                                                <tr
                                                    key={puesto.codigo}
                                                    className="hover:bg-neutral-50"
                                                >
                                                    <td className="px-4 py-3 font-mono text-xs font-semibold">
                                                        {puesto.codigo}
                                                    </td>
                                                    <td className="px-4 py-3 font-medium">
                                                        {puesto.nombre}
                                                    </td>
                                                    <td className="px-4 py-3 text-neutral-700">
                                                        {puesto.empresa}
                                                    </td>
                                                    <td className="px-4 py-3 text-center font-medium">
                                                        {puesto.cantidadCandidatos}
                                                    </td>
                                                    <td className="px-4 py-3 text-center">
                                                        <span className="rounded-full bg-[#1A365D]/10 px-2.5 py-0.5 text-xs font-semibold text-[#1A365D]">
                                                            {puesto.evaluacionesCompletas}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-right">
                                                        <button
                                                            type="button"
                                                            disabled={cargandoEvaluaciones}
                                                            onClick={() =>
                                                                void handleAbrirSeleccionEvaluacion(
                                                                    puesto
                                                                )
                                                            }
                                                            className="rounded-md bg-[#1A365D] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#142a48] disabled:opacity-50 cursor-pointer"
                                                        >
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
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 print:hidden"
                    >
                        <div className="w-full max-w-xl rounded-lg bg-white shadow-xl border border-neutral-200 overflow-hidden">
                            <div className="bg-[#1A365D] px-5 py-4 text-white">
                                <h2
                                    id="modal-eval-titulo"
                                    className="text-base font-semibold"
                                >
                                    Seleccionar evaluación — {puestoSeleccionado.nombre}
                                </h2>
                                <p className="text-xs text-white/80">
                                    Elegí una o más evaluaciones del puesto, o incluí TODAS
                                    en el orden de mérito.
                                </p>
                            </div>

                            <div className="p-5 flex flex-col gap-4 max-h-96 overflow-y-auto">
                                {errorModal && (
                                    <div
                                        role="alert"
                                        className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800"
                                    >
                                        {errorModal}
                                    </div>
                                )}
                                <label className="flex items-center gap-3 rounded-md border border-[#1A365D]/30 bg-[#1A365D]/5 px-4 py-3 text-sm font-semibold text-[#1A365D] cursor-pointer">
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
                                        className="h-4 w-4 accent-[#1A365D]"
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
                                                className="flex items-center justify-between gap-3 rounded-md border border-neutral-200 px-4 py-2.5 text-sm hover:bg-neutral-50 cursor-pointer"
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
                                                        className="h-4 w-4 accent-[#1A365D]"
                                                    />
                                                    <div>
                                                        <p className="font-medium">
                                                            Evaluación #{index + 1} —{" "}
                                                            {ev.fechaCreacion}
                                                        </p>
                                                        <p className="font-mono text-[11px] text-neutral-500">
                                                            {ev.evaluacionId}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="text-right text-xs text-neutral-600">
                                                    <p>
                                                        Candidatos:{" "}
                                                        <strong>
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

                            <div className="flex items-center justify-end gap-3 border-t border-neutral-200 bg-neutral-50 px-5 py-3">
                                <button
                                    type="button"
                                    onClick={() => setModalAbierto(false)}
                                    className="rounded-md border border-neutral-400 bg-white px-4 py-2 text-sm font-medium text-[#020202] hover:bg-neutral-100 cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="button"
                                    disabled={emitiendoReporte}
                                    onClick={() => void handleConfirmarEmision()}
                                    className="rounded-md bg-[#1A365D] px-5 py-2 text-sm font-medium text-white hover:bg-[#142a48] disabled:opacity-60 cursor-pointer"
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
                            <div className="flex flex-wrap items-center gap-3">
                                <button
                                    type="button"
                                    onClick={handleVolverABusqueda}
                                    className="rounded-md border border-neutral-400 bg-white px-4 py-2 text-sm font-medium text-[#020202] hover:bg-neutral-100 cursor-pointer"
                                >
                                    ← Volver a búsqueda
                                </button>
                                {puestoSeleccionado && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            void handleAbrirSeleccionEvaluacion(
                                                puestoSeleccionado
                                            )
                                        }
                                        className="rounded-md border border-[#1A365D] bg-white px-4 py-2 text-sm font-medium text-[#1A365D] hover:bg-[#1A365D]/5 cursor-pointer"
                                    >
                                        Cambiar evaluación
                                    </button>
                                )}
                            </div>

                            <button
                                type="button"
                                onClick={handleImprimir}
                                className="rounded-md bg-[#1A365D] px-5 py-2 text-sm font-medium text-white shadow-xs hover:bg-[#142a48] cursor-pointer"
                            >
                                Imprimir Orden de Mérito
                            </button>
                        </div>

                        {/* Encabezado formal del reporte (visible en pantalla e impresión) */}
                        <header className="rounded-md border-2 border-[#1A365D] bg-white p-5">
                            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-200 pb-3">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wider text-[#1A365D]">
                                        Consultora Capit@l Humano — Reporte Oficial
                                    </p>
                                    <h2 className="mt-0.5 text-xl font-bold text-[#020202]">
                                        Orden de Mérito: {reporte.puestoNombre}
                                    </h2>
                                </div>
                                <div className="text-right text-xs text-neutral-600">
                                    <p>
                                        Fecha de emisión:{" "}
                                        <strong>
                                            {formatearFechaHora(reporte.fechaEmision)}
                                        </strong>
                                    </p>
                                    <p>
                                        Alcance:{" "}
                                        <strong>
                                            {reporte.incluyeTodasLasEvaluaciones
                                                ? "Todas las evaluaciones"
                                                : `Evaluación del ${reporte.fechaEvaluacion ?? "-"}`}
                                        </strong>
                                    </p>
                                </div>
                            </div>

                            <div className="mt-3 grid grid-cols-1 gap-2 text-sm sm:grid-cols-3">
                                <p>
                                    <span className="text-neutral-600">Código: </span>
                                    <strong className="font-mono">
                                        {reporte.puestoCodigo}
                                    </strong>
                                </p>
                                <p>
                                    <span className="text-neutral-600">Empresa: </span>
                                    <strong>{reporte.empresa}</strong>
                                </p>
                                <p>
                                    <span className="text-neutral-600">
                                        Candidatos evaluados:{" "}
                                    </span>
                                    <strong>{reporte.totalCandidatos}</strong>
                                </p>
                            </div>
                        </header>

                        {/* BLOQUE 1: APROBADOS */}
                        <section className="rounded-md border border-emerald-300 bg-white overflow-hidden break-inside-avoid">
                            <div className="border-b border-emerald-200 bg-emerald-50 px-5 py-3 flex items-center justify-between">
                                <h3 className="text-sm font-bold text-emerald-950">
                                    1. Candidatos Aprobados ({reporte.aprobados.length})
                                </h3>
                                <span className="text-xs text-emerald-800">
                                    Superan la ponderación mínima en todas las competencias
                                </span>
                            </div>

                            {reporte.aprobados.length === 0 ? (
                                <p className="p-4 text-sm text-neutral-500">
                                    Ningún candidato alcanzó el mínimo requerido en todas las
                                    competencias del puesto.
                                </p>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm">
                                        <thead className="bg-neutral-100 text-xs uppercase text-neutral-600">
                                            <tr>
                                                <th className="px-4 py-2.5 text-center">
                                                    Posición
                                                </th>
                                                <th className="px-4 py-2.5">N°</th>
                                                <th className="px-4 py-2.5">
                                                    Apellido y Nombre
                                                </th>
                                                <th className="px-4 py-2.5">Documento</th>
                                                <th className="px-4 py-2.5 text-center">
                                                    Puntaje Obtenido
                                                </th>
                                                <th className="px-4 py-2.5">
                                                    Datos Adicionales
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-neutral-200">
                                            {reporte.aprobados.map((item, idx) => (
                                                <tr key={`ap-${item.nroCandidato}-${idx}`}>
                                                    <td className="px-4 py-2.5 text-center font-bold text-emerald-800">
                                                        {item.posicion}°
                                                    </td>
                                                    <td className="px-4 py-2.5 font-mono text-xs">
                                                        {item.nroCandidato}
                                                    </td>
                                                    <td className="px-4 py-2.5 font-semibold">
                                                        {item.apellidoCandidato},{" "}
                                                        {item.nombreCandidato}
                                                    </td>
                                                    <td className="px-4 py-2.5 text-xs">
                                                        {item.tipoDocumento}{" "}
                                                        {item.nroDocumento}
                                                    </td>
                                                    <td className="px-4 py-2.5 text-center font-bold text-[#1A365D]">
                                                        {item.puntajeObtenido !== null
                                                            ? item.puntajeObtenido.toFixed(2)
                                                            : "-"}
                                                    </td>
                                                    <td className="px-4 py-2.5 text-xs text-neutral-600">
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
                        <section className="rounded-md border border-amber-300 bg-white overflow-hidden break-inside-avoid">
                            <div className="border-b border-amber-200 bg-amber-50 px-5 py-3 flex items-center justify-between">
                                <h3 className="text-sm font-bold text-amber-950">
                                    2. Candidatos No Aprobados ({reporte.noAprobados.length})
                                </h3>
                                <span className="text-xs text-amber-800">
                                    Cuestionario completo sin alcanzar el mínimo en alguna
                                    competencia
                                </span>
                            </div>

                            {reporte.noAprobados.length === 0 ? (
                                <p className="p-4 text-sm text-neutral-500">
                                    No se registran candidatos completos no aprobados.
                                </p>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm">
                                        <thead className="bg-neutral-100 text-xs uppercase text-neutral-600">
                                            <tr>
                                                <th className="px-4 py-2.5">N°</th>
                                                <th className="px-4 py-2.5">
                                                    Apellido y Nombre
                                                </th>
                                                <th className="px-4 py-2.5">Documento</th>
                                                <th className="px-4 py-2.5 text-center">
                                                    Puntaje Obtenido
                                                </th>
                                                <th className="px-4 py-2.5">Detalle</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-neutral-200">
                                            {reporte.noAprobados.map((item, idx) => (
                                                <tr key={`na-${item.nroCandidato}-${idx}`}>
                                                    <td className="px-4 py-2.5 font-mono text-xs">
                                                        {item.nroCandidato}
                                                    </td>
                                                    <td className="px-4 py-2.5 font-medium">
                                                        {item.apellidoCandidato},{" "}
                                                        {item.nombreCandidato}
                                                    </td>
                                                    <td className="px-4 py-2.5 text-xs">
                                                        {item.tipoDocumento}{" "}
                                                        {item.nroDocumento}
                                                    </td>
                                                    <td className="px-4 py-2.5 text-center font-semibold text-amber-800">
                                                        {item.puntajeObtenido !== null
                                                            ? item.puntajeObtenido.toFixed(2)
                                                            : "-"}
                                                    </td>
                                                    <td className="px-4 py-2.5 text-xs text-neutral-700">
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
                        <section className="rounded-md border border-neutral-300 bg-white overflow-hidden break-inside-avoid">
                            <div className="border-b border-neutral-200 bg-neutral-100 px-5 py-3 flex items-center justify-between">
                                <h3 className="text-sm font-bold text-neutral-900">
                                    3. Cuestionarios No Completos ({reporte.noCompletos.length})
                                </h3>
                                <span className="text-xs text-neutral-600">
                                    Agrupados por estado (En Proceso, Incompleto, Activo,
                                    Sin Contestar)
                                </span>
                            </div>

                            {reporte.noCompletos.length === 0 ? (
                                <p className="p-4 text-sm text-neutral-500">
                                    Todos los candidatos de la evaluación completaron su
                                    cuestionario.
                                </p>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm">
                                        <thead className="bg-neutral-100 text-xs uppercase text-neutral-600">
                                            <tr>
                                                <th className="px-4 py-2.5">N°</th>
                                                <th className="px-4 py-2.5">
                                                    Apellido y Nombre
                                                </th>
                                                <th className="px-4 py-2.5">Documento</th>
                                                <th className="px-4 py-2.5 text-center">
                                                    Estado
                                                </th>
                                                <th className="px-4 py-2.5">
                                                    Datos Adicionales
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-neutral-200">
                                            {reporte.noCompletos.map((item, idx) => (
                                                <tr key={`nc-${item.nroCandidato}-${idx}`}>
                                                    <td className="px-4 py-2.5 font-mono text-xs">
                                                        {item.nroCandidato}
                                                    </td>
                                                    <td className="px-4 py-2.5 font-medium">
                                                        {item.apellidoCandidato},{" "}
                                                        {item.nombreCandidato}
                                                    </td>
                                                    <td className="px-4 py-2.5 text-xs">
                                                        {item.tipoDocumento}{" "}
                                                        {item.nroDocumento}
                                                    </td>
                                                    <td className="px-4 py-2.5 text-center">
                                                        <span
                                                            className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${estiloBadgeEstado(
                                                                item.estadoCuestionario
                                                            )}`}
                                                        >
                                                            {item.estadoCuestionario}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-2.5 text-xs text-neutral-600">
                                                        {item.datosAdicionales ?? "-"}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </section>

                        {/* TABLA DE TOTALES */}
                        <section className="rounded-md border border-neutral-300 bg-neutral-50 p-4 break-inside-avoid">
                            <h3 className="mb-3 text-sm font-bold text-[#1A365D]">
                                Resumen de Totales
                            </h3>
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                <div className="rounded border border-neutral-200 bg-white p-3 text-center">
                                    <p className="text-xs text-neutral-500">
                                        Total Candidatos
                                    </p>
                                    <p className="mt-1 text-xl font-bold text-[#1A365D]">
                                        {reporte.totalCandidatos}
                                    </p>
                                </div>
                                <div className="rounded border border-emerald-200 bg-emerald-50 p-3 text-center">
                                    <p className="text-xs text-emerald-800">Aprobados</p>
                                    <p className="mt-1 text-xl font-bold text-emerald-900">
                                        {reporte.totalAprobados}
                                    </p>
                                </div>
                                <div className="rounded border border-amber-200 bg-amber-50 p-3 text-center">
                                    <p className="text-xs text-amber-800">No Aprobados</p>
                                    <p className="mt-1 text-xl font-bold text-amber-900">
                                        {reporte.totalNoAprobados}
                                    </p>
                                </div>
                                <div className="rounded border border-neutral-300 bg-white p-3 text-center">
                                    <p className="text-xs text-neutral-600">No Completos</p>
                                    <p className="mt-1 text-xl font-bold text-neutral-800">
                                        {reporte.totalNoCompletos}
                                    </p>
                                </div>
                            </div>
                        </section>
                    </article>
                )}
            </main>
        </div>
    );
}
