import React from "react";
import Link from "next/link";
import { API_BASE_URL } from "@/lib/api";

interface ModuloCard {
    cu: string;
    titulo: string;
    descripcion: string;
    href: string;
    categoria: "Acceso y Estructura" | "Banco de Preguntas" | "Evaluación y Reportes" | "Portal Candidato";
}

const MODULOS: ModuloCard[] = [
    {
        cu: "CU 01",
        titulo: "Autenticar Usuario",
        descripcion:
            "Ingreso dual para Consultores (LDAP) y Candidatos mediante documento y clave de 8 caracteres.",
        href: "/login",
        categoria: "Acceso y Estructura",
    },
    {
        cu: "CU 06",
        titulo: "Importar Candidatos (CSV)",
        descripcion:
            "Importación masiva delimitada por punto y coma con altas, actualizaciones y bajas lógicas.",
        href: "/candidatos/importar",
        categoria: "Acceso y Estructura",
    },
    {
        cu: "CU 09",
        titulo: "Dar de Alta Puesto",
        descripcion:
            "Registro de puestos o funciones con asignación de competencias y ponderaciones mínimas (0 a 10).",
        href: "/puestos/nuevo",
        categoria: "Acceso y Estructura",
    },
    {
        cu: "CU 24 · 29",
        titulo: "Opciones de Respuesta",
        descripcion:
            "Búsqueda y creación de escalas de valores ordenados para reutilizar en preguntas.",
        href: "/opciones",
        categoria: "Banco de Preguntas",
    },
    {
        cu: "CU 20 · 21 · 22 · 23",
        titulo: "Gestionar Preguntas",
        descripcion:
            "Búsqueda paginada por competencia/factor, alta/edición con suma 10 y baja lógica auditada.",
        href: "/preguntas",
        categoria: "Banco de Preguntas",
    },
    {
        cu: "CU 25",
        titulo: "Evaluar Candidatos",
        descripcion:
            "Selección de candidatos y puesto, generación de claves de 8 caracteres y exportación a Excel (.xls).",
        href: "/evaluaciones/nueva",
        categoria: "Evaluación y Reportes",
    },
    {
        cu: "CU 28",
        titulo: "Emitir Orden de Mérito",
        descripcion:
            "Ranking de aprobados, no aprobados e incompletos por puesto y evaluación con vista imprimible.",
        href: "/orden-merito",
        categoria: "Evaluación y Reportes",
    },
    {
        cu: "CU 26",
        titulo: "Completar Cuestionario",
        descripcion:
            "Portal del candidato con instrucciones, wizard por bloques sin retroceso y temporizador.",
        href: "/cuestionario",
        categoria: "Portal Candidato",
    },
];

export default function HomePage() {
    return (
        <div className="min-h-full bg-[#FFFFFF] text-[#020202] flex flex-col">
            <header className="w-full bg-[#1A365D] text-white shadow-sm">
                <div className="mx-auto max-w-6xl px-6 py-10 text-center">
                    <p className="text-xs font-medium uppercase tracking-widest text-white/75">
                        Consultora Capit@l Humano · DESO 2026
                    </p>
                    <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                        Sistema de Gestión de Evaluaciones de Perfiles
                    </h1>
                    <p className="mx-auto mt-3 max-w-2xl text-sm text-white/85 sm:text-base">
                        Seleccioná un módulo para operar como Consultor o ingresá como
                        Candidato para completar tu cuestionario de evaluación.
                    </p>
                    <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                        <Link
                            href="/login"
                            className="rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-[#1A365D] shadow-sm transition hover:bg-slate-100"
                        >
                            Ir a Iniciar Sesión (CU 01)
                        </Link>
                        <a
                            href={`${API_BASE_URL}/swagger-ui.html`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-md border border-white/40 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-white/10"
                        >
                            Abrir Swagger UI (API REST)
                        </a>
                    </div>
                </div>
            </header>

            <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {MODULOS.map((modulo) => (
                        <Link
                            key={modulo.href}
                            href={modulo.href}
                            className="group flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50 p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-[#1A365D] hover:bg-white hover:shadow-md"
                        >
                            <div>
                                <div className="flex items-center justify-between gap-2">
                                    <span className="rounded bg-[#1A365D]/10 px-2 py-0.5 text-[11px] font-semibold text-[#1A365D]">
                                        {modulo.cu}
                                    </span>
                                    <span className="text-[11px] text-slate-500">
                                        {modulo.categoria}
                                    </span>
                                </div>
                                <h2 className="mt-3 text-base font-semibold text-[#1A365D] group-hover:underline">
                                    {modulo.titulo}
                                </h2>
                                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                                    {modulo.descripcion}
                                </p>
                            </div>
                            <span className="mt-4 inline-flex items-center text-xs font-semibold text-[#1A365D]">
                                Abrir módulo →
                            </span>
                        </Link>
                    ))}
                </div>
            </main>
        </div>
    );
}
