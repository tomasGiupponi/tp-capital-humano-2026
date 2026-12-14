"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, GraduationCap, KeyRound, ShieldCheck } from "lucide-react";
import { Alerta } from "@/components/ui/Alerta";
import { Spinner } from "@/components/ui/Spinner";
import { autenticarUsuario } from "@/features/auth/services/authService";
import type { TipoAcceso, TipoDocumento } from "@/features/auth/types/auth";
import { extraerMensajeError } from "@/lib/api";
import { cerrarSesion, guardarSesion, useSesion } from "@/lib/sesion";

const TIPOS_DOCUMENTO: { valor: TipoDocumento; etiqueta: string }[] = [
    { valor: "DNI", etiqueta: "DNI — Documento Nacional de Identidad" },
    { valor: "LE", etiqueta: "LE — Libreta de Enrolamiento" },
    { valor: "LC", etiqueta: "LC — Libreta Cívica" },
    { valor: "PP", etiqueta: "PP — Pasaporte" },
];

export default function LoginPage() {
    const router = useRouter();
    const sesionActual = useSesion();

    const [tipoAcceso, setTipoAcceso] = useState<TipoAcceso>("CONSULTOR");

    // Campos Consultor (CU 001 — usuario máx. 15 en mayúsculas, contraseña máx. 20)
    const [usuario, setUsuario] = useState("");
    const [password, setPassword] = useState("");

    // Campos Candidato (CU 001 — Flujo 3.A)
    const [tipoDocumento, setTipoDocumento] = useState<TipoDocumento>("DNI");
    const [nroDocumento, setNroDocumento] = useState("");
    const [clave, setClave] = useState("");

    const [enviando, setEnviando] = useState(false);
    const [mensajeError, setMensajeError] = useState<string | null>(null);
    const [detallesValidacion, setDetallesValidacion] = useState<string[]>([]);

    const blanquearCamposActuales = (modo: TipoAcceso) => {
        if (modo === "CONSULTOR") {
            setUsuario("");
            setPassword("");
        } else {
            setTipoDocumento("DNI");
            setNroDocumento("");
            setClave("");
        }
    };

    const cambiarModo = (nuevoModo: TipoAcceso) => {
        setTipoAcceso(nuevoModo);
        setMensajeError(null);
        setDetallesValidacion([]);
    };

    const cerrarAlertaError = () => {
        setMensajeError(null);
        setDetallesValidacion([]);
        // CU 001 (3.A.2.4 y 5.A.3): al cerrar la pantalla de error, el sistema blanquea los campos
        blanquearCamposActuales(tipoAcceso);
    };

    const manejarSalir = () => {
        cerrarSesion();
        setMensajeError(null);
        setDetallesValidacion([]);
        blanquearCamposActuales(tipoAcceso);
    };

    const validarFormulario = (): string[] => {
        const omisiones: string[] = [];

        if (tipoAcceso === "CONSULTOR") {
            if (!usuario.trim()) {
                omisiones.push("Debe ingresar el nombre de usuario.");
            } else if (usuario.trim().length > 15) {
                omisiones.push("El nombre de usuario no puede superar los 15 caracteres.");
            }
            if (!password) {
                omisiones.push("Debe ingresar la contraseña.");
            } else if (password.length > 20) {
                omisiones.push("La contraseña no puede superar los 20 caracteres.");
            }
        } else {
            if (!tipoDocumento) {
                omisiones.push("Debe seleccionar el tipo de documento.");
            }
            if (!nroDocumento.trim()) {
                omisiones.push("Debe ingresar el número de documento.");
            }
            if (!clave.trim()) {
                omisiones.push("Debe ingresar la clave de acceso del cuestionario.");
            } else if (clave.trim().length < 8) {
                omisiones.push("La clave de ingreso debe tener 8 caracteres.");
            }
        }

        return omisiones;
    };

    const manejarSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setMensajeError(null);
        setDetallesValidacion([]);

        const omisiones = validarFormulario();
        if (omisiones.length > 0) {
            setMensajeError("Complete los datos obligatorios para continuar.");
            setDetallesValidacion(omisiones);
            return;
        }

        setEnviando(true);
        try {
            if (tipoAcceso === "CONSULTOR") {
                const res = await autenticarUsuario({
                    tipoAcceso: "CONSULTOR",
                    usuario: usuario.trim().toUpperCase(),
                    password,
                });

                guardarSesion({
                    tipoAcceso: "CONSULTOR",
                    consultorId: res.consultorId,
                    nombreUsuario: res.nombreUsuario ?? usuario.trim().toUpperCase(),
                });

                router.push("/");
            } else {
                const claveNormalizada = clave.trim().toUpperCase();
                const res = await autenticarUsuario({
                    tipoAcceso: "CANDIDATO",
                    tipoDocumento,
                    nroDocumento: nroDocumento.trim(),
                    clave: claveNormalizada,
                });

                const claveFinal = res.claveCuestionario ?? claveNormalizada;
                guardarSesion({
                    tipoAcceso: "CANDIDATO",
                    cuestionarioId: res.cuestionarioId,
                    claveCuestionario: claveFinal,
                });

                router.push(`/cuestionario?clave=${encodeURIComponent(claveFinal)}`);
            }
        } catch (err) {
            setMensajeError(
                extraerMensajeError(
                    err,
                    tipoAcceso === "CONSULTOR"
                        ? "El usuario o la contraseña no son válidos"
                        : "Los datos ingresados no son válidos o no existe un cuestionario para el Candidato"
                )
            );
        } finally {
            setEnviando(false);
        }
    };

    return (
        <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-10 sm:px-6">
            <div className="mb-6 text-center">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
                    <KeyRound className="h-5 w-5" />
                </span>
                <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
                    Autenticar Usuario
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                    Seleccioná el perfil de acceso para ingresar a Capit@l Humano
                </p>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
                {sesionActual?.tipoAcceso === "CONSULTOR" && (
                    <div className="mb-5 flex flex-col gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="text-xs text-indigo-900">
                            <p className="font-semibold">
                                Sesión activa como{" "}
                                {sesionActual.nombreUsuario ?? "Consultor"}
                            </p>
                            <p className="mt-0.5 text-indigo-700/90">
                                Podés volver al panel o ingresar con otra cuenta.
                            </p>
                        </div>
                        <Link
                            href="/"
                            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
                        >
                            Ir al Panel
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                )}

                {/* Selector de perfil (CU 001 — Paso 2) */}
                <div
                    role="tablist"
                    aria-label="Tipo de acceso"
                    className="grid grid-cols-1 gap-1.5 rounded-xl bg-slate-100/90 p-1 sm:grid-cols-2"
                >
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tipoAcceso === "CONSULTOR"}
                        onClick={() => cambiarModo("CONSULTOR")}
                        className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg px-3.5 py-2.5 text-sm font-semibold transition ${
                            tipoAcceso === "CONSULTOR"
                                ? "bg-white text-indigo-700 shadow-xs ring-1 ring-slate-200/80"
                                : "text-slate-600 hover:text-slate-900"
                        }`}
                    >
                        <ShieldCheck className="h-4 w-4" />
                        Consultor
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tipoAcceso === "CANDIDATO"}
                        onClick={() => cambiarModo("CANDIDATO")}
                        className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg px-3.5 py-2.5 text-sm font-semibold transition ${
                            tipoAcceso === "CANDIDATO"
                                ? "bg-white text-indigo-700 shadow-xs ring-1 ring-slate-200/80"
                                : "text-slate-600 hover:text-slate-900"
                        }`}
                    >
                        <GraduationCap className="h-4 w-4" />
                        Realizar cuestionario
                    </button>
                </div>

                {mensajeError && (
                    <Alerta
                        tipo="error"
                        titulo="No se pudo iniciar sesión"
                        mensaje={mensajeError}
                        detalles={detallesValidacion}
                        onCerrar={cerrarAlertaError}
                        className="mt-5"
                    />
                )}

                <form onSubmit={manejarSubmit} noValidate className="mt-6 space-y-5">
                    {tipoAcceso === "CONSULTOR" ? (
                        <>
                            <div>
                                <label
                                    htmlFor="usuario"
                                    className="block text-sm font-medium text-slate-700"
                                >
                                    Nombre de usuario{" "}
                                    <span className="text-rose-600">*</span>
                                </label>
                                <input
                                    id="usuario"
                                    name="usuario"
                                    type="text"
                                    autoComplete="username"
                                    maxLength={15}
                                    value={usuario}
                                    onChange={(e) =>
                                        setUsuario(e.target.value.toUpperCase())
                                    }
                                    placeholder="Ej: ADMIN"
                                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm uppercase tracking-wide text-slate-900 placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 shadow-2xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
                                    disabled={enviando}
                                />
                                <p className="mt-1.5 text-xs text-slate-500">
                                    Ingreso siempre en mayúsculas (máximo 15 caracteres).
                                </p>
                            </div>

                            <div>
                                <label
                                    htmlFor="password"
                                    className="block text-sm font-medium text-slate-700"
                                >
                                    Contraseña <span className="text-rose-600">*</span>
                                </label>
                                <input
                                    id="password"
                                    name="password"
                                    type="password"
                                    autoComplete="current-password"
                                    maxLength={20}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
                                    disabled={enviando}
                                />
                                <p className="mt-1.5 text-xs text-slate-500">
                                    Máximo 20 caracteres.
                                </p>
                            </div>
                        </>
                    ) : (
                        <>
                            <div>
                                <label
                                    htmlFor="tipoDocumento"
                                    className="block text-sm font-medium text-slate-700"
                                >
                                    Tipo de documento{" "}
                                    <span className="text-rose-600">*</span>
                                </label>
                                <select
                                    id="tipoDocumento"
                                    name="tipoDocumento"
                                    value={tipoDocumento}
                                    onChange={(e) =>
                                        setTipoDocumento(
                                            e.target.value as TipoDocumento
                                        )
                                    }
                                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
                                    disabled={enviando}
                                >
                                    {TIPOS_DOCUMENTO.map((op) => (
                                        <option key={op.valor} value={op.valor}>
                                            {op.etiqueta}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="nroDocumento"
                                    className="block text-sm font-medium text-slate-700"
                                >
                                    Número de documento{" "}
                                    <span className="text-rose-600">*</span>
                                </label>
                                <input
                                    id="nroDocumento"
                                    name="nroDocumento"
                                    type="text"
                                    maxLength={20}
                                    value={nroDocumento}
                                    onChange={(e) => setNroDocumento(e.target.value)}
                                    placeholder="Ej: 44555666"
                                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 shadow-2xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
                                    disabled={enviando}
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="clave"
                                    className="block text-sm font-medium text-slate-700"
                                >
                                    Clave de ingreso{" "}
                                    <span className="text-rose-600">*</span>
                                </label>
                                <input
                                    id="clave"
                                    name="clave"
                                    type="password"
                                    maxLength={10}
                                    value={clave}
                                    onChange={(e) =>
                                        setClave(e.target.value.toUpperCase())
                                    }
                                    placeholder="Clave de 8 caracteres"
                                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm tracking-widest text-slate-900 placeholder:font-sans placeholder:tracking-normal placeholder:text-slate-400 shadow-2xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
                                    disabled={enviando}
                                />
                                <p className="mt-1.5 text-xs text-slate-500">
                                    Clave alfanumérica de 8 caracteres provista por la consultora.
                                </p>
                            </div>
                        </>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                        <button
                            type="button"
                            onClick={manejarSalir}
                            disabled={enviando}
                            className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-50"
                        >
                            Salir
                        </button>

                        <button
                            type="submit"
                            disabled={enviando}
                            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-indigo-700 disabled:opacity-60"
                        >
                            {enviando ? (
                                <Spinner
                                    tamanio="sm"
                                    mensaje="Validando..."
                                    className="text-white"
                                />
                            ) : (
                                <>
                                    <span>
                                        {tipoAcceso === "CONSULTOR"
                                            ? "Ingresar"
                                            : "Ingresar al cuestionario"}
                                    </span>
                                    <ArrowRight className="h-4 w-4" />
                                </>
                            )}
                        </button>
                    </div>
                </form>

                {/* Guía rápida con datos precargados del seed.sql */}
                <div className="mt-6 rounded-xl border border-slate-200/80 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                    <p className="font-semibold text-slate-700">
                        Datos de prueba precargados (seed)
                    </p>
                    <ul className="mt-1.5 space-y-1">
                        <li>
                            • Consultores:{" "}
                            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-800 ring-1 ring-slate-200">
                                ADMIN
                            </code>{" "}
                            /{" "}
                            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-800 ring-1 ring-slate-200">
                                admin123
                            </code>{" "}
                            ·{" "}
                            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-800 ring-1 ring-slate-200">
                                CONSULTOR1
                            </code>{" "}
                            /{" "}
                            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-800 ring-1 ring-slate-200">
                                cons1234
                            </code>
                        </li>
                        <li>
                            • Candidato activo:{" "}
                            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-800 ring-1 ring-slate-200">
                                DNI 44555666
                            </code>{" "}
                            · clave{" "}
                            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-indigo-700 ring-1 ring-indigo-200">
                                ACTIVO01
                            </code>
                        </li>
                    </ul>
                </div>
            </div>
        </main>
    );
}
