"use client";

import { useSyncExternalStore } from "react";

export type TipoAccesoSesion = "CONSULTOR" | "CANDIDATO";

export interface SesionUsuario {
    tipoAcceso: TipoAccesoSesion;
    consultorId?: string | null;
    nombreUsuario?: string | null;
    cuestionarioId?: string | null;
    claveCuestionario?: string | null;
}

const STORAGE_KEY = "capital_humano_sesion";
const SESION_EVENT = "capital-humano-sesion-cambio";

let ultimoRaw: string | null = null;
let ultimaSesionCache: SesionUsuario | null = null;

function leerSesionSnapshot(): SesionUsuario | null {
    if (typeof window === "undefined") {
        return null;
    }
    try {
        const raw = window.sessionStorage.getItem(STORAGE_KEY);
        if (raw === ultimoRaw) {
            return ultimaSesionCache;
        }
        ultimoRaw = raw;
        if (!raw) {
            ultimaSesionCache = null;
            return null;
        }
        ultimaSesionCache = JSON.parse(raw) as SesionUsuario;
        return ultimaSesionCache;
    } catch {
        ultimoRaw = null;
        ultimaSesionCache = null;
        return null;
    }
}

function suscribirSesion(callback: () => void): () => void {
    if (typeof window === "undefined") {
        return () => {};
    }
    const handler = () => callback();
    window.addEventListener("storage", handler);
    window.addEventListener(SESION_EVENT, handler);
    return () => {
        window.removeEventListener("storage", handler);
        window.removeEventListener(SESION_EVENT, handler);
    };
}

export function guardarSesion(sesion: SesionUsuario): void {
    if (typeof window === "undefined") {
        return;
    }
    const raw = JSON.stringify(sesion);
    window.sessionStorage.setItem(STORAGE_KEY, raw);
    ultimoRaw = raw;
    ultimaSesionCache = sesion;
    window.dispatchEvent(new Event(SESION_EVENT));
}

export function cerrarSesion(): void {
    if (typeof window === "undefined") {
        return;
    }
    window.sessionStorage.removeItem(STORAGE_KEY);
    ultimoRaw = null;
    ultimaSesionCache = null;
    window.dispatchEvent(new Event(SESION_EVENT));
}

export function obtenerSesionActual(): SesionUsuario | null {
    return leerSesionSnapshot();
}

export function useSesion(): SesionUsuario | null {
    return useSyncExternalStore(
        suscribirSesion,
        leerSesionSnapshot,
        () => null
    );
}

function suscribirMontaje(): () => void {
    return () => {};
}

/**
 * Indica de forma segura para SSR/hidratación que el componente ya está
 * ejecutándose en el navegador y puede leer `sessionStorage`.
 */
export function useClienteMontado(): boolean {
    return useSyncExternalStore(
        suscribirMontaje,
        () => true,
        () => false
    );
}
