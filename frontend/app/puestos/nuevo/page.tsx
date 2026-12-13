"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Alerta } from "@/components/ui/Alerta";
import { Spinner } from "@/components/ui/Spinner";
import {
    darDeAltaPuesto,
    listarCompetenciasActivas,
    listarPuestosActivos,
} from "@/features/puestos/services/puestoService";
import type {
    CompetenciaItem,
    PuestoItem,
} from "@/features/puestos/types/puesto";
import { extraerMensajeError } from "@/lib/api";

interface FilaCompetencia {
    codigoCompetencia: string;
    nombreCompetencia: string;
    tipo: string;
    ponderacionMinima: string;
}

export default function AltaPuestoPage() {
    const router = useRouter();

    // Datos maestros
    const [competencias, setCompetencias] = useState<CompetenciaItem[]>([]);
    const [puestos, setPuestos] = useState<PuestoItem[]>([]);
    const [cargandoDatos, setCargandoDatos] = useState(true);
    const [errorCarga, setErrorCarga] = useState<string | null>(null);

    // Campos del formulario CU 009
    const [codigo, setCodigo] = useState("");
    const [nombre, setNombre] = useState("");
    const [empresa, setEmpresa] = useState("");
    const [descripcion, setDescripcion] = useState("");

    // Selector dinámico de características (competencia + ponderación mínima 0..10)
    const [competenciaSeleccionada, setCompetenciaSeleccionada] = useState("");
    const [ponderacionInput, setPonderacionInput] = useState("5");
    const [filas, setFilas] = useState<FilaCompetencia[]>([]);
    const [errorSelector, setErrorSelector] = useState<string | null>(null);

    // Estado de envío y feedback
    const [guardando, setGuardando] = useState(false);
    const [erroresFormulario, setErroresFormulario] = useState<string[]>([]);
    const [errorBackend, setErrorBackend] = useState<string | null>(null);
    const [puestoCreado, setPuestoCreado] = useState<PuestoItem | null>(null);

    useEffect(() => {
        let activo = true;
        Promise.all([listarCompetenciasActivas(), listarPuestosActivos()])
            .then(([listaComp, listaPuestos]) => {
                if (activo) {
                    setCompetencias(listaComp);
                    setPuestos(listaPuestos);
                }
            })
            .catch((err) => {
                if (activo) {
                    setErrorCarga(
                        extraerMensajeError(
                            err,
                            "No se pudieron cargar los datos iniciales desde el servidor."
                        )
                    );
                }
            })
            .finally(() => {
                if (activo) {
                    setCargandoDatos(false);
                }
            });

        return () => {
            activo = false;
        };
    }, []);

    const competenciasDisponibles = competencias.filter(
        (comp) =>
            !filas.some((f) => f.codigoCompetencia === comp.codigo)
    );

    const agregarCompetencia = () => {
        setErrorSelector(null);

        if (!competenciaSeleccionada) {
            setErrorSelector("Seleccioná una competencia para agregar.");
            return;
        }

        const valorNumerico = Number(ponderacionInput);
        if (
            ponderacionInput.trim() === "" ||
            Number.isNaN(valorNumerico) ||
            valorNumerico < 0 ||
            valorNumerico > 10
        ) {
            setErrorSelector(
                "La ponderación mínima debe ser un número entre 0 y 10."
            );
            return;
        }

        const comp = competencias.find(
            (c) => c.codigo === competenciaSeleccionada
        );
        if (!comp) {
            setErrorSelector("La competencia seleccionada no es válida.");
            return;
        }

        if (filas.some((f) => f.codigoCompetencia === comp.codigo)) {
            setErrorSelector(
                "Cada competencia puede existir una sola vez para cada puesto."
            );
            return;
        }

        setFilas((prev) => [
            ...prev,
            {
                codigoCompetencia: comp.codigo,
                nombreCompetencia: comp.nombre,
                tipo: comp.tipo,
                ponderacionMinima: String(valorNumerico),
            },
        ]);
        setCompetenciaSeleccionada("");
        setPonderacionInput("5");
    };

    const actualizarPonderacionFila = (codigoComp: string, valor: string) => {
        setFilas((prev) =>
            prev.map((fila) =>
                fila.codigoCompetencia === codigoComp
                    ? { ...fila, ponderacionMinima: valor }
                    : fila
            )
        );
    };

    const quitarCompetencia = (codigoComp: string) => {
        setFilas((prev) =>
            prev.filter((fila) => fila.codigoCompetencia !== codigoComp)
        );
    };

    const validarTodo = (): string[] => {
        const omisiones: string[] = [];

        if (!codigo.trim()) {
            omisiones.push("Falta completar el campo Código.");
        } else if (codigo.trim().length > 20) {
            omisiones.push("El Código no puede superar los 20 caracteres.");
        }

        if (!nombre.trim()) {
            omisiones.push("Falta completar el campo Nombre del Puesto.");
        } else if (nombre.trim().length > 100) {
            omisiones.push("El Nombre del Puesto no puede superar los 100 caracteres.");
        }

        if (!empresa.trim()) {
            omisiones.push("Falta completar el campo Empresa.");
        } else if (empresa.trim().length > 100) {
            omisiones.push("La Empresa no puede superar los 100 caracteres.");
        }

        if (!descripcion.trim()) {
            omisiones.push("Falta completar el campo Descripción.");
        }

        if (filas.length === 0) {
            omisiones.push(
                "Debe agregar al menos una competencia en Características del Puesto."
            );
        } else {
            filas.forEach((fila) => {
                const num = Number(fila.ponderacionMinima);
                if (
                    fila.ponderacionMinima.trim() === "" ||
                    Number.isNaN(num) ||
                    num < 0 ||
                    num > 10
                ) {
                    omisiones.push(
                        `La ponderación mínima de '${fila.nombreCompetencia}' debe estar entre 0 y 10.`
                    );
                }
            });
        }

        return omisiones;
    };

    const limpiarFormulario = () => {
        setCodigo("");
        setNombre("");
        setEmpresa("");
        setDescripcion("");
        setFilas([]);
        setCompetenciaSeleccionada("");
        setPonderacionInput("5");
        setErrorSelector(null);
        setErroresFormulario([]);
        setErrorBackend(null);
        setPuestoCreado(null);
    };

    const manejarSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setErroresFormulario([]);
        setErrorBackend(null);

        const omisiones = validarTodo();
        if (omisiones.length > 0) {
            setErroresFormulario(omisiones);
            return;
        }

        setGuardando(true);
        try {
            const creado = await darDeAltaPuesto({
                codigo: codigo.trim().toUpperCase(),
                nombre: nombre.trim().toUpperCase(),
                empresa: empresa.trim().toUpperCase(),
                descripcion: descripcion.trim().toUpperCase(),
                ponderaciones: filas.map((fila) => ({
                    codigoCompetencia: fila.codigoCompetencia,
                    ponderacionMinima: Number(fila.ponderacionMinima),
                })),
            });

            setPuestoCreado(creado);
            const listaActualizada = await listarPuestosActivos();
            setPuestos(listaActualizada);
        } catch (err) {
            setErrorBackend(
                extraerMensajeError(err, "No se pudo registrar el puesto.")
            );
        } finally {
            setGuardando(false);
        }
    };

    return (
        <div className="min-h-full bg-[#FFFFFF] text-[#020202] flex flex-col">
            <header className="w-full bg-[#1A365D] text-[#FFFFFF] shadow-sm">
                <div className="mx-auto max-w-6xl px-6 pt-4 pb-6">
                    <div className="flex items-start justify-between gap-4">
                        <div className="leading-tight">
                            <p className="text-[11px] font-normal text-white/70">
                                Consultora
                            </p>
                            <p className="text-sm font-semibold tracking-tight text-[#FFFFFF]">
                                Capit@l Humano
                            </p>
                        </div>
                        <span className="text-xs text-white/85">
                            CU 09 · Gestión de Puestos
                        </span>
                    </div>

                    <h1 className="mt-2 text-center text-2xl font-normal tracking-tight text-[#FFFFFF] sm:text-3xl">
                        Dar de Alta Puesto o Función
                    </h1>
                    <p className="mt-1 text-center text-xs text-white/80 sm:text-sm">
                        Definí los datos del puesto y las competencias requeridas con su
                        ponderación mínima (0 a 10)
                    </p>
                </div>
            </header>

            <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-6 py-8">
                {errorCarga && (
                    <Alerta
                        tipo="error"
                        titulo="Error al cargar el catálogo"
                        mensaje={errorCarga}
                    />
                )}

                {/* Confirmación CU 009 — Pasos 3 a 5 ("¿Desea cargar otro? SI / NO") */}
                {puestoCreado && (
                    <section className="rounded-lg border-2 border-emerald-500 bg-emerald-50 p-6 shadow-sm">
                        <p className="text-base font-semibold text-emerald-900">
                            El puesto {puestoCreado.nombre} se ha creado correctamente
                            ¿Desea cargar otro?
                        </p>
                        <p className="mt-1 text-xs text-emerald-800">
                            Código: <strong>{puestoCreado.codigo}</strong> · Empresa:{" "}
                            <strong>{puestoCreado.empresa}</strong> · Competencias
                            asignadas: <strong>{puestoCreado.ponderaciones.length}</strong>
                        </p>
                        <div className="mt-4 flex flex-wrap gap-3">
                            <button
                                type="button"
                                onClick={limpiarFormulario}
                                className="rounded-md bg-[#1A365D] px-6 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#142B4D]"
                            >
                                SI
                            </button>
                            <button
                                type="button"
                                onClick={() => router.push("/")}
                                className="rounded-md border border-slate-300 bg-white px-6 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-100"
                            >
                                NO
                            </button>
                        </div>
                    </section>
                )}

                {/* Formulario de Alta de Puesto (CU 009) */}
                <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="text-lg font-semibold text-[#1A365D]">
                        Datos del Puesto
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                        Todos los campos son obligatorios. Los datos literales se
                        registran en mayúsculas.
                    </p>

                    {/* Errores de validación / omisiones (sin tapar campos ni botones — Flujo 2.A) */}
                    {erroresFormulario.length > 0 && (
                        <Alerta
                            tipo="error"
                            titulo="Revise las siguientes omisiones o errores:"
                            mensaje="Complete todos los datos requeridos antes de aceptar."
                            detalles={erroresFormulario}
                            onCerrar={() => setErroresFormulario([])}
                            className="mt-4"
                        />
                    )}

                    {errorBackend && (
                        <Alerta
                            tipo="error"
                            titulo="No se pudo crear el puesto"
                            mensaje={errorBackend}
                            onCerrar={() => setErrorBackend(null)}
                            className="mt-4"
                        />
                    )}

                    {cargandoDatos ? (
                        <div className="py-10 text-center">
                            <Spinner mensaje="Cargando competencias disponibles..." />
                        </div>
                    ) : (
                        <form onSubmit={manejarSubmit} noValidate className="mt-5 space-y-6">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                <div>
                                    <label
                                        htmlFor="codigo"
                                        className="block text-sm font-medium text-slate-800"
                                    >
                                        Código <span className="text-red-600">*</span>
                                    </label>
                                    <input
                                        id="codigo"
                                        type="text"
                                        maxLength={20}
                                        value={codigo}
                                        onChange={(e) =>
                                            setCodigo(e.target.value.toUpperCase())
                                        }
                                        placeholder="Ej: PUE-QA-SR"
                                        disabled={guardando}
                                        className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm uppercase focus:border-[#1A365D] focus:outline-none focus:ring-2 focus:ring-[#1A365D]/20"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="nombre"
                                        className="block text-sm font-medium text-slate-800"
                                    >
                                        Nombre del Puesto{" "}
                                        <span className="text-red-600">*</span>
                                    </label>
                                    <input
                                        id="nombre"
                                        type="text"
                                        maxLength={100}
                                        value={nombre}
                                        onChange={(e) =>
                                            setNombre(e.target.value.toUpperCase())
                                        }
                                        placeholder="Ej: ANALISTA QA SENIOR"
                                        disabled={guardando}
                                        className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm uppercase focus:border-[#1A365D] focus:outline-none focus:ring-2 focus:ring-[#1A365D]/20"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="empresa"
                                        className="block text-sm font-medium text-slate-800"
                                    >
                                        Empresa <span className="text-red-600">*</span>
                                    </label>
                                    <input
                                        id="empresa"
                                        type="text"
                                        maxLength={100}
                                        value={empresa}
                                        onChange={(e) =>
                                            setEmpresa(e.target.value.toUpperCase())
                                        }
                                        placeholder="Ej: TECHSANTAFE S.A."
                                        disabled={guardando}
                                        className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm uppercase focus:border-[#1A365D] focus:outline-none focus:ring-2 focus:ring-[#1A365D]/20"
                                    />
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="descripcion"
                                    className="block text-sm font-medium text-slate-800"
                                >
                                    Descripción <span className="text-red-600">*</span>
                                </label>
                                <textarea
                                    id="descripcion"
                                    rows={3}
                                    value={descripcion}
                                    onChange={(e) =>
                                        setDescripcion(e.target.value.toUpperCase())
                                    }
                                    placeholder="RESPONSABILIDADES Y PERFIL BUSCADO PARA EL PUESTO..."
                                    disabled={guardando}
                                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm uppercase focus:border-[#1A365D] focus:outline-none focus:ring-2 focus:ring-[#1A365D]/20"
                                />
                            </div>

                            {/* Características del Puesto: competencias + ponderación mínima */}
                            <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
                                <h3 className="text-sm font-semibold text-[#1A365D]">
                                    Características del Puesto (Competencias y Ponderación
                                    Mínima 0–10)
                                </h3>
                                <p className="mt-0.5 text-xs text-slate-600">
                                    Cada competencia puede asignarse una sola vez al puesto.
                                </p>

                                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-12">
                                    <div className="sm:col-span-6">
                                        <label
                                            htmlFor="selectorCompetencia"
                                            className="block text-xs font-medium text-slate-700"
                                        >
                                            Competencia
                                        </label>
                                        <select
                                            id="selectorCompetencia"
                                            value={competenciaSeleccionada}
                                            onChange={(e) =>
                                                setCompetenciaSeleccionada(e.target.value)
                                            }
                                            disabled={
                                                guardando ||
                                                competenciasDisponibles.length === 0
                                            }
                                            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1A365D] focus:outline-none"
                                        >
                                            <option value="">
                                                {competenciasDisponibles.length === 0
                                                    ? "Todas las competencias ya fueron asignadas"
                                                    : "-- Seleccionar competencia --"}
                                            </option>
                                            {competenciasDisponibles.map((comp) => (
                                                <option
                                                    key={comp.codigo}
                                                    value={comp.codigo}
                                                >
                                                    {comp.codigo} — {comp.nombre} (
                                                    {comp.tipo})
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="sm:col-span-3">
                                        <label
                                            htmlFor="ponderacionInput"
                                            className="block text-xs font-medium text-slate-700"
                                        >
                                            Ponderación mínima (0–10)
                                        </label>
                                        <input
                                            id="ponderacionInput"
                                            type="number"
                                            min={0}
                                            max={10}
                                            step="0.5"
                                            value={ponderacionInput}
                                            onChange={(e) =>
                                                setPonderacionInput(e.target.value)
                                            }
                                            disabled={guardando}
                                            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1A365D] focus:outline-none"
                                        />
                                    </div>

                                    <div className="flex items-end sm:col-span-3">
                                        <button
                                            type="button"
                                            onClick={agregarCompetencia}
                                            disabled={
                                                guardando ||
                                                competenciasDisponibles.length === 0
                                            }
                                            className="w-full rounded-md border border-[#1A365D] bg-white px-4 py-2 text-sm font-semibold text-[#1A365D] transition hover:bg-[#1A365D] hover:text-white disabled:opacity-50"
                                        >
                                            + Agregar competencia
                                        </button>
                                    </div>
                                </div>

                                {errorSelector && (
                                    <p className="mt-2 text-xs font-medium text-red-700">
                                        {errorSelector}
                                    </p>
                                )}

                                {/* Tabla de competencias asignadas */}
                                {filas.length > 0 ? (
                                    <div className="mt-4 overflow-x-auto rounded border border-slate-200 bg-white">
                                        <table className="min-w-full divide-y divide-slate-200 text-left text-xs sm:text-sm">
                                            <thead className="bg-slate-100 text-slate-700">
                                                <tr>
                                                    <th className="px-3 py-2 font-semibold">
                                                        Código
                                                    </th>
                                                    <th className="px-3 py-2 font-semibold">
                                                        Competencia
                                                    </th>
                                                    <th className="px-3 py-2 font-semibold">
                                                        Tipo
                                                    </th>
                                                    <th className="px-3 py-2 font-semibold">
                                                        Ponderación mínima (0–10)
                                                    </th>
                                                    <th className="px-3 py-2 text-right font-semibold">
                                                        Acción
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-200">
                                                {filas.map((fila) => {
                                                    const num = Number(
                                                        fila.ponderacionMinima
                                                    );
                                                    const invalida =
                                                        fila.ponderacionMinima.trim() ===
                                                            "" ||
                                                        Number.isNaN(num) ||
                                                        num < 0 ||
                                                        num > 10;

                                                    return (
                                                        <tr key={fila.codigoCompetencia}>
                                                            <td className="px-3 py-2 font-mono font-semibold text-[#1A365D]">
                                                                {fila.codigoCompetencia}
                                                            </td>
                                                            <td className="px-3 py-2 font-medium text-slate-900">
                                                                {fila.nombreCompetencia}
                                                            </td>
                                                            <td className="px-3 py-2 text-slate-600">
                                                                {fila.tipo}
                                                            </td>
                                                            <td className="px-3 py-2">
                                                                <input
                                                                    type="number"
                                                                    min={0}
                                                                    max={10}
                                                                    step="0.5"
                                                                    value={
                                                                        fila.ponderacionMinima
                                                                    }
                                                                    onChange={(e) =>
                                                                        actualizarPonderacionFila(
                                                                            fila.codigoCompetencia,
                                                                            e.target.value
                                                                        )
                                                                    }
                                                                    disabled={guardando}
                                                                    className={`w-28 rounded border px-2 py-1 text-sm focus:outline-none ${
                                                                        invalida
                                                                            ? "border-red-500 bg-red-50 text-red-900"
                                                                            : "border-slate-300 bg-white"
                                                                    }`}
                                                                />
                                                            </td>
                                                            <td className="px-3 py-2 text-right">
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        quitarCompetencia(
                                                                            fila.codigoCompetencia
                                                                        )
                                                                    }
                                                                    disabled={guardando}
                                                                    className="rounded border border-red-300 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                                                                >
                                                                    Quitar
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <p className="mt-3 text-xs italic text-slate-500">
                                        Todavía no agregaste competencias al puesto.
                                    </p>
                                )}
                            </div>

                            {/* Botones Aceptar / Cancelar (CU 009 — Paso 1) */}
                            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => router.push("/")}
                                    disabled={guardando}
                                    className="rounded-md border border-slate-300 bg-white px-5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={guardando}
                                    className="inline-flex items-center gap-2 rounded-md bg-[#1A365D] px-6 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#142B4D] disabled:opacity-60"
                                >
                                    {guardando ? (
                                        <Spinner
                                            tamanio="sm"
                                            mensaje="Guardando..."
                                            className="text-white"
                                        />
                                    ) : (
                                        "Aceptar"
                                    )}
                                </button>
                            </div>
                        </form>
                    )}
                </section>

                {/* Listado de puestos existentes (soporte CU 08) */}
                <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="text-lg font-semibold text-[#1A365D]">
                        Puestos registrados ({puestos.length})
                    </h2>
                    {puestos.length === 0 ? (
                        <p className="mt-3 text-sm text-slate-500">
                            No hay puestos activos cargados todavía.
                        </p>
                    ) : (
                        <div className="mt-4 overflow-x-auto">
                            <table className="min-w-full divide-y divide-slate-200 text-left text-xs sm:text-sm">
                                <thead className="bg-slate-100 text-slate-700">
                                    <tr>
                                        <th className="px-3 py-2.5 font-semibold">Código</th>
                                        <th className="px-3 py-2.5 font-semibold">Nombre</th>
                                        <th className="px-3 py-2.5 font-semibold">Empresa</th>
                                        <th className="px-3 py-2.5 font-semibold">
                                            Competencias requeridas
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200">
                                    {puestos.map((puesto) => (
                                        <tr
                                            key={puesto.codigo}
                                            className="hover:bg-slate-50"
                                        >
                                            <td className="px-3 py-2 font-mono font-semibold text-[#1A365D]">
                                                {puesto.codigo}
                                            </td>
                                            <td className="px-3 py-2 font-medium text-slate-900">
                                                {puesto.nombre}
                                            </td>
                                            <td className="px-3 py-2 text-slate-700">
                                                {puesto.empresa}
                                            </td>
                                            <td className="px-3 py-2">
                                                <div className="flex flex-wrap gap-1.5">
                                                    {puesto.ponderaciones.map((pond) => (
                                                        <span
                                                            key={pond.codigoCompetencia}
                                                            className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
                                                        >
                                                            {pond.codigoCompetencia}:{" "}
                                                            <strong>
                                                                {pond.ponderacionMinima}
                                                            </strong>
                                                        </span>
                                                    ))}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
}
