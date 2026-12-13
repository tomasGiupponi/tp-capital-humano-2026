"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Alerta } from "@/components/ui/Alerta";
import { Spinner } from "@/components/ui/Spinner";
import { autenticarUsuario } from "@/features/auth/services/authService";
import type { TipoAcceso, TipoDocumento } from "@/features/auth/types/auth";
import { extraerMensajeError } from "@/lib/api";
import { cerrarSesion, guardarSesion } from "@/lib/sesion";

const TIPOS_DOCUMENTO: { valor: TipoDocumento; etiqueta: string }[] = [
    { valor: "DNI", etiqueta: "DNI — Documento Nacional de Identidad" },
    { valor: "LE", etiqueta: "LE — Libreta de Enrolamiento" },
    { valor: "LC", etiqueta: "LC — Libreta Cívica" },
    { valor: "PP", etiqueta: "PP — Pasaporte" },
];

export default function LoginPage() {
    const router = useRouter();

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
        router.push("/");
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
        <div className="min-h-full bg-[#FFFFFF] text-[#020202] flex flex-col">
            <header className="w-full bg-[#1A365D] text-[#FFFFFF] shadow-sm">
                <div className="mx-auto max-w-4xl px-6 pt-4 pb-6">
                    <div className="leading-tight">
                        <p className="text-[11px] font-normal text-white/70">
                            Consultora
                        </p>
                        <p className="text-sm font-semibold tracking-tight text-[#FFFFFF]">
                            Capit@l Humano
                        </p>
                    </div>
                    <h1 className="mt-2 text-center text-2xl font-normal tracking-tight text-[#FFFFFF] sm:text-3xl">
                        Autenticar Usuario
                    </h1>
                    <p className="mt-1 text-center text-xs text-white/80 sm:text-sm">
                        Seleccioná el tipo de acceso para ingresar al sistema
                    </p>
                </div>
            </header>

            <main className="mx-auto w-full max-w-xl flex-1 px-6 py-10">
                <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                    {/* Selector de perfil (CU 001 — Paso 2) */}
                    <div
                        role="tablist"
                        aria-label="Tipo de acceso"
                        className="grid grid-cols-1 gap-2 rounded-md bg-slate-100 p-1.5 sm:grid-cols-2"
                    >
                        <button
                            type="button"
                            role="tab"
                            aria-selected={tipoAcceso === "CONSULTOR"}
                            onClick={() => cambiarModo("CONSULTOR")}
                            className={`rounded-md px-4 py-2.5 text-sm font-semibold transition ${
                                tipoAcceso === "CONSULTOR"
                                    ? "bg-[#1A365D] text-white shadow-xs"
                                    : "text-slate-700 hover:bg-white/70"
                            }`}
                        >
                            Ingresar como usuario consultor
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={tipoAcceso === "CANDIDATO"}
                            onClick={() => cambiarModo("CANDIDATO")}
                            className={`rounded-md px-4 py-2.5 text-sm font-semibold transition ${
                                tipoAcceso === "CANDIDATO"
                                    ? "bg-[#1A365D] text-white shadow-xs"
                                    : "text-slate-700 hover:bg-white/70"
                            }`}
                        >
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
                                        className="block text-sm font-medium text-slate-800"
                                    >
                                        Nombre de usuario{" "}
                                        <span className="text-red-600">*</span>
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
                                        className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm uppercase tracking-wide text-slate-900 focus:border-[#1A365D] focus:outline-none focus:ring-2 focus:ring-[#1A365D]/20"
                                        disabled={enviando}
                                    />
                                    <p className="mt-1 text-xs text-slate-500">
                                        Ingreso siempre en mayúsculas (máximo 15 caracteres).
                                    </p>
                                </div>

                                <div>
                                    <label
                                        htmlFor="password"
                                        className="block text-sm font-medium text-slate-800"
                                    >
                                        Contraseña <span className="text-red-600">*</span>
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
                                        className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#1A365D] focus:outline-none focus:ring-2 focus:ring-[#1A365D]/20"
                                        disabled={enviando}
                                    />
                                    <p className="mt-1 text-xs text-slate-500">
                                        Máximo 20 caracteres.
                                    </p>
                                </div>
                            </>
                        ) : (
                            <>
                                <div>
                                    <label
                                        htmlFor="tipoDocumento"
                                        className="block text-sm font-medium text-slate-800"
                                    >
                                        Tipo de documento{" "}
                                        <span className="text-red-600">*</span>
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
                                        className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#1A365D] focus:outline-none focus:ring-2 focus:ring-[#1A365D]/20"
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
                                        className="block text-sm font-medium text-slate-800"
                                    >
                                        Número de documento{" "}
                                        <span className="text-red-600">*</span>
                                    </label>
                                    <input
                                        id="nroDocumento"
                                        name="nroDocumento"
                                        type="text"
                                        maxLength={20}
                                        value={nroDocumento}
                                        onChange={(e) => setNroDocumento(e.target.value)}
                                        placeholder="Ej: 44555666"
                                        className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#1A365D] focus:outline-none focus:ring-2 focus:ring-[#1A365D]/20"
                                        disabled={enviando}
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="clave"
                                        className="block text-sm font-medium text-slate-800"
                                    >
                                        Clave de ingreso{" "}
                                        <span className="text-red-600">*</span>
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
                                        className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm tracking-widest text-slate-900 focus:border-[#1A365D] focus:outline-none focus:ring-2 focus:ring-[#1A365D]/20"
                                        disabled={enviando}
                                    />
                                    <p className="mt-1 text-xs text-slate-500">
                                        Clave alfanumérica de 8 caracteres provista por la consultora.
                                    </p>
                                </div>
                            </>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                            <button
                                type="button"
                                onClick={manejarSalir}
                                disabled={enviando}
                                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                            >
                                Salir
                            </button>

                            <button
                                type="submit"
                                disabled={enviando}
                                className="inline-flex items-center gap-2 rounded-md bg-[#1A365D] px-6 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#142B4D] disabled:opacity-60"
                            >
                                {enviando ? (
                                    <Spinner
                                        tamanio="sm"
                                        mensaje="Validando..."
                                        className="text-white"
                                    />
                                ) : tipoAcceso === "CONSULTOR" ? (
                                    "Ingresar"
                                ) : (
                                    "Ingresar al cuestionario"
                                )}
                            </button>
                        </div>
                    </form>

                    {/* Guía rápida con los datos precargados del seed.sql */}
                    <div className="mt-6 rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                        <p className="font-semibold text-slate-700">
                            Datos de prueba precargados (seed):
                        </p>
                        <ul className="mt-1 space-y-0.5">
                            <li>
                                • Consultores: <code>ADMIN</code> / <code>admin123</code> ·{" "}
                                <code>CONSULTOR1</code> / <code>cons1234</code>
                            </li>
                            <li>
                                • Candidato activo: <code>DNI 44555666</code> · clave{" "}
                                <code>ACTIVO01</code>
                            </li>
                        </ul>
                    </div>
                </div>
            </main>
        </div>
    );
}
