import React from "react";
import Link from "next/link";
import {
    ArrowRight,
    BarChart3,
    Briefcase,
    ClipboardCheck,
    ExternalLink,
    GraduationCap,
    LogIn,
    MessageSquareText,
    SlidersHorizontal,
    Users,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { API_BASE_URL } from "@/lib/api";

interface ModuloCard {
    cu: string;
    titulo: string;
    descripcion: string;
    href: string;
    categoria:
        | "Evaluación y Reportes"
        | "Banco de Preguntas"
        | "Estructura y Acceso"
        | "Portal Candidato";
    icono: React.ComponentType<{ className?: string }>;
    tonoIcono: string;
}

const MODULOS: ModuloCard[] = [
    {
        cu: "CU 25",
        titulo: "Evaluar Candidatos",
        descripcion:
            "Selección de postulantes y puesto, sorteo de cuestionarios, claves de 8 caracteres y exportación a Excel (.xls).",
        href: "/evaluaciones/nueva",
        categoria: "Evaluación y Reportes",
        icono: ClipboardCheck,
        tonoIcono: "bg-indigo-50 text-indigo-600 ring-indigo-100",
    },
    {
        cu: "CU 28",
        titulo: "Emitir Orden de Mérito",
        descripcion:
            "Ranking de aprobados, no aprobados y cuestionarios no completos por puesto y evaluación con vista imprimible.",
        href: "/orden-merito",
        categoria: "Evaluación y Reportes",
        icono: BarChart3,
        tonoIcono: "bg-emerald-50 text-emerald-600 ring-emerald-100",
    },
    {
        cu: "CU 20 · 21 · 22 · 23",
        titulo: "Gestionar Preguntas",
        descripcion:
            "Búsqueda paginada por competencia y factor, alta/modificación con suma de ponderaciones = 10 y baja lógica auditada.",
        href: "/preguntas",
        categoria: "Banco de Preguntas",
        icono: MessageSquareText,
        tonoIcono: "bg-sky-50 text-sky-600 ring-sky-100",
    },
    {
        cu: "CU 24 · 29",
        titulo: "Opciones de Respuesta",
        descripcion:
            "Consulta y alta de escalas de valores ordenados (1..N) reutilizables en las preguntas del banco.",
        href: "/opciones",
        categoria: "Banco de Preguntas",
        icono: SlidersHorizontal,
        tonoIcono: "bg-violet-50 text-violet-600 ring-violet-100",
    },
    {
        cu: "CU 26",
        titulo: "Completar Cuestionario",
        descripcion:
            "Portal del candidato con validación de clave, instrucciones, wizard por bloques sin retroceso y cronómetro.",
        href: "/cuestionario",
        categoria: "Portal Candidato",
        icono: GraduationCap,
        tonoIcono: "bg-amber-50 text-amber-600 ring-amber-100",
    },
    {
        cu: "CU 01",
        titulo: "Autenticar Usuario",
        descripcion:
            "Acceso dual para Consultores (LDAP) y Candidatos mediante tipo/número de documento y clave de evaluación.",
        href: "/login",
        categoria: "Estructura y Acceso",
        icono: LogIn,
        tonoIcono: "bg-slate-100 text-slate-700 ring-slate-200",
    },
    {
        cu: "CU 06",
        titulo: "Importar Candidatos (CSV)",
        descripcion:
            "Importación masiva delimitada por punto y coma con altas, actualizaciones y bajas lógicas de postulantes.",
        href: "/candidatos/importar",
        categoria: "Estructura y Acceso",
        icono: Users,
        tonoIcono: "bg-teal-50 text-teal-600 ring-teal-100",
    },
    {
        cu: "CU 09",
        titulo: "Dar de Alta Puesto",
        descripcion:
            "Registro de puestos o funciones con asignación de competencias y ponderaciones mínimas requeridas (0 a 10).",
        href: "/puestos/nuevo",
        categoria: "Estructura y Acceso",
        icono: Briefcase,
        tonoIcono: "bg-rose-50 text-rose-600 ring-rose-100",
    },
];

export default function HomePage() {
    return (
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 flex flex-col gap-6">
            <PageHeader
                titulo="Panel de Gestión"
                subtitulo="Consultora Capit@l Humano — Gestión integral de evaluaciones de competencias técnicas y actitudinales"
                badge="DESO 2026 · Grupo 3"
                acciones={
                    <>
                        <a
                            href={`${API_BASE_URL}/swagger-ui.html`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 hover:border-slate-300"
                        >
                            Swagger API
                            <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                        </a>
                        <Link
                            href="/evaluaciones/nueva"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-2xs transition hover:bg-indigo-700"
                        >
                            Nueva Evaluación
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    </>
                }
            />

            {/* Banner compacto de flujo rápido */}
            <section className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                            Flujo operativo de evaluación
                        </p>
                        <h2 className="mt-1 text-base font-semibold text-slate-900">
                            De la carga de preguntas al orden de mérito en 4 pasos
                        </h2>
                        <p className="mt-0.5 text-sm text-slate-500">
                            Configurá escalas y preguntas, asigná evaluaciones a candidatos, dejá que completen el cuestionario y emití el ranking.
                        </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                        <Link
                            href="/login"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                            <LogIn className="h-3.5 w-3.5 text-slate-500" />
                            Iniciar Sesión (CU 01)
                        </Link>
                        <Link
                            href="/cuestionario"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100/70"
                        >
                            <GraduationCap className="h-3.5 w-3.5" />
                            Ir al Portal Candidato
                        </Link>
                    </div>
                </div>
            </section>

            {/* Grilla de módulos */}
            <section aria-label="Módulos del sistema">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {MODULOS.map((modulo) => {
                        const Icono = modulo.icono;
                        return (
                            <Link
                                key={modulo.href}
                                href={modulo.href}
                                className="group flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs transition-all hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
                            >
                                <div>
                                    <div className="flex items-center justify-between gap-2">
                                        <span
                                            className={`inline-flex h-9 w-9 items-center justify-center rounded-lg ring-1 ${modulo.tonoIcono}`}
                                        >
                                            <Icono className="h-4 w-4" />
                                        </span>
                                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600">
                                            {modulo.cu}
                                        </span>
                                    </div>
                                    <p className="mt-3.5 text-[11px] font-medium text-slate-400">
                                        {modulo.categoria}
                                    </p>
                                    <h3 className="mt-0.5 text-[15px] font-semibold text-slate-900 group-hover:text-indigo-700 transition-colors">
                                        {modulo.titulo}
                                    </h3>
                                    <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                                        {modulo.descripcion}
                                    </p>
                                </div>

                                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 transition-transform group-hover:translate-x-0.5">
                                    Abrir módulo
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </span>
                            </Link>
                        );
                    })}
                </div>
            </section>
        </main>
    );
}
