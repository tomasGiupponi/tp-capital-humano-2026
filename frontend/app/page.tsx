import React from "react";
import Link from "next/link";
import {
    ArrowRight,
    BarChart3,
    Briefcase,
    ClipboardCheck,
    MessageSquareText,
    SlidersHorizontal,
    Users,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";

interface ModuloCard {
    titulo: string;
    descripcion: string;
    href: string;
    categoria:
        | "Evaluación y Reportes"
        | "Banco de Preguntas"
        | "Estructura y Padrón";
    icono: React.ComponentType<{ className?: string }>;
    tonoIcono: string;
}

const MODULOS: ModuloCard[] = [
    {
        titulo: "Evaluar Candidatos",
        descripcion:
            "Selección de postulantes y puesto, sorteo de cuestionarios, claves de 8 caracteres y exportación a Excel (.xls).",
        href: "/evaluaciones/nueva",
        categoria: "Evaluación y Reportes",
        icono: ClipboardCheck,
        tonoIcono: "bg-indigo-50 text-indigo-600 ring-indigo-100",
    },
    {
        titulo: "Emitir Orden de Mérito",
        descripcion:
            "Ranking de aprobados, no aprobados y cuestionarios no completos por puesto y evaluación con vista imprimible.",
        href: "/orden-merito",
        categoria: "Evaluación y Reportes",
        icono: BarChart3,
        tonoIcono: "bg-emerald-50 text-emerald-600 ring-emerald-100",
    },
    {
        titulo: "Gestionar Preguntas",
        descripcion:
            "Búsqueda paginada por competencia y factor, alta/modificación con suma de ponderaciones = 10 y baja lógica auditada.",
        href: "/preguntas",
        categoria: "Banco de Preguntas",
        icono: MessageSquareText,
        tonoIcono: "bg-sky-50 text-sky-600 ring-sky-100",
    },
    {
        titulo: "Opciones de Respuesta",
        descripcion:
            "Consulta y alta de escalas de valores ordenados (1..N) reutilizables en las preguntas del banco.",
        href: "/opciones",
        categoria: "Banco de Preguntas",
        icono: SlidersHorizontal,
        tonoIcono: "bg-violet-50 text-violet-600 ring-violet-100",
    },
    {
        titulo: "Importar Candidatos (CSV)",
        descripcion:
            "Importación masiva delimitada por punto y coma con altas, actualizaciones y bajas lógicas de postulantes.",
        href: "/candidatos/importar",
        categoria: "Estructura y Padrón",
        icono: Users,
        tonoIcono: "bg-teal-50 text-teal-600 ring-teal-100",
    },
    {
        titulo: "Dar de Alta Puesto",
        descripcion:
            "Registro de puestos o funciones con asignación de competencias y ponderaciones mínimas requeridas (0 a 10).",
        href: "/puestos/nuevo",
        categoria: "Estructura y Padrón",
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
                acciones={
                    <Link
                        href="/evaluaciones/nueva"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-2xs transition hover:bg-indigo-700"
                    >
                        Nueva Evaluación
                        <ArrowRight className="h-4 w-4" />
                    </Link>
                }
            />

            {/* Grilla de módulos del Consultor */}
            <section aria-label="Módulos del sistema">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
