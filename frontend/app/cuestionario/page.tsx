"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertaBloqueoCuestionario } from "@/features/cuestionario/components/AlertaBloqueoCuestionario";
import { CuestionarioHeader } from "@/features/cuestionario/components/CuestionarioHeader";
import { WizardBloque } from "@/features/cuestionario/components/WizardBloque";
import {
    iniciarCuestionarioPorClave,
    responderBloqueCuestionario,
} from "@/features/cuestionario/services/cuestionarioService";
import {
    ErrorIngresoCuestionario,
    type BloqueCuestionario,
    type InicioCuestionarioResponse,
    type RespuestaBloqueResponse,
} from "@/features/cuestionario/types/cuestionario";

// El portal del candidato avanza siempre en estas 4 pantallas sin volver atrás
type EtapaPantalla = "INGRESO" | "INSTRUCCIONES" | "BLOQUE" | "FINALIZADO";

function formatearSegundos(segundosTotales: number): string {
    const segs = Math.max(0, Math.floor(segundosTotales));
    const minutos = Math.floor(segs / 60);
    const segundos = segs % 60;
    return `${String(minutos).padStart(2, "0")}:${String(segundos).padStart(2, "0")}`;
}

function CargandoCuestionarioShell() {
    return (
        <div className="min-h-screen bg-[#FFFFFF] text-[#020202] flex flex-col">
            <CuestionarioHeader titulo="Completar cuestionario" />
            <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-10">
                <div className="rounded-md border-l-4 border-[#1A365D] bg-[#DFDFDF] p-8 text-center text-sm text-neutral-700 shadow-sm">
                    Preparando portal de evaluación...
                </div>
            </main>
        </div>
    );
}

