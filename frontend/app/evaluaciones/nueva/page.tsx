"use client";

import React, { useCallback, useEffect, useState } from "react";
import { EvaluacionHeader } from "@/features/evaluaciones/components/EvaluacionHeader";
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

const PASOS: { numero: PasoWizard; etiqueta: string }[] = [
    { numero: 1, etiqueta: "1. Seleccionar candidatos" },
    { numero: 2, etiqueta: "2. Seleccionar puesto" },
    { numero: 3, etiqueta: "3. Claves generadas" },
];

export default function NuevaEvaluacionPage() {
    const [paso, setPaso] = useState<PasoWizard>(1);

    // Estado Paso 1: Búsqueda y selección de candidatos
    const [apellidoFiltro, setApellidoFiltro] = useState("");
    const [nombreFiltro, setNombreFiltro] = useState("");
    const [nroFiltro, setNroFiltro] = useState("");
    const [resultados, setResultados] = useState<CandidatoResumen[]>([]);
    const [seleccionados, setSeleccionados] = useState<CandidatoResumen[]>([]);
    const [cargandoCandidatos, setCargandoCandidatos] = useState(true);
    const [validandoCandidatos, setValidandoCandidatos] = useState(false);

    // Estado Paso 2: Selección y validación de puesto
    const [puestos, setPuestos] = useState<PuestoEvaluacion[]>([]);
    const [cargandoPuestos, setCargandoPuestos] = useState(false);
    const [codigoPuestoElegido, setCodigoPuestoElegido] = useState("");
    const [puestoValidado, setPuestoValidado] = useState<PuestoEvaluacion | null>(null);
    const [validandoPuesto, setValidandoPuesto] = useState(false);
    const [generando, setGenerando] = useState(false);

    // Estado Paso 3: Evaluación creada, feedback de copia y descarga Excel
    const [evaluacionCreada, setEvaluacionCreada] =
        useState<EvaluacionCreadaResponse | null>(null);
    const [claveCopiada, setClaveCopiada] = useState<string | null>(null);
    const [exportandoExcel, setExportandoExcel] = useState(false);
    const [mensajeExitoExcel, setMensajeExitoExcel] = useState<string | null>(null);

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
            } catch (err) {
                setError(
                    err instanceof Error
                        ? err.message
                        : "Error al buscar candidatos."
                );
                setResultados([]);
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
            const resultado = await generarEvaluacion(puestoValidado.codigo, nros);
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
            setMensajeExitoExcel(`Archivo "${nombreArchivo}" descargado correctamente.`);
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

    return (
        <div className="min-h-screen bg-[#FFFFFF] text-[#020202] flex flex-col">
            <EvaluacionHeader
                titulo="Evaluar Candidatos"
                subtitulo="CU 25 — Generación de evaluación, sorteo de cuestionarios y emisión de claves"
            />

            <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8 flex flex-col gap-6">
                {/* Indicador de pasos */}
                <nav
                    aria-label="Progreso de la evaluación"
                    className="grid grid-cols-1 gap-2 sm:grid-cols-3"
                >
                    {PASOS.map((item) => {
                        const activo = paso === item.numero;
                        const completado = paso > item.numero;
                        return (
                            <div
                                key={item.numero}
                                className={`rounded-md border px-4 py-2.5 text-sm font-medium transition-colors ${
                                    activo
                                        ? "border-[#1A365D] bg-[#1A365D] text-white"
                                        : completado
                                          ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                                          : "border-neutral-200 bg-neutral-50 text-neutral-500"
                                }`}
                            >
                                {completado ? `✓ ${item.etiqueta}` : item.etiqueta}
                            </div>
                        );
                    })}
                </nav>

                {/* Banner de error global */}
                {error && (
                    <div
                        role="alert"
                        className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 shadow-xs"
                    >
                        <strong className="font-semibold">Atención: </strong>
                        {error}
                    </div>
                )}

                {/* ==================== PASO 1: CANDIDATOS ==================== */}
                {paso === 1 && (
                    <div className="flex flex-col gap-6">
                        <section
                            aria-label="Filtros de búsqueda de candidatos"
                            className="rounded-md border-l-4 border-[#1A365D] bg-[#D9D9D9] p-6 shadow-sm"
                        >
                            <form
                                onSubmit={handleBuscarCandidatos}
                                className="flex flex-col gap-5"
                            >
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                    <div>
                                        <label
                                            htmlFor="filtro-apellido"
                                            className="mb-1.5 block text-xs font-medium text-[#020202] sm:text-sm"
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
                                            className="w-full rounded-md bg-[#FFFFFF] px-3 py-2 text-sm text-[#020202] placeholder:text-neutral-400 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#1A365D]"
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="filtro-nombre"
                                            className="mb-1.5 block text-xs font-medium text-[#020202] sm:text-sm"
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
                                            className="w-full rounded-md bg-[#FFFFFF] px-3 py-2 text-sm text-[#020202] placeholder:text-neutral-400 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#1A365D]"
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="filtro-nro"
                                            className="mb-1.5 block text-xs font-medium text-[#020202] sm:text-sm"
                                        >
                                            N° de Candidato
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
                                            className="w-full rounded-md bg-[#FFFFFF] px-3 py-2 text-sm text-[#020202] placeholder:text-neutral-400 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#1A365D]"
                                        />
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center justify-end gap-3">
                                    <button
                                        type="button"
                                        onClick={handleLimpiarFiltros}
                                        className="rounded-md border border-neutral-400 bg-white px-4 py-2 text-sm font-medium text-[#020202] hover:bg-neutral-100 cursor-pointer"
                                    >
                                        Limpiar
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={cargandoCandidatos}
                                        className="rounded-md bg-[#1A365D] px-5 py-2 text-sm font-medium text-white shadow-xs hover:bg-[#142a48] disabled:opacity-60 cursor-pointer"
                                    >
                                        {cargandoCandidatos ? "Buscando..." : "Buscar"}
                                    </button>
                                </div>
                            </form>
                        </section>

                        {/* Dos paneles: Resultados vs Candidatos a evaluar */}
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                            {/* Resultados de búsqueda */}
                            <section className="rounded-md border border-neutral-200 bg-white shadow-xs flex flex-col">
                                <div className="border-b border-neutral-200 bg-neutral-50 px-4 py-3 flex items-center justify-between">
                                    <h2 className="text-sm font-semibold text-[#1A365D]">
                                        Candidatos encontrados ({resultados.length})
                                    </h2>
                                </div>
                                <div className="overflow-x-auto max-h-96">
                                    {cargandoCandidatos ? (
                                        <p className="p-6 text-center text-sm text-neutral-500">
                                            Cargando candidatos...
                                        </p>
                                    ) : resultados.length === 0 ? (
                                        <p className="p-6 text-center text-sm text-neutral-500">
                                            No se encontraron candidatos con esos criterios.
                                        </p>
                                    ) : (
                                        <table className="w-full text-left text-sm">
                                            <thead className="bg-neutral-100 text-xs uppercase text-neutral-600 sticky top-0">
                                                <tr>
                                                    <th className="px-3 py-2.5">N°</th>
                                                    <th className="px-3 py-2.5">Candidato</th>
                                                    <th className="px-3 py-2.5">Documento</th>
                                                    <th className="px-3 py-2.5 text-right">
                                                        Acción
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-neutral-200">
                                                {resultados.map((cand) => {
                                                    const yaAgregado = estaSeleccionado(
                                                        cand.nroCandidato
                                                    );
                                                    return (
                                                        <tr
                                                            key={cand.nroCandidato}
                                                            className="hover:bg-neutral-50"
                                                        >
                                                            <td className="px-3 py-2.5 font-mono text-xs">
                                                                {cand.nroCandidato}
                                                            </td>
                                                            <td className="px-3 py-2.5">
                                                                <p className="font-medium">
                                                                    {cand.apellido},{" "}
                                                                    {cand.nombre}
                                                                </p>
                                                                <p className="text-xs text-neutral-500">
                                                                    {cand.email}
                                                                </p>
                                                            </td>
                                                            <td className="px-3 py-2.5 text-xs text-neutral-700">
                                                                {cand.tipoDocumento}{" "}
                                                                {cand.nroDocumento}
                                                            </td>
                                                            <td className="px-3 py-2.5 text-right">
                                                                <button
                                                                    type="button"
                                                                    disabled={yaAgregado}
                                                                    onClick={() =>
                                                                        agregarCandidato(
                                                                            cand
                                                                        )
                                                                    }
                                                                    className="rounded px-3 py-1 text-xs font-medium bg-[#1A365D] text-white hover:bg-[#142a48] disabled:bg-neutral-200 disabled:text-neutral-500 cursor-pointer disabled:cursor-default"
                                                                >
                                                                    {yaAgregado
                                                                        ? "Agregado"
                                                                        : "Agregar"}
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    )}
                                </div>
                            </section>

                            {/* Candidatos a evaluar */}
                            <section className="rounded-md border border-neutral-200 bg-white shadow-xs flex flex-col">
                                <div className="border-b border-neutral-200 bg-[#1A365D]/5 px-4 py-3 flex items-center justify-between">
                                    <h2 className="text-sm font-semibold text-[#1A365D]">
                                        Candidatos a evaluar ({seleccionados.length})
                                    </h2>
                                    {seleccionados.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => setSeleccionados([])}
                                            className="text-xs text-red-700 hover:underline cursor-pointer"
                                        >
                                            Vaciar lista
                                        </button>
                                    )}
                                </div>
                                <div className="overflow-x-auto max-h-96 flex-1">
                                    {seleccionados.length === 0 ? (
                                        <p className="p-6 text-center text-sm text-neutral-500">
                                            Agregá uno o más candidatos desde el panel izquierdo
                                            para armar la evaluación.
                                        </p>
                                    ) : (
                                        <table className="w-full text-left text-sm">
                                            <thead className="bg-neutral-100 text-xs uppercase text-neutral-600 sticky top-0">
                                                <tr>
                                                    <th className="px-3 py-2.5">N°</th>
                                                    <th className="px-3 py-2.5">Candidato</th>
                                                    <th className="px-3 py-2.5">Documento</th>
                                                    <th className="px-3 py-2.5 text-right">
                                                        Quitar
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-neutral-200">
                                                {seleccionados.map((cand) => (
                                                    <tr
                                                        key={cand.nroCandidato}
                                                        className="hover:bg-neutral-50"
                                                    >
                                                        <td className="px-3 py-2.5 font-mono text-xs">
                                                            {cand.nroCandidato}
                                                        </td>
                                                        <td className="px-3 py-2.5 font-medium">
                                                            {cand.apellido}, {cand.nombre}
                                                        </td>
                                                        <td className="px-3 py-2.5 text-xs text-neutral-700">
                                                            {cand.tipoDocumento}{" "}
                                                            {cand.nroDocumento}
                                                        </td>
                                                        <td className="px-3 py-2.5 text-right">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    quitarCandidato(
                                                                        cand.nroCandidato
                                                                    )
                                                                }
                                                                className="rounded border border-red-300 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100 cursor-pointer"
                                                            >
                                                                Quitar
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

                        <div className="flex justify-end">
                            <button
                                type="button"
                                disabled={validandoCandidatos}
                                onClick={() => void handleAvanzarAPuesto()}
                                className="rounded-md bg-[#1A365D] px-6 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-[#142a48] disabled:opacity-60 cursor-pointer"
                            >
                                {validandoCandidatos
                                    ? "Validando candidatos..."
                                    : "Siguiente: Seleccionar puesto →"}
                            </button>
                        </div>
                    </div>
                )}

                {/* ==================== PASO 2: PUESTO Y COMPETENCIAS ==================== */}
                {paso === 2 && (
                    <div className="flex flex-col gap-6">
                        <section className="rounded-md border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <span className="font-semibold text-[#1A365D]">
                                    Candidatos validados ({seleccionados.length}):
                                </span>{" "}
                                {seleccionados
                                    .map((c) => `${c.apellido}, ${c.nombre} (#${c.nroCandidato})`)
                                    .join(" · ")}
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setError(null);
                                    setPaso(1);
                                }}
                                className="text-xs font-medium text-[#1A365D] hover:underline cursor-pointer"
                            >
                                ← Modificar candidatos
                            </button>
                        </section>

                        <section
                            aria-label="Selección de puesto"
                            className="rounded-md border-l-4 border-[#1A365D] bg-[#D9D9D9] p-6 shadow-sm"
                        >
                            <label
                                htmlFor="selector-puesto"
                                className="mb-2 block text-sm font-semibold text-[#020202]"
                            >
                                Puesto o función a evaluar
                            </label>
                            <select
                                id="selector-puesto"
                                value={codigoPuestoElegido}
                                disabled={cargandoPuestos || validandoPuesto}
                                onChange={(e) =>
                                    void handleSeleccionarPuesto(e.target.value)
                                }
                                className="w-full max-w-xl rounded-md bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#020202] shadow-xs focus:outline-none focus:ring-2 focus:ring-[#1A365D]"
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
                                <p className="mt-2 text-xs text-neutral-700">
                                    Validando competencias y preguntas activas del puesto...
                                </p>
                            )}
                        </section>

                        {/* Grilla informativa de competencias del puesto validado */}
                        {puestoValidado && (
                            <section className="rounded-md border border-emerald-200 bg-white shadow-xs">
                                <div className="border-b border-emerald-200 bg-emerald-50 px-5 py-3 flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <h2 className="text-base font-semibold text-emerald-950">
                                            {puestoValidado.nombre} ({puestoValidado.codigo})
                                        </h2>
                                        <p className="text-xs text-emerald-800">
                                            Empresa: {puestoValidado.empresa}
                                            {puestoValidado.descripcion
                                                ? ` · ${puestoValidado.descripcion}`
                                                : ""}
                                        </p>
                                    </div>
                                    <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white">
                                        ✓ Puesto evaluable
                                    </span>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm">
                                        <thead className="bg-neutral-100 text-xs uppercase text-neutral-600">
                                            <tr>
                                                <th className="px-4 py-2.5">Código</th>
                                                <th className="px-4 py-2.5">Competencia</th>
                                                <th className="px-4 py-2.5">Tipo</th>
                                                <th className="px-4 py-2.5 text-center">
                                                    Ponderación Mínima
                                                </th>
                                                <th className="px-4 py-2.5 text-center">
                                                    Factores Evaluables
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-neutral-200">
                                            {puestoValidado.competencias.map((comp) => (
                                                <tr key={comp.codigo}>
                                                    <td className="px-4 py-2.5 font-mono text-xs">
                                                        {comp.codigo}
                                                    </td>
                                                    <td className="px-4 py-2.5 font-medium">
                                                        {comp.nombre}
                                                    </td>
                                                    <td className="px-4 py-2.5 text-xs">
                                                        {comp.tipoCompetencia}
                                                    </td>
                                                    <td className="px-4 py-2.5 text-center font-semibold">
                                                        {comp.ponderacionMinima.toFixed(2)}
                                                    </td>
                                                    <td className="px-4 py-2.5 text-center">
                                                        <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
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

                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <button
                                type="button"
                                onClick={() => {
                                    setError(null);
                                    setPaso(1);
                                }}
                                className="rounded-md border border-neutral-400 bg-white px-4 py-2 text-sm font-medium text-[#020202] hover:bg-neutral-100 cursor-pointer"
                            >
                                ← Volver
                            </button>

                            <button
                                type="button"
                                disabled={!puestoValidado || generando}
                                onClick={() => void handleGenerarEvaluacion()}
                                className="rounded-md bg-[#1A365D] px-6 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-[#142a48] disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                            >
                                {generando
                                    ? "Generando cuestionarios..."
                                    : "Finalizar y Generar Evaluación"}
                            </button>
                        </div>
                    </div>
                )}

                {/* ==================== PASO 3: CLAVES GENERADAS ==================== */}
                {paso === 3 && evaluacionCreada && (
                    <div className="flex flex-col gap-6">
                        <section className="rounded-md border border-emerald-300 bg-emerald-50 p-5 shadow-xs">
                            <h2 className="text-lg font-semibold text-emerald-950">
                                ✓ Evaluación generada y guardada exitosamente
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
                            <p className="mt-1 font-mono text-xs text-emerald-800">
                                ID Evaluación: {evaluacionCreada.evaluacionId}
                            </p>
                        </section>

                        <section className="rounded-md border border-neutral-200 bg-white shadow-xs">
                            <div className="border-b border-neutral-200 bg-neutral-50 px-5 py-3 flex flex-wrap items-center justify-between gap-2">
                                <h3 className="text-sm font-semibold text-[#1A365D]">
                                    Claves de acceso generadas para candidatos
                                </h3>
                                <span className="text-xs text-neutral-500">
                                    Estado inicial: ACTIVO
                                </span>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-neutral-100 text-xs uppercase text-neutral-600">
                                        <tr>
                                            <th className="px-4 py-2.5">N°</th>
                                            <th className="px-4 py-2.5">Apellido y Nombre</th>
                                            <th className="px-4 py-2.5">Documento</th>
                                            <th className="px-4 py-2.5 text-center">Bloques</th>
                                            <th className="px-4 py-2.5 text-center">Estado</th>
                                            <th className="px-4 py-2.5 text-center">Clave</th>
                                            <th className="px-4 py-2.5 text-right">Copiar</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-neutral-200">
                                        {evaluacionCreada.cuestionarios.map((item) => (
                                            <tr
                                                key={item.cuestionarioId}
                                                className="hover:bg-neutral-50"
                                            >
                                                <td className="px-4 py-3 font-mono text-xs">
                                                    {item.nroCandidato}
                                                </td>
                                                <td className="px-4 py-3 font-medium">
                                                    {item.apellido}, {item.nombre}
                                                </td>
                                                <td className="px-4 py-3 text-xs text-neutral-700">
                                                    {item.tipoDocumento} {item.nroDocumento}
                                                </td>
                                                <td className="px-4 py-3 text-center text-xs">
                                                    {item.cantidadBloques}
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
                                                        {item.estado}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    <span className="rounded border border-[#1A365D]/30 bg-[#1A365D]/5 px-2.5 py-1 font-mono text-sm font-bold tracking-widest text-[#1A365D]">
                                                        {item.clave}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            void handleCopiarClave(
                                                                item.clave
                                                            )
                                                        }
                                                        className="rounded border border-neutral-300 bg-white px-3 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100 cursor-pointer"
                                                    >
                                                        {claveCopiada === item.clave
                                                            ? "✓ Copiada"
                                                            : "Copiar"}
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
                                className="rounded-md border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 shadow-xs"
                            >
                                ✓ {mensajeExitoExcel}
                            </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <button
                                type="button"
                                onClick={handleReiniciarFlujo}
                                className="rounded-md border border-neutral-400 bg-white px-5 py-2.5 text-sm font-medium text-[#020202] hover:bg-neutral-100 cursor-pointer"
                            >
                                Nueva evaluación
                            </button>

                            <button
                                type="button"
                                disabled={exportandoExcel}
                                onClick={() => void handleExportarExcel()}
                                className="rounded-md bg-emerald-700 px-5 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
                            >
                                {exportandoExcel
                                    ? "Generando archivo Excel..."
                                    : "Exportar claves a Excel (.xls)"}
                            </button>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
