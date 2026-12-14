"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
    BarChart3,
    Briefcase,
    ChevronRight,
    ClipboardCheck,
    GraduationCap,
    LayoutDashboard,
    LogIn,
    LogOut,
    Menu,
    MessageSquareText,
    SlidersHorizontal,
    Users,
    X,
} from "lucide-react";
import { Spinner } from "@/components/ui/Spinner";
import { cerrarSesion, useClienteMontado, useSesion } from "@/lib/sesion";

interface NavItem {
    href: string;
    matchPrefix?: string;
    etiqueta: string;
    icono: React.ComponentType<{ className?: string }>;
}

const NAV_PRINCIPAL: NavItem[] = [
    { href: "/", etiqueta: "Dashboard", icono: LayoutDashboard },
    {
        href: "/evaluaciones/nueva",
        matchPrefix: "/evaluaciones",
        etiqueta: "Evaluaciones",
        icono: ClipboardCheck,
    },
    {
        href: "/orden-merito",
        matchPrefix: "/orden-merito",
        etiqueta: "Orden de Mérito",
        icono: BarChart3,
    },
    {
        href: "/preguntas",
        matchPrefix: "/preguntas",
        etiqueta: "Preguntas",
        icono: MessageSquareText,
    },
    {
        href: "/opciones",
        matchPrefix: "/opciones",
        etiqueta: "Opciones",
        icono: SlidersHorizontal,
    },
];

const NAV_ESTRUCTURA: NavItem[] = [
    {
        href: "/candidatos/importar",
        matchPrefix: "/candidatos",
        etiqueta: "Candidatos CSV",
        icono: Users,
    },
    {
        href: "/puestos/nuevo",
        matchPrefix: "/puestos",
        etiqueta: "Puestos",
        icono: Briefcase,
    },
];

function obtenerBreadcrumbs(pathname: string): { etiqueta: string; href?: string }[] {
    if (pathname === "/") {
        return [{ etiqueta: "Inicio" }, { etiqueta: "Dashboard" }];
    }
    if (pathname.startsWith("/evaluaciones")) {
        return [
            { etiqueta: "Evaluaciones", href: "/evaluaciones/nueva" },
            { etiqueta: "Asignación" },
            { etiqueta: "Evaluar Candidatos" },
        ];
    }
    if (pathname.startsWith("/orden-merito")) {
        return [
            { etiqueta: "Reportes" },
            { etiqueta: "Orden de Mérito" },
        ];
    }
    if (pathname === "/preguntas/nueva") {
        return [
            { etiqueta: "Preguntas", href: "/preguntas" },
            { etiqueta: "Alta de Pregunta" },
        ];
    }
    if (pathname.startsWith("/preguntas/") && pathname.endsWith("/editar")) {
        return [
            { etiqueta: "Preguntas", href: "/preguntas" },
            { etiqueta: "Modificar Pregunta" },
        ];
    }
    if (pathname.startsWith("/preguntas")) {
        return [
            { etiqueta: "Banco de Preguntas" },
            { etiqueta: "Gestión de Preguntas" },
        ];
    }
    if (pathname === "/opciones/nueva") {
        return [
            { etiqueta: "Opciones", href: "/opciones" },
            { etiqueta: "Nueva Escala" },
        ];
    }
    if (pathname.startsWith("/opciones")) {
        return [
            { etiqueta: "Banco de Preguntas" },
            { etiqueta: "Opciones de Respuesta" },
        ];
    }
    if (pathname.startsWith("/candidatos")) {
        return [
            { etiqueta: "Estructura" },
            { etiqueta: "Importar Candidatos (CSV)" },
        ];
    }
    if (pathname.startsWith("/puestos")) {
        return [
            { etiqueta: "Estructura" },
            { etiqueta: "Alta de Puesto" },
        ];
    }
    return [{ etiqueta: "Capit@l Humano" }];
}