function CuestionarioContenido() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const claveQuery = searchParams.get("clave")?.trim().toUpperCase() ?? "";

    const [claveInput, setClaveInput] = useState(claveQuery);
    const [etapa, setEtapa] = useState<EtapaPantalla>("INGRESO");
    const [sesion, setSesion] = useState<InicioCuestionarioResponse | null>(null);
    const [bloqueActual, setBloqueActual] = useState<BloqueCuestionario | null>(null);
    const [bloquesContestados, setBloquesContestados] = useState(0);
    const [tiempoRestanteSegundos, setTiempoRestanteSegundos] = useState(0);
    const [resultadoFinal, setResultadoFinal] = useState<RespuestaBloqueResponse | null>(null);

    const [cargando, setCargando] = useState(false);
    const [enviandoBloque, setEnviandoBloque] = useState(false);
    const [errorValidacionLocal, setErrorValidacionLocal] = useState<string | null>(null);
    const [errorBloqueo, setErrorBloqueo] = useState<ErrorIngresoCuestionario | null>(null);
    const [errorEnvioBloque, setErrorEnvioBloque] = useState<string | null>(null);

    // Evita ejecutar dos veces POST /iniciar en modo estricto de React cuando viene ?clave=...
    const claveAutoProcesadaRef = useRef<string | null>(null);

    // Valida la clave ingresada contra el backend y carga las instrucciones + primer bloque pendiente
    const ejecutarIngreso = useCallback(async (claveAEnviar: string) => {
        const normalizada = claveAEnviar.trim().toUpperCase();
        setErrorValidacionLocal(null);
        setErrorBloqueo(null);
        setErrorEnvioBloque(null);

        if (!normalizada) {
            setErrorValidacionLocal("Ingresá la clave de acceso de tu cuestionario.");
            return;
        }
        if (normalizada.length < 8 || normalizada.length > 10) {
            setErrorValidacionLocal("La clave del cuestionario debe tener entre 8 y 10 caracteres.");
            return;
        }

        setCargando(true);
        try {
            const respuesta = await iniciarCuestionarioPorClave(normalizada);
            setSesion(respuesta);
            setBloqueActual(respuesta.bloquePendiente);
            setBloquesContestados(respuesta.bloquesContestados);
            setTiempoRestanteSegundos(respuesta.tiempoRestanteSegundos);
            setResultadoFinal(null);
            setEtapa("INSTRUCCIONES");
        } catch (err) {
            setSesion(null);
            setBloqueActual(null);
            setEtapa("INGRESO");
            if (err instanceof ErrorIngresoCuestionario) {
                setErrorBloqueo(err);
            } else {
                setErrorBloqueo(
                    new ErrorIngresoCuestionario({
                        status: 500,
                        motivo: "CONEXION",
                        titulo: "Error inesperado",
                        mensaje:
                            err instanceof Error
                                ? err.message
                                : "Ocurrió un error al validar el cuestionario.",
                    })
                );
            }
        } finally {
            setCargando(false);
        }
    }, []);

    // Si el link ya trae ?clave=..., entramos automáticamente una sola vez
    useEffect(() => {
        if (!claveQuery) {
            return;
        }
        if (claveAutoProcesadaRef.current === claveQuery) {
            return;
        }
        claveAutoProcesadaRef.current = claveQuery;
        setClaveInput(claveQuery);
        void ejecutarIngreso(claveQuery);
    }, [claveQuery, ejecutarIngreso]);

    // Cronómetro en vivo mientras el candidato lee instrucciones o responde el wizard
    useEffect(() => {
        if (etapa !== "INSTRUCCIONES" && etapa !== "BLOQUE") {
            return;
        }

        const timer = window.setInterval(() => {
            setTiempoRestanteSegundos((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);

        return () => window.clearInterval(timer);
    }, [etapa]);

    const handleSubmitClave = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        void ejecutarIngreso(claveInput);
    };

    const handleReiniciarPortal = () => {
        setSesion(null);
        setBloqueActual(null);
        setResultadoFinal(null);
        setBloquesContestados(0);
        setTiempoRestanteSegundos(0);
        setErrorBloqueo(null);
        setErrorValidacionLocal(null);
        setErrorEnvioBloque(null);
        setEtapa("INGRESO");
        if (claveQuery) {
            router.replace("/cuestionario");
        }
    };

    const handleAceptarInstrucciones = () => {
        if (!sesion || !bloqueActual) {
            return;
        }
        setErrorEnvioBloque(null);
        setEtapa("BLOQUE");
    };

    // Envía las respuestas del bloque actual; si es el último pasa a FINALIZADO, si no avanza al siguiente
    const handleEnviarBloque = async (respuestas: Record<string, string>) => {
        if (!sesion || !bloqueActual) {
            return;
        }

        setEnviandoBloque(true);
        setErrorEnvioBloque(null);

        try {
            const respuesta = await responderBloqueCuestionario({
                cuestionarioId: sesion.cuestionarioId,
                bloqueNro: bloqueActual.nroBloque,
                respuestas,
            });

            setBloquesContestados(respuesta.bloquesContestados);
            setTiempoRestanteSegundos(respuesta.tiempoRestanteSegundos);

            if (respuesta.finalizado) {
                setResultadoFinal(respuesta);
                setBloqueActual(null);
                setEtapa("FINALIZADO");
                return;
            }

            if (respuesta.siguienteBloque) {
                setBloqueActual(respuesta.siguienteBloque);
                window.scrollTo({ top: 0, behavior: "smooth" });
            }
        } catch (err) {
            if (err instanceof ErrorIngresoCuestionario && err.status === 409) {
                // Si venció el tiempo o fue bloqueado durante la sesión, volvemos a la pantalla con la alerta clara
                setErrorBloqueo(err);
                setSesion(null);
                setBloqueActual(null);
                setEtapa("INGRESO");
                return;
            }

            setErrorEnvioBloque(
                err instanceof Error
                    ? err.message
                    : "No se pudieron guardar las respuestas del bloque."
            );
        } finally {
            setEnviandoBloque(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#FFFFFF] text-[#020202] flex flex-col">
            <CuestionarioHeader
                titulo="Completar cuestionario"
                subtitulo={
                    sesion?.nombrePuesto
                        ? `Puesto evaluado: ${sesion.nombrePuesto}${
                              sesion.empresaPuesto ? ` · ${sesion.empresaPuesto}` : ""
                          }`
                        : "Portal de evaluación de competencias para candidatos"
                }
                nombreCandidato={sesion?.nombreCompletoCandidato}
            />

            <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-8 flex flex-col gap-6">
                {/* Paso 1: Pantalla para ingresar la clave del cuestionario */}
                {etapa === "INGRESO" && (
                    <section
                        aria-label="Ingreso al cuestionario"
                        className="mx-auto w-full max-w-xl rounded-md border-l-4 border-[#1A365D] bg-[#D9D9D9] p-6 shadow-sm"
                    >
                        <h2 className="text-lg font-semibold text-[#020202]">
                            Acceso con clave de evaluación
                        </h2>
                        <p className="mt-1 text-xs text-neutral-700">
                            Ingresá la clave alfanumérica de 8 caracteres provista por la consultora para
                            iniciar o retomar tu evaluación.
                        </p>

                        <form onSubmit={handleSubmitClave} className="mt-5 flex flex-col gap-4">
                            <div>
                                <label
                                    htmlFor="clave-cuestionario"
                                    className="mb-1.5 block text-xs font-medium text-[#020202]"
                                >
                                    Clave del cuestionario <span className="text-red-700">*</span>
                                </label>
                                <input
                                    id="clave-cuestionario"
                                    type="text"
                                    maxLength={10}
                                    autoComplete="off"
                                    value={claveInput}
                                    onChange={(e) => {
                                        setClaveInput(e.target.value.toUpperCase());
                                        setErrorValidacionLocal(null);
                                    }}
                                    placeholder="Ej: ACTIVO01"
                                    className="w-full rounded-md bg-[#FFFFFF] px-3 py-2.5 font-mono text-sm tracking-widest text-[#020202] uppercase placeholder:font-sans placeholder:tracking-normal placeholder:text-neutral-400 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#1A365D]"
                                />
                                {errorValidacionLocal && (
                                    <p className="mt-1.5 text-xs font-medium text-red-700">
                                        {errorValidacionLocal}
                                    </p>
                                )}
                            </div>

                            {errorBloqueo && (
                                <AlertaBloqueoCuestionario
                                    motivo={errorBloqueo.motivo}
                                    titulo={errorBloqueo.titulo}
                                    mensaje={errorBloqueo.message}
                                    estadoResultante={errorBloqueo.estadoResultante}
                                />
                            )}

                            <div className="flex flex-wrap items-center gap-3 pt-1">
                                <button
                                    type="submit"
                                    disabled={cargando}
                                    className="cursor-pointer rounded-md bg-[#1A365D] px-6 py-2.5 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#132948] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {cargando ? "Validando acceso..." : "Ingresar al cuestionario"}
                                </button>

                                {(claveInput || errorBloqueo) && (
                                    <button
                                        type="button"
                                        disabled={cargando}
                                        onClick={() => {
                                            setClaveInput("");
                                            setErrorBloqueo(null);
                                            setErrorValidacionLocal(null);
                                            if (claveQuery) {
                                                router.replace("/cuestionario");
                                            }
                                        }}
                                        className="cursor-pointer rounded-md bg-[#020202] px-5 py-2.5 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        Limpiar
                                    </button>
                                )}
                            </div>
                        </form>
                    </section>
                )}

                {/* Paso 2: Instrucciones, tiempo disponible y botones Aceptar / Cancelar */}
                {etapa === "INSTRUCCIONES" && sesion && bloqueActual && (
                    <section
                        aria-label="Instrucciones del cuestionario"
                        className="rounded-md border-l-4 border-[#1A365D] bg-[#D9D9D9] p-6 shadow-sm flex flex-col gap-5"
                    >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-[#1A365D]">
                                    Instrucciones previas a la resolución
                                </p>
                                <h2 className="mt-0.5 text-xl font-semibold text-[#020202]">
                                    {bloquesContestados > 0
                                        ? "Retomar evaluación en curso"
                                        : "Bienvenido/a a su evaluación de competencias"}
                                </h2>
                            </div>
                            <span className="rounded bg-[#1A365D] px-3 py-1 text-xs font-semibold text-[#FFFFFF]">
                                Clave: {sesion.clave} · {sesion.estado}
                            </span>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            <div className="rounded-md bg-[#FFFFFF] p-3.5 shadow-xs">
                                <p className="text-[11px] text-neutral-500">Candidato</p>
                                <p className="mt-0.5 text-sm font-semibold text-[#020202]">
                                    {sesion.nombreCompletoCandidato || "—"}
                                </p>
                                {sesion.documentoCandidato && (
                                    <p className="text-xs text-neutral-600">
                                        {sesion.documentoCandidato}
                                    </p>
                                )}
                            </div>

                            <div className="rounded-md bg-[#FFFFFF] p-3.5 shadow-xs">
                                <p className="text-[11px] text-neutral-500">Tiempo restante</p>
                                <p className="mt-0.5 font-mono text-base font-semibold text-[#1A365D]">
                                    {formatearSegundos(tiempoRestanteSegundos)} min
                                </p>
                                <p className="text-xs text-neutral-600">
                                    Máximo: {sesion.tiempoMaximoMinutos} minutos
                                </p>
                            </div>

                            <div className="rounded-md bg-[#FFFFFF] p-3.5 shadow-xs">
                                <p className="text-[11px] text-neutral-500">Accesos registrados</p>
                                <p className="mt-0.5 text-base font-semibold text-[#020202]">
                                    {sesion.cantidadAccesos} de {sesion.maximoAccesos}
                                </p>
                                <p className="text-xs text-neutral-600">
                                    Ingresos permitidos
                                </p>
                            </div>

                            <div className="rounded-md bg-[#FFFFFF] p-3.5 shadow-xs">
                                <p className="text-[11px] text-neutral-500">Progreso actual</p>
                                <p className="mt-0.5 text-base font-semibold text-[#020202]">
                                    Bloque {bloqueActual.nroBloque} de {sesion.totalBloques}
                                </p>
                                <p className="text-xs text-neutral-600">
                                    {bloquesContestados} bloque(s) completado(s)
                                </p>
                            </div>
                        </div>

                        <div className="rounded-md bg-[#FFFFFF] p-5 shadow-xs">
                            <h3 className="text-sm font-semibold text-[#1A365D]">
                                Lea atentamente antes de continuar
                            </h3>
                            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-neutral-800">
                                {sesion.instrucciones}
                            </p>
                            <ul className="mt-4 list-disc space-y-1.5 pl-5 text-xs text-neutral-700">
                                <li>
                                    El cuestionario se presenta dividido en{" "}
                                    <strong>{sesion.totalBloques} bloques</strong> secuenciales.
                                </li>
                                <li>
                                    Es obligatorio responder todas las preguntas del bloque actual para
                                    avanzar, y <strong>no es posible retroceder</strong> a bloques ya
                                    contestados.
                                </li>
                                <li>
                                    Dispone de un máximo de{" "}
                                    <strong>{sesion.maximoAccesos} accesos</strong> dentro de la ventana de{" "}
                                    <strong>{sesion.tiempoMaximoMinutos} minutos</strong> desde su primer
                                    ingreso.
                                </li>
                            </ul>
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                            <button
                                type="button"
                                onClick={handleReiniciarPortal}
                                className="cursor-pointer rounded-md bg-[#020202] px-5 py-2.5 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-neutral-800"
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                onClick={handleAceptarInstrucciones}
                                className="cursor-pointer rounded-md bg-[#1A365D] px-6 py-2.5 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#132948]"
                            >
                                {bloquesContestados > 0
                                    ? `Aceptar y continuar al Bloque ${bloqueActual.nroBloque}`
                                    : "Aceptar y comenzar"}
                            </button>
                        </div>
                    </section>
                )}

                {/* Paso 3: Wizard por bloques (key por bloqueId reinicia las selecciones al avanzar sin useEffect) */}
                {etapa === "BLOQUE" && sesion && bloqueActual && (
                    <WizardBloque
                        key={bloqueActual.bloqueId}
                        bloque={bloqueActual}
                        bloquesContestados={bloquesContestados}
                        tiempoRestanteSegundos={tiempoRestanteSegundos}
                        enviando={enviandoBloque}
                        errorServidor={errorEnvioBloque}
                        onEnviarBloque={handleEnviarBloque}
                    />
                )}

                {/* Paso 4: Pantalla de confirmación final cuando se envía el último bloque */}
                {etapa === "FINALIZADO" && sesion && resultadoFinal && (
                    <section
                        aria-label="Confirmación de envío de cuestionario"
                        className="mx-auto w-full max-w-xl rounded-md border-l-4 border-emerald-700 bg-[#DFDFDF] p-6 shadow-sm flex flex-col gap-5"
                    >
                        <div className="rounded-md bg-[#FFFFFF] p-6 shadow-xs text-center flex flex-col items-center gap-3">
                            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
                                <svg
                                    aria-hidden="true"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth={2.2}
                                    className="h-6 w-6"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="m4.5 12.75 6 6 9-13.5"
                                    />
                                </svg>
                            </span>

                            <h2 className="text-xl font-semibold text-[#020202]">
                                Cuestionario enviado exitosamente
                            </h2>
                            <p className="text-sm text-neutral-700">
                                {resultadoFinal.mensaje} Sus respuestas fueron registradas y los
                                resultados quedaron disponibles para el equipo consultor.
                            </p>

                            <div className="mt-2 w-full rounded-md bg-neutral-50 p-4 text-left text-xs text-neutral-700 grid grid-cols-1 gap-2 sm:grid-cols-2">
                                <div>
                                    <span className="text-neutral-500">Clave:</span>{" "}
                                    <strong className="font-mono text-[#020202]">
                                        {resultadoFinal.clave}
                                    </strong>
                                </div>
                                <div>
                                    <span className="text-neutral-500">Estado:</span>{" "}
                                    <strong className="text-emerald-800">
                                        {resultadoFinal.estado}
                                    </strong>
                                </div>
                                <div>
                                    <span className="text-neutral-500">Bloques completados:</span>{" "}
                                    <strong className="text-[#020202]">
                                        {resultadoFinal.bloquesContestados} de{" "}
                                        {resultadoFinal.totalBloques}
                                    </strong>
                                </div>
                                <div>
                                    <span className="text-neutral-500">Puesto:</span>{" "}
                                    <strong className="text-[#020202]">
                                        {sesion.nombrePuesto ?? "—"}
                                    </strong>
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-center">
                            <button
                                type="button"
                                onClick={() => {
                                    setClaveInput("");
                                    handleReiniciarPortal();
                                }}
                                className="cursor-pointer rounded-md bg-[#1A365D] px-6 py-2.5 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#132948]"
                            >
                                Volver al portal de ingreso
                            </button>
                        </div>
                    </section>
                )}
            </main>
        </div>
    );
}

export default function CuestionarioPage() {
    return (
        <Suspense fallback={<CargandoCuestionarioShell />}>
            <CuestionarioContenido />
        </Suspense>
    );
}
