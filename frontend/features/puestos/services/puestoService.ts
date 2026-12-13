import { apiFetch } from "@/lib/api";
import type {
    CompetenciaItem,
    CrearPuestoPayload,
    PuestoItem,
} from "../types/puesto";

export async function listarCompetenciasActivas(): Promise<CompetenciaItem[]> {
    return apiFetch<CompetenciaItem[]>(
        "/api/competencias",
        { method: "GET" },
        "No se pudieron cargar las competencias disponibles."
    );
}

export async function listarPuestosActivos(): Promise<PuestoItem[]> {
    return apiFetch<PuestoItem[]>(
        "/api/puestos",
        { method: "GET" },
        "No se pudo cargar el listado de puestos."
    );
}

export async function darDeAltaPuesto(
    payload: CrearPuestoPayload
): Promise<PuestoItem> {
    return apiFetch<PuestoItem>(
        "/api/puestos",
        {
            method: "POST",
            body: JSON.stringify(payload),
        },
        "No se pudo dar de alta el puesto."
    );
}