function esRutaEnfocada(pathname: string): boolean {
    return pathname.startsWith("/login") || pathname.startsWith("/cuestionario");
}

function inicialesDe(nombre?: string | null): string {
    if (!nombre || !nombre.trim()) {
        return "CH";
    }
    const partes = nombre.trim().split(/\s+/);
    if (partes.length >= 2) {
        return `${partes[0][0]}${partes[1][0]}`.toUpperCase();
    }
    return partes[0].slice(0, 2).toUpperCase();
}

function SidebarContenido({
    pathname,
    onNavegar,
}: {
    pathname: string;
    onNavegar?: () => void;
}) {
    const router = useRouter();
    const sesion = useSesion();

    const estaActivo = (item: NavItem): boolean => {
        if (item.href === "/") {
            return pathname === "/";
        }
        const prefijo = item.matchPrefix ?? item.href;
        return pathname === prefijo || pathname.startsWith(`${prefijo}/`);
    };

    const manejarSalir = () => {
        cerrarSesion();
        onNavegar?.();
        router.push("/login");
    };

    return (
        <div className="flex h-full flex-col bg-[#111629] text-slate-300">
            {/* Marca */}
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/[0.07] px-5">
                <Link
                    href="/"
                    onClick={onNavegar}
                    className="flex items-center gap-2.5 text-white transition hover:opacity-90"
                >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-400/30">
                        <Users className="h-4 w-4" />
                    </span>
                    <div className="leading-tight">
                        <span className="block text-[15px] font-semibold tracking-tight text-white">
                            Capit@l Humano
                        </span>
                    </div>
                </Link>
                {onNavegar && (
                    <button
                        type="button"
                        onClick={onNavegar}
                        aria-label="Cerrar menú"
                        className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
                    >
                        <X className="h-5 w-5" />
                    </button>
                )}
            </div>

            {/* Navegación */}
            <nav
                aria-label="Menú principal"
                className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
            >
                {NAV_PRINCIPAL.map((item) => {
                    const Icono = item.icono;
                    const activo = estaActivo(item);
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={onNavegar}
                            className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                                activo
                                    ? "bg-white/[0.11] text-white shadow-2xs"
                                    : "text-slate-300/85 hover:bg-white/[0.06] hover:text-white"
                            }`}
                        >
                            <Icono
                                className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                                    activo
                                        ? "text-indigo-300"
                                        : "text-slate-400 group-hover:text-slate-200"
                                }`}
                            />
                            <span className="truncate">{item.etiqueta}</span>
                        </Link>
                    );
                })}

                <div className="pt-4">
                    <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Estructura
                    </p>
                    <div className="space-y-1">
                        {NAV_ESTRUCTURA.map((item) => {
                            const Icono = item.icono;
                            const activo = estaActivo(item);
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={onNavegar}
                                    className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                                        activo
                                            ? "bg-white/[0.11] text-white shadow-2xs"
                                            : "text-slate-300/85 hover:bg-white/[0.06] hover:text-white"
                                    }`}
                                >
                                    <Icono
                                        className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                                            activo
                                                ? "text-indigo-300"
                                                : "text-slate-400 group-hover:text-slate-200"
                                        }`}
                                    />
                                    <span className="truncate">{item.etiqueta}</span>
                                </Link>
                            );
                        })}
                    </div>
                </div>
            </nav>

            {/* Footer del sidebar: Portal Candidato + Sesión */}
            <div className="border-t border-white/[0.07] p-3 space-y-1">
                <Link
                    href="/cuestionario"
                    onClick={onNavegar}
                    className="group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300/90 transition-colors hover:bg-indigo-500/15 hover:text-indigo-200"
                >
                    <GraduationCap className="h-[18px] w-[18px] shrink-0 text-indigo-400" />
                    <span className="truncate">Portal Candidato</span>
                </Link>

                {sesion ? (
                    <button
                        type="button"
                        onClick={manejarSalir}
                        className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-rose-300"
                    >
                        <LogOut className="h-[18px] w-[18px] shrink-0" />
                        <span>Cerrar sesión</span>
                    </button>
                ) : (
                    <Link
                        href="/login"
                        onClick={onNavegar}
                        className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-white"
                    >
                        <LogIn className="h-[18px] w-[18px] shrink-0" />
                        <span>Iniciar sesión</span>
                    </Link>
                )}
            </div>
        </div>
    );
}

