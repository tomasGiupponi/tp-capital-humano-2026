"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
    Briefcase,
    CheckCircle2,
    Layers,
    Plus,
    Trash2,
} from "lucide-react";
import { Alerta } from "@/components/ui/Alerta";
import { PageHeader } from "@/components/ui/PageHeader";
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
        (comp) => !filas.some((f) => f.codigoCompetencia === comp.codigo)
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
            omisiones.push(
                "El Nombre del Puesto no puede superar los 100 caracteres."
            );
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

    // Next.js 16 Cache Components conserva estado al navegar (<Activity>):
    // limpiamos el formulario y el aviso de confirmación al salir de la pantalla.
    useEffect(() => {
        return () => {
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
    }, []);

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
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 flex flex-col gap-6">
            <PageHeader
                titulo="Dar de Alta Puesto o Función"
                subtitulo="Definí los datos del puesto y asigná las competencias requeridas con su ponderación mínima (0 a 10)"
                badge="CU 09"
            />

            {errorCarga && (
                <Alerta
                    tipo="error"
                    titulo="Error al cargar el catálogo"
                    mensaje={errorCarga}
                />
            )}

            {/* Confirmación CU 009 — Pasos 3 a 5 ("¿Desea cargar otro? SI / NO") */}
            {puestoCreado && (
                <section
                    role="status"
                    className="rounded-xl border border-emerald-200 bg-emerald-50/90 p-5 shadow-2xs"
                >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="flex items-start gap-3">
                            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                            <div>
                                <p className="text-sm font-semibold text-emerald-950 sm:text-base">
                                    El puesto {puestoCreado.nombre} se ha creado
                                    correctamente ¿Desea cargar otro?
                                </p>
                                <p className="mt-1 text-xs text-emerald-800">
                                    Código:{" "}
                                    <span className="font-mono font-semibold">
                                        {puestoCreado.codigo}
                                    </span>{" "}
                                    · Empresa:{" "}
                                    <span className="font-semibold">
                                        {puestoCreado.empresa}
                                    </span>{" "}
                                    · Competencias asignadas:{" "}
                                    <span className="font-semibold">
                                        {puestoCreado.ponderaciones.length}
                                    </span>
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2.5">
                            <button
                                type="button"
                                onClick={limpiarFormulario}
                                className="cursor-pointer rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
                            >
                                SI
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    limpiarFormulario();
                                    router.push("/");
                                }}
                                className="cursor-pointer rounded-lg border border-slate-200 bg-white px-5 py-2 text-sm font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
                            >
                                NO
                            </button>
                        </div>
                    </div>
                </section>
            )}

            {/* Formulario de Alta de Puesto (CU 009) */}
            <section
                aria-label="Formulario de alta de puesto"
                className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6"
            >
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Briefcase className="h-4 w-4 text-indigo-600" />
                    <span>Datos del Puesto</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                    Todos los campos son obligatorios. Los datos literales se registran
                    en mayúsculas.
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
                                    className="mb-1.5 block text-xs font-medium text-slate-700"
                                >
                                    Código <span className="text-rose-600">*</span>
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
                                    className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm uppercase text-slate-900 placeholder:font-sans placeholder:normal-case placeholder:text-slate-400 shadow-2xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="nombre"
                                    className="mb-1.5 block text-xs font-medium text-slate-700"
                                >
                                    Nombre del Puesto{" "}
                                    <span className="text-rose-600">*</span>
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
                                    className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm uppercase text-slate-900 placeholder:normal-case placeholder:text-slate-400 shadow-2xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="empresa"
                                    className="mb-1.5 block text-xs font-medium text-slate-700"
                                >
                                    Empresa <span className="text-rose-600">*</span>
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
                                    className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm uppercase text-slate-900 placeholder:normal-case placeholder:text-slate-400 shadow-2xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
                                />
                            </div>
                        </div>

                        <div>
                            <label
                                htmlFor="descripcion"
                                className="mb-1.5 block text-xs font-medium text-slate-700"
                            >
                                Descripción <span className="text-rose-600">*</span>
                            </label>
                            <textarea
                                id="descripcion"
                                rows={3}
                                value={descripcion}
                                onChange={(e) =>
                                    setDescripcion(e.target.value.toUpperCase())
                                }
                                placeholder="Responsabilidades y perfil buscado para el puesto..."
                                disabled={guardando}
                                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm uppercase text-slate-900 placeholder:normal-case placeholder:text-slate-400 shadow-2xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
                            />
                        </div>

                        {/* Características del Puesto: competencias + ponderación mínima */}
                        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 sm:p-5">
                            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                                <Layers className="h-4 w-4 text-indigo-600" />
                                <span>
                                    Características del Puesto (Competencias y Ponderación
                                    Mínima 0–10)
                                </span>
                            </div>
                            <p className="mt-1 text-xs text-slate-500">
                                Cada competencia puede asignarse una sola vez al puesto.
                            </p>

                            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
                                <div className="sm:col-span-6">
                                    <label
                                        htmlFor="selectorCompetencia"
                                        className="mb-1.5 block text-xs font-medium text-slate-700"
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
                                        className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-2xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-100"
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
                                                {comp.codigo} — {comp.nombre} ({comp.tipo}
                                                )
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="sm:col-span-3">
                                    <label
                                        htmlFor="ponderacionInput"
                                        className="mb-1.5 block text-xs font-medium text-slate-700"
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
                                        className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 shadow-2xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
                                        className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 shadow-2xs transition hover:bg-indigo-100 disabled:opacity-50"
                                    >
                                        <Plus className="h-4 w-4" />
                                        Agregar
                                    </button>
                                </div>
                            </div>

                            {errorSelector && (
                                <p className="mt-2.5 text-xs font-medium text-rose-700">
                                    {errorSelector}
                                </p>
                            )}

                            {/* Tabla de competencias asignadas */}
                            {filas.length > 0 ? (
                                <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200/90 bg-white">
                                    <table className="min-w-full divide-y divide-slate-100 text-left text-xs sm:text-sm">
                                        <thead className="bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                            <tr>
                                                <th className="px-4 py-2.5">Código</th>
                                                <th className="px-4 py-2.5">
                                                    Competencia
                                                </th>
                                                <th className="px-4 py-2.5">Tipo</th>
                                                <th className="px-4 py-2.5">
                                                    Ponderación mínima (0–10)
                                                </th>
                                                <th className="px-4 py-2.5 text-right">
                                                    Acción
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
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
                                                    <tr
                                                        key={fila.codigoCompetencia}
                                                        className="hover:bg-slate-50/60"
                                                    >
                                                        <td className="px-4 py-3">
                                                            <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200/70">
                                                                {fila.codigoCompetencia}
                                                            </span>
                                                        </td>
                                                        <td className="px-4 py-3 font-medium text-slate-900">
                                                            {fila.nombreCompetencia}
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                                                                {fila.tipo}
                                                            </span>
                                                        </td>
                                                        <td className="px-4 py-3">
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
                                                                className={`w-28 rounded-lg border px-2.5 py-1.5 font-mono text-sm focus:outline-none focus:ring-2 ${
                                                                    invalida
                                                                        ? "border-rose-400 bg-rose-50 text-rose-900 focus:ring-rose-500/20"
                                                                        : "border-slate-200 bg-white text-slate-900 focus:border-indigo-500 focus:ring-indigo-500/20"
                                                                }`}
                                                            />
                                                        </td>
                                                        <td className="px-4 py-3 text-right">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    quitarCompetencia(
                                                                        fila.codigoCompetencia
                                                                    )
                                                                }
                                                                disabled={guardando}
                                                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
                                                            >
                                                                <Trash2 className="h-3.5 w-3.5" />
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
                                <p className="mt-4 rounded-lg border border-dashed border-slate-200 bg-white/70 px-4 py-3 text-center text-xs text-slate-500">
                                    Todavía no agregaste competencias al puesto.
                                </p>
                            )}
                        </div>

                        {/* Botones Aceptar / Cancelar (CU 009 — Paso 1) */}
                        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                            <button
                                type="button"
                                onClick={() => {
                                    limpiarFormulario();
                                    router.push("/");
                                }}
                                disabled={guardando}
                                className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
                            >
                                Cancelar
                            </button>
                            <button
                                type="submit"
                                disabled={guardando}
                                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-2xs transition hover:bg-indigo-700 disabled:opacity-60"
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
            <section
                aria-label="Puestos registrados"
                className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs"
            >
                <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4">
                    <h2 className="flex items-center gap-2 text-[15px] font-semibold text-slate-900">
                        <Briefcase className="h-4 w-4 text-indigo-600" />
                        <span>Puestos Registrados</span>
                        <span className="font-normal text-slate-500">
                            ({puestos.length})
                        </span>
                    </h2>
                </div>

                {puestos.length === 0 ? (
                    <div className="py-10 text-center text-sm text-slate-500">
                        No hay puestos activos cargados todavía.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-100 text-left text-xs sm:text-sm">
                            <thead className="bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                <tr>
                                    <th className="px-5 py-3">Código</th>
                                    <th className="px-4 py-3">Nombre</th>
                                    <th className="px-4 py-3">Empresa</th>
                                    <th className="px-5 py-3">
                                        Competencias requeridas
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {puestos.map((puesto) => (
                                    <tr
                                        key={puesto.codigo}
                                        className="transition-colors hover:bg-slate-50/60"
                                    >
                                        <td className="px-5 py-3.5">
                                            <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200/70">
                                                {puesto.codigo}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3.5 font-semibold text-slate-900">
                                            {puesto.nombre}
                                        </td>
                                        <td className="px-4 py-3.5 text-slate-600">
                                            {puesto.empresa}
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <div className="flex flex-wrap gap-1.5">
                                                {puesto.ponderaciones.map((pond) => (
                                                    <span
                                                        key={pond.codigoCompetencia}
                                                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50/80 px-2.5 py-0.5 text-xs text-slate-700"
                                                    >
                                                        <span className="font-mono text-[11px] font-semibold text-indigo-700">
                                                            {pond.codigoCompetencia}
                                                        </span>
                                                        <span className="text-slate-400">
                                                            ·
                                                        </span>
                                                        <span className="font-semibold text-slate-900">
                                                            {pond.ponderacionMinima}
                                                        </span>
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
    );
}
