"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cerrarSesion, useSesion } from "@/lib/sesion";

interface NavItem {
    href: string;
    etiqueta: string;
}

const LINKS_NAVEGACION: NavItem[] = [
    { href: "/login", etiqueta: "Login" },
    { href: "/candidatos/importar", etiqueta: "Importar CSV" },
    { href: "/puestos/nuevo", etiqueta: "Alta Puesto" },
    { href: "/opciones", etiqueta: "Opciones" },
    { href: "/preguntas", etiqueta: "Preguntas" },
    { href: "/evaluaciones/nueva", etiqueta: "Evaluar" },
    { href: "/cuestionario", etiqueta: "Cuestionario" },
    { href: "/orden-merito", etiqueta: "Orden de Mérito" },
];

function NavbarContenido() {
    const pathname = usePathname();
    const router = useRouter();
    const sesion = useSesion();

    const estaActivo = (href: string): boolean => {
        if (href === "/") {
            return pathname === "/";
        }
        return pathname === href || pathname.startsWith(`${href}/`);
    };

    const manejarSalir = () => {
        cerrarSesion();
        router.push("/login");
    };

    return (
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5 sm:px-6">
            <Link
                href="/"
                className="flex items-center gap-2 text-sm font-semibold tracking-tight text-white hover:text-white/90"
            >
                <span className="inline-flex h-6 w-6 items-center justify-center rounded bg-white/15 text-xs font-bold">
                    CH
                </span>
                <span>Capit@l Humano</span>
            </Link>

            <div className="flex flex-wrap items-center gap-1">
                {LINKS_NAVEGACION.map((item) => {
                    const activo = estaActivo(item.href);
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                                activo
                                    ? "bg-white text-[#10243F] shadow-xs"
                                    : "text-white/85 hover:bg-white/10 hover:text-white"
                            }`}
                        >
                            {item.etiqueta}
                        </Link>
                    );
                })}
            </div>

            <div className="flex items-center gap-2 text-xs">
                {sesion ? (
                    <>
                        <span className="rounded bg-white/10 px-2 py-1 text-white/90">
                            {sesion.tipoAcceso === "CONSULTOR"
                                ? `Consultor: ${sesion.nombreUsuario ?? "ACTIVO"}`
                                : `Candidato: ${sesion.claveCuestionario ?? "ACTIVO"}`}
                        </span>
                        <button
                            type="button"
                            onClick={manejarSalir}
                            className="rounded border border-white/30 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-white/15"
                        >
                            Salir
                        </button>
                    </>
                ) : (
                    <Link
                        href="/login"
                        className="rounded border border-white/30 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-white/15"
                    >
                        Iniciar sesión
                    </Link>
                )}
            </div>
        </div>
    );
}

function NavbarShell() {
    return (
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5 sm:px-6">
            <Link
                href="/"
                className="flex items-center gap-2 text-sm font-semibold tracking-tight text-white"
            >
                <span className="inline-flex h-6 w-6 items-center justify-center rounded bg-white/15 text-xs font-bold">
                    CH
                </span>
                <span>Capit@l Humano</span>
            </Link>

            <div className="flex flex-wrap items-center gap-1">
                {LINKS_NAVEGACION.map((item) => (
                    <Link
                        key={item.href}
                        href={item.href}
                        className="rounded px-2.5 py-1 text-xs font-medium text-white/85"
                    >
                        {item.etiqueta}
                    </Link>
                ))}
            </div>

            <div className="flex items-center gap-2 text-xs">
                <Link
                    href="/login"
                    className="rounded border border-white/30 px-2.5 py-1 text-xs font-medium text-white"
                >
                    Iniciar sesión
                </Link>
            </div>
        </div>
    );
}

/**
 * Barra de navegación común de la plataforma Capit@l Humano.
 * Se envuelve en {@code Suspense} para compatibilidad con Cache Components de
 * Next.js 16 al leer {@code usePathname()} en rutas dinámicas, y se oculta en
 * modo impresión ({@code print:hidden}) para el Orden de Mérito (CU 28).
 */
export function Navbar() {
    return (
        <nav
            aria-label="Navegación principal"
            className="print:hidden w-full border-b border-white/15 bg-[#10243F] text-white"
        >
            <Suspense fallback={<NavbarShell />}>
                <NavbarContenido />
            </Suspense>
        </nav>
    );
}
