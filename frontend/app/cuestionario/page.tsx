"use client";

import React, {
    Suspense,
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
    ArrowRight,
    CheckCircle2,
    Clock,
    KeyRound,
    Layers,
    ShieldCheck,
    User,
} from "lucide-react";
import { Spinner } from "@/components/ui/Spinner";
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
        <div className="flex flex-1 flex-col">
            <CuestionarioHeader titulo="Completar Cuestionario" />
            <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
                <div className="rounded-xl border border-slate-200/90 bg-white p-10 text-center shadow-2xs">
                    <Spinner mensaje="Preparando portal de evaluación..." />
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
    const [sesion, setSesion] = useState<InicioCuestionarioResponse | null>(
        null
    );
    const [bloqueActual, setBloqueActual] =
        useState<BloqueCuestionario | null>(null);
    const [bloquesContestados, setBloquesContestados] = useState(0);
    const [tiempoRestanteSegundos, setTiempoRestanteSegundos] = useState(0);
    const [resultadoFinal, setResultadoFinal] =
        useState<RespuestaBloqueResponse | null>(null);

    const [cargando, setCargando] = useState(false);
    const [enviandoBloque, setEnviandoBloque] = useState(false);
    const [errorValidacionLocal, setErrorValidacionLocal] = useState<
        string | null
    >(null);
    const [errorBloqueo, setErrorBloqueo] =
        useState<ErrorIngresoCuestionario | null>(null);
    const [errorEnvioBloque, setErrorEnvioBloque] = useState<string | null>(
        null
    );

    // Evita ejecutar dos veces POST /iniciar en modo estricto de React cuando viene ?clave=...
    const claveAutoProcesadaRef = useRef<string | null>(null);

    // Valida la clave ingresada contra el backend y carga las instrucciones + primer bloque pendiente
    const ejecutarIngreso = useCallback(async (claveAEnviar: string) => {
        const normalizada = claveAEnviar.trim().toUpperCase();
        setErrorValidacionLocal(null);
        setErrorBloqueo(null);
        setErrorEnvioBloque(null);

        if (!normalizada) {
            setErrorValidacionLocal(
                "Ingresá la clave de acceso de tu cuestionario."
            );
            return;
        }
        if (normalizada.length < 8 || normalizada.length > 10) {
            setErrorValidacionLocal(
                "La clave del cuestionario debe tener entre 8 y 10 caracteres."
            );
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
        <div className="flex flex-1 flex-col">
            <CuestionarioHeader
                titulo="Completar Cuestionario"
                subtitulo={
                    sesion?.nombrePuesto
                        ? `Puesto evaluado: ${sesion.nombrePuesto}${
                              sesion.empresaPuesto
                                  ? ` · ${sesion.empresaPuesto}`
                                  : ""
                          }`
                        : "Portal de evaluación de competencias para candidatos"
                }
                nombreCandidato={sesion?.nombreCompletoCandidato}
            />

            <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6 flex flex-col gap-6">
                {/* Paso 1: Pantalla para ingresar la clave del cuestionario */}
                {etapa === "INGRESO" && (
                    <section
                        aria-label="Ingreso al cuestionario"
                        className="mx-auto mt-4 w-full max-w-xl rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8"
                    >
                        <div className="flex items-start gap-3.5">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
                                <KeyRound className="h-5 w-5" />
                            </span>
                            <div>
                                <h2 className="text-base font-semibold text-slate-900">
                                    Acceso con clave de evaluación
                                </h2>
                                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                                    Ingresá la clave alfanumérica de 8 caracteres
                                    provista por la consultora para iniciar o retomar
                                    tu evaluación.
                                </p>
                            </div>
                        </div>

                        <form
                            onSubmit={handleSubmitClave}
                            className="mt-6 flex flex-col gap-4"
                        >
                            <div>
                                <label
                                    htmlFor="clave-cuestionario"
                                    className="mb-1.5 block text-xs font-medium text-slate-700"
                                >
                                    Clave del cuestionario{" "}
                                    <span className="text-rose-600">*</span>
                                </label>
                                <input
                                    id="clave-cuestionario"
                                    type="text"
                                    maxLength={10}
                                    autoComplete="off"
                                    value={claveInput}
                                    onChange={(e) => {
                                        setClaveInput(
                                            e.target.value.toUpperCase()
                                        );
                                        setErrorValidacionLocal(null);
                                    }}
                                    placeholder="Ej: ACTIVO01"
                                    className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm tracking-widest text-slate-900 uppercase placeholder:font-sans placeholder:tracking-normal placeholder:normal-case placeholder:text-slate-400 shadow-2xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                />
                                {errorValidacionLocal && (
                                    <p className="mt-1.5 text-xs font-medium text-rose-600">
                                        {errorValidacionLocal}
                                    </p>
                                )}
                            </div>

                            {errorBloqueo && (
                                <AlertaBloqueoCuestionario
                                    motivo={errorBloqueo.motivo}
                                    titulo={errorBloqueo.titulo}
                                    mensaje={errorBloqueo.message}
                                    estadoResultante={
                                        errorBloqueo.estadoResultante
                                    }
                                />
                            )}

                            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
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
                                        className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        Limpiar
                                    </button>
                                )}

                                <button
                                    type="submit"
                                    disabled={cargando}
                                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    <span>
                                        {cargando
                                            ? "Validando acceso..."
                                            : "Ingresar al cuestionario"}
                                    </span>
                                    <ArrowRight className="h-4 w-4" />
                                </button>
                            </div>
                        </form>
                    </section>
                )}

                {/* Paso 2: Instrucciones, tiempo disponible y botones Aceptar / Cancelar */}
                {etapa === "INSTRUCCIONES" && sesion && bloqueActual && (
                    <section
                        aria-label="Instrucciones del cuestionario"
                        className="flex flex-col gap-5"
                    >
                        <div className="rounded-xl border border-slate-200/90 bg-white p-6 shadow-2xs flex flex-wrap items-start justify-between gap-4">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                                    Instrucciones previas a la resolución
                                </p>
                                <h2 className="mt-1 text-xl font-bold text-slate-900">
                                    {bloquesContestados > 0
                                        ? "Retomar evaluación en curso"
                                        : "Bienvenido/a a su evaluación de competencias"}
                                </h2>
                            </div>
                            <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 font-mono text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200/70">
                                Clave: {sesion.clave} · {sesion.estado}
                            </span>
                        </div>

                        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                            <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
                                <div className="flex items-center justify-between text-xs text-slate-500">
                                    <span>Candidato</span>
                                    <User className="h-4 w-4 text-slate-400" />
                                </div>
                                <p className="mt-1.5 text-sm font-semibold text-slate-900">
                                    {sesion.nombreCompletoCandidato || "—"}
                                </p>
                                {sesion.documentoCandidato && (
                                    <p className="mt-0.5 font-mono text-xs text-slate-500">
                                        {sesion.documentoCandidato}
                                    </p>
                                )}
                            </div>

                            <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-4 shadow-2xs">
                                <div className="flex items-center justify-between text-xs text-indigo-700">
                                    <span>Tiempo restante</span>
                                    <Clock className="h-4 w-4 text-indigo-500" />
                                </div>
                                <p className="mt-1.5 font-mono text-base font-bold text-indigo-700">
                                    {formatearSegundos(tiempoRestanteSegundos)}{" "}
                                    min
                                </p>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    Máximo: {sesion.tiempoMaximoMinutos} minutos
                                </p>
                            </div>

                            <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
                                <div className="flex items-center justify-between text-xs text-slate-500">
                                    <span>Accesos registrados</span>
                                    <ShieldCheck className="h-4 w-4 text-slate-400" />
                                </div>
                                <p className="mt-1.5 text-base font-bold text-slate-900">
                                    {sesion.cantidadAccesos} de{" "}
                                    {sesion.maximoAccesos}
                                </p>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    Ingresos permitidos
                                </p>
                            </div>

                            <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
                                <div className="flex items-center justify-between text-xs text-slate-500">
                                    <span>Progreso actual</span>
                                    <Layers className="h-4 w-4 text-slate-400" />
                                </div>
                                <p className="mt-1.5 text-base font-bold text-slate-900">
                                    Bloque {bloqueActual.nroBloque} de{" "}
                                    {sesion.totalBloques}
                                </p>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    {bloquesContestados} bloque(s) completado(s)
                                </p>
                            </div>
                        </div>

                        <div className="rounded-xl border border-slate-200/90 bg-white p-6 shadow-2xs">
                            <h3 className="text-sm font-semibold text-slate-900">
                                Lea atentamente antes de continuar
                            </h3>
                            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                                {sesion.instrucciones}
                            </p>
                            <ul className="mt-4 list-disc space-y-1.5 pl-5 text-xs text-slate-600">
                                <li>
                                    El cuestionario se presenta dividido en{" "}
                                    <strong className="text-slate-900">
                                        {sesion.totalBloques} bloques
                                    </strong>{" "}
                                    secuenciales.
                                </li>
                                <li>
                                    Es obligatorio responder todas las preguntas
                                    del bloque actual para avanzar, y{" "}
                                    <strong className="text-slate-900">
                                        no es posible retroceder
                                    </strong>{" "}
                                    a bloques ya contestados.
                                </li>
                                <li>
                                    Dispone de un máximo de{" "}
                                    <strong className="text-slate-900">
                                        {sesion.maximoAccesos} accesos
                                    </strong>{" "}
                                    dentro de la ventana de{" "}
                                    <strong className="text-slate-900">
                                        {sesion.tiempoMaximoMinutos} minutos
                                    </strong>{" "}
                                    desde su primer ingreso.
                                </li>
                            </ul>
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                            <button
                                type="button"
                                onClick={handleReiniciarPortal}
                                className="cursor-pointer rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50"
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                onClick={handleAceptarInstrucciones}
                                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
                            >
                                <span>
                                    {bloquesContestados > 0
                                        ? `Aceptar y continuar al Bloque ${bloqueActual.nroBloque}`
                                        : "Aceptar y comenzar"}
                                </span>
                                <ArrowRight className="h-4 w-4" />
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
                        className="mx-auto mt-4 w-full max-w-xl rounded-2xl border border-emerald-200 bg-white p-7 text-center shadow-sm flex flex-col items-center gap-4"
                    >
                        <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                            <CheckCircle2 className="h-7 w-7" />
                        </span>

                        <div>
                            <h2 className="text-xl font-bold text-slate-900">
                                Cuestionario enviado exitosamente
                            </h2>
                            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                                {resultadoFinal.mensaje} Sus respuestas fueron
                                registradas y los resultados quedaron disponibles
                                para el equipo consultor.
                            </p>
                        </div>

                        <div className="mt-1 w-full rounded-xl border border-slate-200/80 bg-slate-50 p-4 text-left text-xs text-slate-600 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div>
                                <span className="text-slate-400 block">
                                    Clave
                                </span>
                                <strong className="font-mono text-slate-900">
                                    {resultadoFinal.clave}
                                </strong>
                            </div>
                            <div>
                                <span className="text-slate-400 block">
                                    Estado
                                </span>
                                <strong className="text-emerald-700">
                                    {resultadoFinal.estado}
                                </strong>
                            </div>
                            <div>
                                <span className="text-slate-400 block">
                                    Bloques completados
                                </span>
                                <strong className="text-slate-900">
                                    {resultadoFinal.bloquesContestados} de{" "}
                                    {resultadoFinal.totalBloques}
                                </strong>
                            </div>
                            <div>
                                <span className="text-slate-400 block">
                                    Puesto
                                </span>
                                <strong className="text-slate-900">
                                    {sesion.nombrePuesto ?? "—"}
                                </strong>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => {
                                setClaveInput("");
                                handleReiniciarPortal();
                            }}
                            className="mt-2 cursor-pointer rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
                        >
                            Volver al portal de ingreso
                        </button>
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
