import { apiFetch } from "@/lib/api";
import type {
    CandidatoItem,
    FiltrosCandidatos,
    RegistroImportacion,
} from "../types/candidato";

export async function importarCandidatosCSV(
    archivo: File
): Promise<RegistroImportacion> {
    const formData = new FormData();
    formData.append("archivo", archivo);

    return apiFetch<RegistroImportacion>(
        "/api/candidatos/importar",
        {
            method: "POST",
            body: formData,
        },
        "Error al importar el archivo CSV de candidatos."
    );
}

export async function listarCandidatos(
    filtros: FiltrosCandidatos = {}
): Promise<CandidatoItem[]> {
    const params = new URLSearchParams();

    if (filtros.apellido?.trim()) {
        params.set("apellido", filtros.apellido.trim());
    }
    if (filtros.nombre?.trim()) {
        params.set("nombre", filtros.nombre.trim());
    }
    if (typeof filtros.nroCandidato === "number" && !Number.isNaN(filtros.nroCandidato)) {
        params.set("nroCandidato", String(filtros.nroCandidato));
    }

    const query = params.toString();
    const ruta = query ? `/api/candidatos?${query}` : "/api/candidatos";

    return apiFetch<CandidatoItem[]>(
        ruta,
        { method: "GET" },
        "No se pudo obtener el listado de candidatos."
    );
}
