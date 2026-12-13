import type {
    BackendErrorResponse,
    CandidatoResumen,
    EvaluacionCreadaResponse,
    FiltrosCandidato,
    PuestoEvaluacion,
} from "../types/evaluacion";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";
const EVALUACIONES_ENDPOINT = `${API_BASE_URL}/api/evaluaciones`;

async function ejecutarFetch(url: string, init?: RequestInit): Promise<Response> {
    try {
        return await fetch(url, init);
    } catch {
        throw new Error(
            "No se pudo conectar con el servidor. Verificá que el backend esté corriendo en http://localhost:8080."
        );
    }
}

async function extraerMensajeError(
    res: Response,
    mensajePorDefecto: string
): Promise<string> {
    try {
        const backendError = (await res.json()) as Partial<BackendErrorResponse> | null;
        if (!backendError) {
            return mensajePorDefecto;
        }

        const detalles = backendError.erroresValidacion
            ? Object.values(backendError.erroresValidacion).filter(
                  (detalle): detalle is string => Boolean(detalle && detalle.trim())
              )
            : [];

        const mensajeBase = backendError.mensaje?.trim() || mensajePorDefecto;
        if (detalles.length > 0) {
            return `${mensajeBase}: ${detalles.join(" · ")}`;
        }

        return mensajeBase;
    } catch {
        return mensajePorDefecto;
    }
}

export async function buscarCandidatos(
    filtros?: FiltrosCandidato
): Promise<CandidatoResumen[]> {
    const params = new URLSearchParams();
    if (filtros?.apellido?.trim()) {
        params.set("apellido", filtros.apellido.trim());
    }
    if (filtros?.nombre?.trim()) {
        params.set("nombre", filtros.nombre.trim());
    }
    if (filtros?.nroCandidato?.trim()) {
        params.set("nroCandidato", filtros.nroCandidato.trim());
    }

    const query = params.toString() ? `?${params.toString()}` : "";
    const res = await ejecutarFetch(`${EVALUACIONES_ENDPOINT}/candidatos${query}`);

    if (!res.ok) {
        throw new Error(
            await extraerMensajeError(res, "Error al buscar los candidatos.")
        );
    }

    return (await res.json()) as CandidatoResumen[];
}

export async function validarCandidatos(
    nrosCandidatos: number[]
): Promise<CandidatoResumen[]> {
    const res = await ejecutarFetch(`${EVALUACIONES_ENDPOINT}/validar-candidatos`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ nrosCandidatos }),
    });

    if (!res.ok) {
        throw new Error(
            await extraerMensajeError(
                res,
                "No se pudo validar la selección de candidatos."
            )
        );
    }

    return (await res.json()) as CandidatoResumen[];
}

export async function listarPuestos(): Promise<PuestoEvaluacion[]> {
    const res = await ejecutarFetch(`${EVALUACIONES_ENDPOINT}/puestos`);

    if (!res.ok) {
        throw new Error(
            await extraerMensajeError(res, "Error al cargar el listado de puestos.")
        );
    }

    return (await res.json()) as PuestoEvaluacion[];
}

export async function validarPuesto(
    codigoPuesto: string
): Promise<PuestoEvaluacion> {
    const res = await ejecutarFetch(
        `${EVALUACIONES_ENDPOINT}/puestos/${encodeURIComponent(codigoPuesto)}/validar`
    );

    if (!res.ok) {
        throw new Error(
            await extraerMensajeError(
                res,
                "El puesto seleccionado no cumple las condiciones para ser evaluado."
            )
        );
    }

    return (await res.json()) as PuestoEvaluacion;
}

export async function generarEvaluacion(
    codigoPuesto: string,
    nrosCandidatos: number[]
): Promise<EvaluacionCreadaResponse> {
    const res = await ejecutarFetch(EVALUACIONES_ENDPOINT, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ codigoPuesto, nrosCandidatos }),
    });

    if (!res.ok) {
        throw new Error(
            await extraerMensajeError(
                res,
                "Ocurrió un error al generar la evaluación."
            )
        );
    }

    return (await res.json()) as EvaluacionCreadaResponse;
}

function extraerNombreArchivo(contentDisposition: string | null): string {
    if (!contentDisposition) {
        return "claves-evaluacion.xls";
    }

    const utf8Match = /filename\*=UTF-8''([^;\n]+)/i.exec(contentDisposition);
    if (utf8Match?.[1]) {
        return decodeURIComponent(utf8Match[1].replace(/["']/g, "").trim());
    }

    const simpleMatch = /filename="?([^";\n]+)"?/i.exec(contentDisposition);
    if (simpleMatch?.[1]) {
        return simpleMatch[1].trim();
    }

    return "claves-evaluacion.xls";
}

export async function exportarClavesExcel(
    evaluacionId: string
): Promise<{ blob: Blob; nombreArchivo: string }> {
    const res = await ejecutarFetch(
        `${EVALUACIONES_ENDPOINT}/${encodeURIComponent(evaluacionId)}/claves-excel`
    );

    if (!res.ok) {
        throw new Error(
            await extraerMensajeError(
                res,
                "No se pudo exportar el archivo Excel de claves."
            )
        );
    }

    const blob = await res.blob();
    const nombreArchivo = extraerNombreArchivo(
        res.headers.get("Content-Disposition")
    );

    return { blob, nombreArchivo };
}