function AppShellContenido({ children }: { children: React.ReactNode }) {
    const pathname = usePathname() ?? "/";
    const router = useRouter();
    const montado = useClienteMontado();
    const sesion = useSesion();
    const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);

    const esLogin = pathname.startsWith("/login");
    const esCuestionario = pathname.startsWith("/cuestionario");

    let rutaRedireccion: string | null = null;
    if (montado) {
        if (!sesion) {
            if (!esLogin) {
                rutaRedireccion = "/login";
            }
        } else if (sesion.tipoAcceso === "CANDIDATO" && !esCuestionario) {
            rutaRedireccion = sesion.claveCuestionario
                ? `/cuestionario?clave=${encodeURIComponent(sesion.claveCuestionario)}`
                : "/cuestionario";
        }
    }

    useEffect(() => {
        if (rutaRedireccion) {
            router.replace(rutaRedireccion);
        }
    }, [rutaRedireccion, router]);

    // Evita mostrar pantallas protegidas antes de verificar la sesión en el navegador
    if (!montado || rutaRedireccion) {
        return (
            <div className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center p-6">
                <Spinner
                    mensaje={
                        rutaRedireccion
                            ? "Redirigiendo al acceso..."
                            : "Verificando sesión..."
                    }
                />
            </div>
        );
    }

    // Vista limpia sin sidebar para Login (CU 01) y Portal del Candidato (CU 26)
    if (esRutaEnfocada(pathname)) {
        const esConsultorLogueado = sesion?.tipoAcceso === "CONSULTOR";
        const esCandidatoLogueado = sesion?.tipoAcceso === "CANDIDATO";
        const hrefMarca = esConsultorLogueado
            ? "/"
            : esCandidatoLogueado
              ? "/cuestionario"
              : "/login";

        return (
            <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
                <header className="print:hidden sticky top-0 z-30 h-15 border-b border-slate-200/80 bg-white/95 backdrop-blur">
                    <div className="mx-auto flex h-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
                        <Link
                            href={hrefMarca}
                            className="flex items-center gap-2.5 text-slate-900 transition hover:opacity-85"
                        >
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#111629] text-indigo-300">
                                <Users className="h-4 w-4" />
                            </span>
                            <div className="leading-tight">
                                <span className="block text-sm font-semibold tracking-tight text-slate-900">
                                    Capit@l Humano
                                </span>
                                <span className="block text-[11px] text-slate-500">
                                    {esLogin ? "Acceso al sistema" : "Portal del Candidato"}
                                </span>
                            </div>
                        </Link>

                        <div className="flex items-center gap-2.5">
                            {esConsultorLogueado && (
                                <Link
                                    href="/"
                                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 hover:text-slate-900"
                                >
                                    Panel Consultor
                                </Link>
                            )}
                            {sesion && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        cerrarSesion();
                                        router.push("/login");
                                    }}
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-2xs transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                                >
                                    <LogOut className="h-3.5 w-3.5" />
                                    Salir
                                </button>
                            )}
                        </div>
                    </div>
                </header>

                <div className="flex-1 flex flex-col">{children}</div>
            </div>
        );
    }

    const breadcrumbs = obtenerBreadcrumbs(pathname);
    const nombreMostrado =
        sesion?.tipoAcceso === "CONSULTOR"
            ? sesion.nombreUsuario || "Consultor"
            : sesion?.tipoAcceso === "CANDIDATO"
              ? sesion.claveCuestionario || "Candidato"
              : "Consultor";
    const rolMostrado =
        sesion?.tipoAcceso === "CONSULTOR"
            ? "Consultor autenticado"
            : sesion?.tipoAcceso === "CANDIDATO"
              ? "Candidato"
              : "Panel de gestión";

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 flex">
            {/* Sidebar Desktop */}
            <aside className="print:hidden hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-60 lg:flex-col">
                <SidebarContenido pathname={pathname} />
            </aside>

            {/* Drawer Móvil */}
            {menuMovilAbierto && (
                <div className="print:hidden fixed inset-0 z-50 flex lg:hidden">
                    <div
                        className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
                        onClick={() => setMenuMovilAbierto(false)}
                        aria-hidden="true"
                    />
                    <aside className="relative z-10 flex w-64 max-w-[80vw] flex-col shadow-2xl">
                        <SidebarContenido
                            pathname={pathname}
                            onNavegar={() => setMenuMovilAbierto(false)}
                        />
                    </aside>
                </div>
            )}

            {/* Columna principal */}
            <div className="flex min-h-screen flex-1 flex-col lg:pl-60 print:pl-0">
                {/* Topbar */}
                <header className="print:hidden sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
                    <div className="flex min-w-0 items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setMenuMovilAbierto(true)}
                            aria-label="Abrir menú de navegación"
                            className="cursor-pointer rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 lg:hidden"
                        >
                            <Menu className="h-5 w-5" />
                        </button>

                        <nav
                            aria-label="Ruta de navegación"
                            className="flex min-w-0 items-center gap-1.5 text-sm"
                        >
                            {breadcrumbs.map((crumb, index) => {
                                const esUltimo = index === breadcrumbs.length - 1;
                                return (
                                    <React.Fragment key={`${crumb.etiqueta}-${index}`}>
                                        {index > 0 && (
                                            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                        )}
                                        {crumb.href && !esUltimo ? (
                                            <Link
                                                href={crumb.href}
                                                className="truncate text-slate-500 transition hover:text-slate-800"
                                            >
                                                {crumb.etiqueta}
                                            </Link>
                                        ) : (
                                            <span
                                                className={`truncate ${
                                                    esUltimo
                                                        ? "font-semibold text-slate-900"
                                                        : "text-slate-500"
                                                }`}
                                            >
                                                {crumb.etiqueta}
                                            </span>
                                        )}
                                    </React.Fragment>
                                );
                            })}
                        </nav>
                    </div>

                    {/* Perfil / Sesión real */}
                    <div className="flex shrink-0 items-center gap-3">
                        {!sesion && (
                            <Link
                                href="/login"
                                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700"
                            >
                                <LogIn className="h-3.5 w-3.5" />
                                Iniciar sesión
                            </Link>
                        )}

                        <div className="flex items-center gap-2.5 rounded-full border border-slate-200/80 bg-slate-50/70 py-1 pl-1.5 pr-3">
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-semibold text-white">
                                {inicialesDe(nombreMostrado)}
                            </span>
                            <div className="hidden sm:block leading-tight">
                                <p className="text-xs font-semibold text-slate-900">
                                    {nombreMostrado}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                    {rolMostrado}
                                </p>
                            </div>
                        </div>
                    </div>
                </header>

                <div className="flex-1 flex flex-col">{children}</div>
            </div>
        </div>
    );
}

function AppShellFallback({ children }: { children: React.ReactNode }) {
    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
            <div className="flex-1 flex flex-col">{children}</div>
        </div>
    );
}

/**
 * Shell principal de Capit@l Humano con Sidebar oscuro fijo, Topbar con
 * breadcrumbs dinámicos e indicador de sesión real. En rutas de foco
 * (/login y /cuestionario) oculta el sidebar del consultor.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
    return (
        <Suspense fallback={<AppShellFallback>{children}</AppShellFallback>}>
            <AppShellContenido>{children}</AppShellContenido>
        </Suspense>
    );
}
