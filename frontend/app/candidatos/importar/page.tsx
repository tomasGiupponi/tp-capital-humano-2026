"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
    CheckCircle2,
    Download,
    FileSpreadsheet,
    Search,
    SlidersHorizontal,
    Upload,
    UserCheck,
    UserMinus,
    UserPlus,
    Users,
    X,
} from "lucide-react";
import { Alerta } from "@/components/ui/Alerta";
import { PageHeader } from "@/components/ui/PageHeader";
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

    const limpiarEstadoImportacion = useCallback(() => {
        setArchivo(null);
        setResultado(null);
        setErrorImportacion(null);
        setProgreso(0);
        if (inputArchivoRef.current) {
            inputArchivoRef.current.value = "";
        }
    }, []);

    // Next.js 16 Cache Components conserva estado en memoria al navegar (<Activity>):
    // limpiamos el resumen y archivo seleccionado al salir de la pantalla.
    useEffect(() => {
        const inputEl = inputArchivoRef.current;
        return () => {
            setArchivo(null);
            setResultado(null);
            setErrorImportacion(null);
            setProgreso(0);
            if (inputEl) {
                inputEl.value = "";
            }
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
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 flex flex-col gap-6">
            <PageHeader
                titulo="Importar Candidatos"
                subtitulo="Cargá el archivo CSV delimitado por punto y coma (;) para dar de alta, actualizar o dar de baja lógica candidatos"
                badge="CU 06"
                acciones={
                    <button
                        type="button"
                        onClick={descargarEjemploCSV}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-2xs transition hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700"
                    >
                        <Download className="h-4 w-4" />
                        Descargar CSV de ejemplo
                    </button>
                }
            />

            {/* Tarjeta 1: Carga de CSV */}
            <section
                aria-label="Carga de archivo CSV"
                className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6"
            >
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                            <FileSpreadsheet className="h-4 w-4 text-indigo-600" />
                            <span>Archivo de importación (.csv)</span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-500">
                            Columnas requeridas (separadas por{" "}
                            <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-700">
                                ;
                            </code>
                            ):{" "}
                            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-700">
                                Nro candidato;Apellido;Nombre;Nro documento;Tipo
                                documento;Fecha de nacimiento;Género;Nacionalidad;Email;Escolaridad;Eliminado
                            </code>
                        </p>
                    </div>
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
                    className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-9 text-center transition ${
                        arrastrando
                            ? "border-indigo-500 bg-indigo-50/70"
                            : "border-slate-200 bg-slate-50/70 hover:border-indigo-400 hover:bg-indigo-50/30"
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
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
                        <Upload className="h-5 w-5" />
                    </span>
                    <p className="mt-3 text-sm font-semibold text-slate-800">
                        Arrastrá un archivo{" "}
                        <code className="font-mono text-indigo-700">.csv</code> acá o
                        hacé clic para seleccionarlo
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                        Codificación UTF-8 · Fechas{" "}
                        <code className="font-mono">aaaa-mm-dd</code> ·{" "}
                        <code className="font-mono">Eliminado</code>:{" "}
                        <code className="font-mono">True</code> /{" "}
                        <code className="font-mono">False</code>
                    </p>
                </div>

                {/* Vista previa del archivo seleccionado */}
                {archivo && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200/80 bg-indigo-50/50 px-4 py-3 text-sm">
                        <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-indigo-600 ring-1 ring-indigo-200/80">
                                <FileSpreadsheet className="h-4 w-4" />
                            </span>
                            <div>
                                <p className="font-semibold text-slate-900">
                                    {archivo.name}
                                </p>
                                <p className="text-xs text-slate-500">
                                    Tamaño: {formatearTamanio(archivo.size)}
                                </p>
                            </div>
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
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-50"
                        >
                            <X className="h-3.5 w-3.5" />
                            Quitar
                        </button>
                    </div>
                )}

                {/* Barra de progreso (Requerimiento Especial CU 006) */}
                {importando && (
                    <div className="mt-4 space-y-2 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
                        <div className="flex items-center justify-between text-xs text-indigo-700">
                            <Spinner
                                tamanio="sm"
                                mensaje="Procesando e importando candidatos..."
                            />
                            <span className="font-mono font-semibold">{progreso}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-indigo-100">
                            <div
                                className="h-full rounded-full bg-indigo-600 transition-all duration-200"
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
                <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                    <button
                        type="button"
                        onClick={() => {
                            limpiarEstadoImportacion();
                            router.push("/");
                        }}
                        disabled={importando}
                        className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
                    >
                        Cancelar
                    </button>
                    <button
                        type="button"
                        onClick={manejarImportar}
                        disabled={importando || !archivo}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-2xs transition hover:bg-indigo-700 disabled:opacity-50"
                    >
                        <Upload className="h-4 w-4" />
                        {importando ? "Importando..." : "Importar"}
                    </button>
                </div>

                {/* Métricas resultantes (CU 006 — Paso 4) */}
                {resultado && (
                    <div className="mt-6 space-y-4 border-t border-slate-100 pt-5">
                        <Alerta
                            tipo="exito"
                            titulo="Importación realizada con éxito"
                            mensaje="Se procesó el archivo CSV y se actualizó el padrón de candidatos en la base de datos."
                        />

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-4">
                                <div className="flex items-center justify-between text-emerald-700">
                                    <span className="text-xs font-semibold uppercase tracking-wider">
                                        Creados
                                    </span>
                                    <UserPlus className="h-4 w-4" />
                                </div>
                                <p className="mt-2 font-mono text-3xl font-bold text-emerald-900">
                                    {resultado.creados}
                                </p>
                            </div>

                            <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/70 p-4">
                                <div className="flex items-center justify-between text-indigo-700">
                                    <span className="text-xs font-semibold uppercase tracking-wider">
                                        Actualizados
                                    </span>
                                    <UserCheck className="h-4 w-4" />
                                </div>
                                <p className="mt-2 font-mono text-3xl font-bold text-indigo-900">
                                    {resultado.actualizados}
                                </p>
                            </div>

                            <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-4">
                                <div className="flex items-center justify-between text-amber-700">
                                    <span className="text-xs font-semibold uppercase tracking-wider">
                                        Eliminados
                                    </span>
                                    <UserMinus className="h-4 w-4" />
                                </div>
                                <p className="mt-2 font-mono text-3xl font-bold text-amber-900">
                                    {resultado.eliminados}
                                </p>
                            </div>
                        </div>

                        <div className="flex justify-end">
                            <button
                                type="button"
                                onClick={() => {
                                    limpiarEstadoImportacion();
                                    router.push("/");
                                }}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
                            >
                                <CheckCircle2 className="h-4 w-4" />
                                Aceptar y volver al dashboard
                            </button>
                        </div>
                    </div>
                )}
            </section>

            {/* Tarjeta 2: Filtros de candidatos */}
            <section
                aria-label="Filtros de candidatos"
                className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs"
            >
                <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <SlidersHorizontal className="h-4 w-4 text-slate-500" />
                    <span>Filtrar Padrón de Candidatos</span>
                </div>

                <form
                    onSubmit={manejarBuscar}
                    className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end"
                >
                    <div>
                        <label
                            htmlFor="filtro-apellido"
                            className="mb-1.5 block text-xs font-medium text-slate-700"
                        >
                            Apellido
                        </label>
                        <input
                            id="filtro-apellido"
                            type="text"
                            value={filtroApellido}
                            onChange={(e) => setFiltroApellido(e.target.value)}
                            placeholder="Buscar por apellido..."
                            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="filtro-nombre"
                            className="mb-1.5 block text-xs font-medium text-slate-700"
                        >
                            Nombre
                        </label>
                        <input
                            id="filtro-nombre"
                            type="text"
                            value={filtroNombre}
                            onChange={(e) => setFiltroNombre(e.target.value)}
                            placeholder="Buscar por nombre..."
                            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="filtro-nro"
                            className="mb-1.5 block text-xs font-medium text-slate-700"
                        >
                            Nro de candidato
                        </label>
                        <input
                            id="filtro-nro"
                            type="number"
                            min={1}
                            value={filtroNro}
                            onChange={(e) => setFiltroNro(e.target.value)}
                            placeholder="Ej: 1001"
                            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 shadow-2xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        />
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={manejarLimpiarFiltros}
                            disabled={cargandoLista}
                            className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-60"
                        >
                            Limpiar
                        </button>
                        <button
                            type="submit"
                            disabled={cargandoLista}
                            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-2xs transition hover:bg-indigo-700 disabled:opacity-60"
                        >
                            <Search className="h-4 w-4" />
                            Buscar
                        </button>
                    </div>
                </form>
            </section>

            {/* Tarjeta 3: Tabla actualizada de candidatos activos */}
            <section
                aria-label="Listado de candidatos activos"
                className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs"
            >
                <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4">
                    <h2 className="flex items-center gap-2 text-[15px] font-semibold text-slate-900">
                        <Users className="h-4 w-4 text-indigo-600" />
                        <span>Candidatos Activos</span>
                        {!cargandoLista && !errorLista && (
                            <span className="font-normal text-slate-500">
                                ({candidatos.length})
                            </span>
                        )}
                    </h2>
                </div>

                {errorLista && (
                    <div className="p-5">
                        <Alerta tipo="error" mensaje={errorLista} />
                    </div>
                )}

                {cargandoLista ? (
                    <div className="py-12 text-center">
                        <Spinner mensaje="Cargando candidatos..." />
                    </div>
                ) : candidatos.length === 0 ? (
                    <div className="py-12 text-center text-sm text-slate-500">
                        No se encontraron candidatos activos con los filtros aplicados.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-100 text-left text-xs sm:text-sm">
                            <thead className="bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                <tr>
                                    <th className="px-5 py-3">Nro</th>
                                    <th className="px-4 py-3">Apellido y Nombre</th>
                                    <th className="px-4 py-3">Documento</th>
                                    <th className="px-4 py-3">Nacimiento</th>
                                    <th className="px-4 py-3">Email</th>
                                    <th className="px-5 py-3">Escolaridad</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {candidatos.map((c) => (
                                    <tr
                                        key={c.nroCandidato}
                                        className="transition-colors hover:bg-slate-50/60"
                                    >
                                        <td className="px-5 py-3.5">
                                            <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200/70">
                                                #{c.nroCandidato}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3.5 font-semibold text-slate-900">
                                            {c.apellido}, {c.nombre}
                                        </td>
                                        <td className="px-4 py-3.5 font-mono text-xs text-slate-700">
                                            {c.tipoDocumento} {c.nroDocumento}
                                        </td>
                                        <td className="px-4 py-3.5 text-slate-600">
                                            {c.fechaNacimiento}
                                        </td>
                                        <td className="px-4 py-3.5 text-slate-600">
                                            {c.email}
                                        </td>
                                        <td className="px-5 py-3.5 text-slate-600">
                                            {c.escolaridad}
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
