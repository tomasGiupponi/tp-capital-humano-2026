"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Alerta } from "@/components/ui/Alerta";
import { Spinner } from "@/components/ui/Spinner";
import {
    importarCandidatosCSV,
    listarCandidatos,
} from "@/features/candidatos/services/candidatoService";
import type {
    CandidatoItem,
    RegistroImportacion,
} from "@/features/candidatos/types/candidato";
import { extraerMensajeError } from "@/lib/api";

const CSV_EJEMPLO = [
    "Nro candidato;Apellido;Nombre;Nro documento;Tipo documento;Fecha de nacimiento;Género;Nacionalidad;Email;Escolaridad;Eliminado",
    "2001;Peralta;Julián;44112233;DNI;2002-05-14;H;Argentina;jperalta@mail.com;Universitario en curso;False",
    "1001;Gervasio;Lucas;44761951;DNI;2003-03-01;H;Argentina;lgervasio.actualizado@mail.com;Universitario completo;False",
    "1012;Mendoza;Lucía;29888777;LC;1997-01-25;M;Argentina;lmendoza@mail.com;Universitario completo;True",
].join("\n");

function formatearTamanio(bytes: number): string {
    if (bytes < 1024) {
        return `${bytes} B`;
    }
    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ImportarCandidatosPage() {
    const router = useRouter();
    const inputArchivoRef = useRef<HTMLInputElement | null>(null);

    const [archivo, setArchivo] = useState<File | null>(null);
    const [arrastrando, setArrastrando] = useState(false);
    const [importando, setImportando] = useState(false);
    const [progreso, setProgreso] = useState(0);
    const [resultado, setResultado] = useState<RegistroImportacion | null>(null);
    const [errorImportacion, setErrorImportacion] = useState<string | null>(null);

    // Listado y filtros de candidatos
    const [candidatos, setCandidatos] = useState<CandidatoItem[]>([]);
    const [cargandoLista, setCargandoLista] = useState(true);
    const [errorLista, setErrorLista] = useState<string | null>(null);
    const [filtroApellido, setFiltroApellido] = useState("");
    const [filtroNombre, setFiltroNombre] = useState("");
    const [filtroNro, setFiltroNro] = useState("");

    const cargarCandidatos = useCallback(
        async (apellido = "", nombre = "", nro = "") => {
            setCargandoLista(true);
            setErrorLista(null);
            try {
                const nroNumerico = nro.trim() ? Number(nro.trim()) : undefined;
                const lista = await listarCandidatos({
                    apellido,
                    nombre,
                    nroCandidato:
                        nroNumerico !== undefined && !Number.isNaN(nroNumerico)
                            ? nroNumerico
                            : undefined,
                });
                setCandidatos(lista);
            } catch (err) {
                setErrorLista(
                    extraerMensajeError(err, "No se pudo cargar la lista de candidatos.")
                );
            } finally {
                setCargandoLista(false);
            }
        },
        []
    );

    useEffect(() => {
        let activo = true;
        listarCandidatos()
            .then((lista) => {
                if (activo) {
                    setCandidatos(lista);
                }
            })
            .catch((err) => {
                if (activo) {
                    setErrorLista(
                        extraerMensajeError(
                            err,
                            "No se pudo cargar la lista de candidatos."
                        )
                    );
                }
            })
            .finally(() => {
                if (activo) {
                    setCargandoLista(false);
                }
            });
        return () => {
            activo = false;
        };
    }, []);

    const seleccionarArchivo = (file: File | null) => {
        setErrorImportacion(null);
        setResultado(null);

        if (!file) {
            setArchivo(null);
            return;
        }

        if (!file.name.toLowerCase().endsWith(".csv")) {
            setArchivo(null);
            setErrorImportacion(
                "El archivo seleccionado debe tener extensión .csv (delimitado por ';')."
            );
            return;
        }

        setArchivo(file);
    };

    const manejarDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setArrastrando(false);
        const file = e.dataTransfer.files?.[0] ?? null;
        seleccionarArchivo(file);
    };

    const manejarImportar = async () => {
        if (!archivo) {
            setErrorImportacion("Seleccioná un archivo .csv antes de importar.");
            return;
        }

        setErrorImportacion(null);
        setResultado(null);
        setImportando(true);
        setProgreso(20);

        // Barra de estado de avance mientras dura la importación (CU 006)
        const timer = window.setInterval(() => {
            setProgreso((prev) => (prev < 85 ? prev + 15 : prev));
        }, 180);

        try {
            const res = await importarCandidatosCSV(archivo);
            setProgreso(100);
            setResultado(res);
            await cargarCandidatos(filtroApellido, filtroNombre, filtroNro);
        } catch (err) {
            setErrorImportacion(
                extraerMensajeError(err, "Error al importar el archivo CSV.")
            );
            setProgreso(0);
        } finally {
            window.clearInterval(timer);
            setImportando(false);
        }
    };

    const descargarEjemploCSV = () => {
        const blob = new Blob([CSV_EJEMPLO], {
            type: "text/csv;charset=utf-8;",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "ejemplo_candidatos_cu06.csv";
        a.click();
        URL.revokeObjectURL(url);
    };

    const manejarBuscar = (e: React.FormEvent) => {
        e.preventDefault();
        void cargarCandidatos(filtroApellido, filtroNombre, filtroNro);
    };

    const manejarLimpiarFiltros = () => {
        setFiltroApellido("");
        setFiltroNombre("");
        setFiltroNro("");
        void cargarCandidatos("", "", "");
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
                            CU 06 · Integración CSV
                        </span>
                    </div>

                    <h1 className="mt-2 text-center text-2xl font-normal tracking-tight text-[#FFFFFF] sm:text-3xl">
                        Importar Candidatos desde CSV
                    </h1>
                    <p className="mt-1 text-center text-xs text-white/80 sm:text-sm">
                        Cargá el archivo delimitado por punto y coma (;) para dar de alta,
                        actualizar o dar de baja candidatos
                    </p>
                </div>
            </header>

            <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-6 py-8">
                {/* Sección 1: Carga de CSV */}
                <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-lg font-semibold text-[#1A365D]">
                                Seleccionar archivo CSV
                            </h2>
                            <p className="text-xs text-slate-600">
                                Columnas esperadas (separadas por <code>;</code>):{" "}
                                <code>
                                    Nro candidato;Apellido;Nombre;Nro documento;Tipo
                                    documento;Fecha de nacimiento;Género;Nacionalidad;Email;Escolaridad;Eliminado
                                </code>
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={descargarEjemploCSV}
                            className="rounded-md border border-[#1A365D] px-3 py-1.5 text-xs font-semibold text-[#1A365D] transition hover:bg-[#1A365D]/5"
                        >
                            Descargar CSV de ejemplo
                        </button>
                    </div>

                    {/* Dropzone */}
                    <div
                        onDragOver={(e) => {
                            e.preventDefault();
                            setArrastrando(true);
                        }}
                        onDragLeave={() => setArrastrando(false)}
                        onDrop={manejarDrop}
                        onClick={() => inputArchivoRef.current?.click()}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                inputArchivoRef.current?.click();
                            }
                        }}
                        className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-8 text-center transition ${
                            arrastrando
                                ? "border-[#1A365D] bg-[#1A365D]/5"
                                : "border-slate-300 bg-slate-50 hover:border-[#1A365D]/60"
                        }`}
                    >
                        <input
                            ref={inputArchivoRef}
                            type="file"
                            accept=".csv,text/csv"
                            className="hidden"
                            onChange={(e) =>
                                seleccionarArchivo(e.target.files?.[0] ?? null)
                            }
                            disabled={importando}
                        />
                        <p className="text-sm font-medium text-slate-800">
                            Arrastrá un archivo <code>.csv</code> acá o hacé clic para
                            seleccionarlo
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                            Codificación UTF-8 · Fechas en formato <code>aaaa-mm-dd</code>{" "}
                            · <code>Eliminado</code>: <code>True</code> /{" "}
                            <code>False</code>
                        </p>
                    </div>

                    {/* Vista previa del archivo seleccionado */}
                    {archivo && (
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
                            <div>
                                <p className="font-semibold text-slate-900">
                                    {archivo.name}
                                </p>
                                <p className="text-xs text-slate-500">
                                    Tamaño: {formatearTamanio(archivo.size)}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    seleccionarArchivo(null);
                                    if (inputArchivoRef.current) {
                                        inputArchivoRef.current.value = "";
                                    }
                                }}
                                disabled={importando}
                                className="rounded border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                            >
                                Quitar archivo
                            </button>
                        </div>
                    )}

                    {/* Barra de progreso (Requerimiento Especial CU 006) */}
                    {importando && (
                        <div className="mt-4 space-y-2">
                            <div className="flex items-center justify-between text-xs text-[#1A365D]">
                                <Spinner
                                    tamanio="sm"
                                    mensaje="Procesando e importando candidatos..."
                                />
                                <span className="font-semibold">{progreso}%</span>
                            </div>
                            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                                <div
                                    className="h-full rounded-full bg-[#1A365D] transition-all duration-200"
                                    style={{ width: `${progreso}%` }}
                                />
                            </div>
                        </div>
                    )}

                    {errorImportacion && (
                        <Alerta
                            tipo="error"
                            titulo="No se pudo completar la importación"
                            mensaje={errorImportacion}
                            onCerrar={() => setErrorImportacion(null)}
                            className="mt-4"
                        />
                    )}

                    {/* Acciones */}
                    <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
                        <button
                            type="button"
                            onClick={() => router.push("/")}
                            disabled={importando}
                            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                        >
                            Cancelar
                        </button>
                        <button
                            type="button"
                            onClick={manejarImportar}
                            disabled={importando || !archivo}
                            className="rounded-md bg-[#1A365D] px-6 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#142B4D] disabled:opacity-50"
                        >
                            {importando ? "Importando..." : "Importar"}
                        </button>
                    </div>

                    {/* Métricas resultantes (CU 006 — Paso 4) */}
                    {resultado && (
                        <div className="mt-6 space-y-4 border-t border-slate-200 pt-5">
                            <Alerta
                                tipo="exito"
                                titulo="Importación realizada con éxito"
                                mensaje="Se procesó el archivo CSV y se actualizó el padrón de candidatos."
                            />

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-center">
                                    <p className="text-xs font-medium uppercase tracking-wide text-emerald-800">
                                        Candidatos creados
                                    </p>
                                    <p className="mt-1 text-3xl font-bold text-emerald-900">
                                        {resultado.creados}
                                    </p>
                                </div>
                                <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-center">
                                    <p className="text-xs font-medium uppercase tracking-wide text-blue-800">
                                        Candidatos actualizados
                                    </p>
                                    <p className="mt-1 text-3xl font-bold text-blue-900">
                                        {resultado.actualizados}
                                    </p>
                                </div>
                                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-center">
                                    <p className="text-xs font-medium uppercase tracking-wide text-amber-800">
                                        Candidatos eliminados
                                    </p>
                                    <p className="mt-1 text-3xl font-bold text-amber-900">
                                        {resultado.eliminados}
                                    </p>
                                </div>
                            </div>

                            <div className="flex justify-end">
                                <button
                                    type="button"
                                    onClick={() => router.push("/")}
                                    className="rounded-md bg-[#1A365D] px-5 py-2 text-sm font-semibold text-white hover:bg-[#142B4D]"
                                >
                                    Aceptar y volver al menú
                                </button>
                            </div>
                        </div>
                    )}
                </section>

                {/* Sección 2: Tabla actualizada de candidatos activos */}
                <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-lg font-semibold text-[#1A365D]">
                            Candidatos activos ({candidatos.length})
                        </h2>
                    </div>

                    <form
                        onSubmit={manejarBuscar}
                        className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4"
                    >
                        <input
                            type="text"
                            value={filtroApellido}
                            onChange={(e) => setFiltroApellido(e.target.value)}
                            placeholder="Filtrar por apellido"
                            className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#1A365D] focus:outline-none"
                        />
                        <input
                            type="text"
                            value={filtroNombre}
                            onChange={(e) => setFiltroNombre(e.target.value)}
                            placeholder="Filtrar por nombre"
                            className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#1A365D] focus:outline-none"
                        />
                        <input
                            type="number"
                            min={1}
                            value={filtroNro}
                            onChange={(e) => setFiltroNro(e.target.value)}
                            placeholder="Nro candidato"
                            className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#1A365D] focus:outline-none"
                        />
                        <div className="flex gap-2">
                            <button
                                type="submit"
                                className="flex-1 rounded-md bg-[#1A365D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#142B4D]"
                            >
                                Buscar
                            </button>
                            <button
                                type="button"
                                onClick={manejarLimpiarFiltros}
                                className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                            >
                                Limpiar
                            </button>
                        </div>
                    </form>

                    {errorLista && (
                        <Alerta
                            tipo="error"
                            mensaje={errorLista}
                            className="mt-4"
                        />
                    )}

                    <div className="mt-4 overflow-x-auto">
                        {cargandoLista ? (
                            <div className="py-8 text-center">
                                <Spinner mensaje="Cargando candidatos..." />
                            </div>
                        ) : candidatos.length === 0 ? (
                            <p className="py-8 text-center text-sm text-slate-500">
                                No se encontraron candidatos activos con los filtros
                                aplicados.
                            </p>
                        ) : (
                            <table className="min-w-full divide-y divide-slate-200 text-left text-xs sm:text-sm">
                                <thead className="bg-slate-100 text-slate-700">
                                    <tr>
                                        <th className="px-3 py-2.5 font-semibold">Nro</th>
                                        <th className="px-3 py-2.5 font-semibold">
                                            Apellido y Nombre
                                        </th>
                                        <th className="px-3 py-2.5 font-semibold">
                                            Documento
                                        </th>
                                        <th className="px-3 py-2.5 font-semibold">
                                            Nacimiento
                                        </th>
                                        <th className="px-3 py-2.5 font-semibold">
                                            Email
                                        </th>
                                        <th className="px-3 py-2.5 font-semibold">
                                            Escolaridad
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200">
                                    {candidatos.map((c) => (
                                        <tr
                                            key={c.nroCandidato}
                                            className="hover:bg-slate-50"
                                        >
                                            <td className="px-3 py-2 font-mono font-semibold text-[#1A365D]">
                                                {c.nroCandidato}
                                            </td>
                                            <td className="px-3 py-2 font-medium text-slate-900">
                                                {c.apellido}, {c.nombre}
                                            </td>
                                            <td className="px-3 py-2 text-slate-700">
                                                {c.tipoDocumento} {c.nroDocumento}
                                            </td>
                                            <td className="px-3 py-2 text-slate-600">
                                                {c.fechaNacimiento}
                                            </td>
                                            <td className="px-3 py-2 text-slate-600">
                                                {c.email}
                                            </td>
                                            <td className="px-3 py-2 text-slate-600">
                                                {c.escolaridad}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                </section>
            </main>
        </div>
    );
}
