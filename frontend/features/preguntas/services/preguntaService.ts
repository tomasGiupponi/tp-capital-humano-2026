import type { OpcionRespuesta } from "@/features/opciones/types/opcion";
import type {
    BackendErrorResponse,
    BajaPreguntaResponse,
    CompetenciaCombo,
    CrearPreguntaPayload,
    FactorCombo,
    FiltrosPreguntas,
    ModificarPreguntaPayload,
    PaginaDTO,
    PreguntaDetalle,
    PreguntaResumen,
} from "../types/pregunta";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";
const PREGUNTAS_ENDPOINT = `${API_BASE_URL}/api/preguntas`;
const COMPETENCIAS_ENDPOINT = `${API_BASE_URL}/api/competencias`;
const OPCIONES_ENDPOINT = `${API_BASE_URL}/api/opciones-respuesta`;

async function ejecutarFetch(url: string, init?: RequestInit): Promise<Response> {
    try {
        return await fetch(url, init);
    } catch {
        throw new Error(
            "No se pudo conectar con el servidor. Verificá que el backend esté en ejecución."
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

export async function buscarPreguntas(
    filtros: FiltrosPreguntas = {}
): Promise<PaginaDTO<PreguntaResumen>> {
    const params = new URLSearchParams();

    if (filtros.codigoCompetencia?.trim()) {
        params.set("codigoCompetencia", filtros.codigoCompetencia.trim());
    }
    if (filtros.codigoFactor?.trim()) {
        params.set("codigoFactor", filtros.codigoFactor.trim());
    }
    if (filtros.nombre?.trim()) {
        params.set("nombre", filtros.nombre.trim());
    }
    if (typeof filtros.page === "number") {
        params.set("page", String(filtros.page));
    }
    if (typeof filtros.size === "number") {
        params.set("size", String(filtros.size));
    }

    const query = params.toString();
    const url = query ? `${PREGUNTAS_ENDPOINT}?${query}` : PREGUNTAS_ENDPOINT;
    const res = await ejecutarFetch(url);

    if (!res.ok) {
        throw new Error(
            await extraerMensajeError(res, "Error al buscar las preguntas.")
        );
    }

    return (await res.json()) as PaginaDTO<PreguntaResumen>;
}

export async function darDeBajaPregunta(
    id: string,
    usuario = "CONSULTOR"
): Promise<BajaPreguntaResponse> {
    const query = usuario.trim()
        ? `?usuario=${encodeURIComponent(usuario.trim())}`
        : "";
    const url = `${PREGUNTAS_ENDPOINT}/${encodeURIComponent(id)}${query}`;

    const res = await ejecutarFetch(url, {
        method: "DELETE",
    });

    if (!res.ok) {
        throw new Error(
            await extraerMensajeError(res, "Error al dar de baja la pregunta.")
        );
    }

    return (await res.json()) as BajaPreguntaResponse;
}

export async function listarCompetencias(): Promise<CompetenciaCombo[]> {
    const res = await ejecutarFetch(COMPETENCIAS_ENDPOINT);

    if (!res.ok) {
        throw new Error(
            await extraerMensajeError(res, "No se pudieron cargar las competencias.")
        );
    }

    return (await res.json()) as CompetenciaCombo[];
}

export async function listarFactoresPorCompetencia(
    codigoCompetencia: string
): Promise<FactorCombo[]> {
    const url = `${COMPETENCIAS_ENDPOINT}/${encodeURIComponent(
        codigoCompetencia
    )}/factores`;
    const res = await ejecutarFetch(url);

    if (!res.ok) {
        throw new Error(
            await extraerMensajeError(
                res,
                "No se pudieron cargar los factores de la competencia."
            )
        );
    }

    return (await res.json()) as FactorCombo[];
}

export async function obtenerPreguntaPorId(id: string): Promise<PreguntaDetalle> {
    const url = `${PREGUNTAS_ENDPOINT}/${encodeURIComponent(id)}`;
    const res = await ejecutarFetch(url);

    if (!res.ok) {
        throw new Error(
            await extraerMensajeError(res, "No se pudo obtener el detalle de la pregunta.")
        );
    }

    return (await res.json()) as PreguntaDetalle;
}

export async function crearPregunta(
    payload: CrearPreguntaPayload
): Promise<PreguntaDetalle> {
    const res = await ejecutarFetch(PREGUNTAS_ENDPOINT, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
    });

    if (!res.ok) {
        throw new Error(
            await extraerMensajeError(res, "Error al crear la pregunta.")
        );
    }

    return (await res.json()) as PreguntaDetalle;
}

export async function modificarPregunta(
    id: string,
    payload: ModificarPreguntaPayload
): Promise<PreguntaDetalle> {
    const url = `${PREGUNTAS_ENDPOINT}/${encodeURIComponent(id)}`;
    const res = await ejecutarFetch(url, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
    });

    if (!res.ok) {
        throw new Error(
            await extraerMensajeError(res, "Error al modificar la pregunta.")
        );
    }

    return (await res.json()) as PreguntaDetalle;
}

export async function listarOpcionesRespuesta(): Promise<OpcionRespuesta[]> {
    const res = await ejecutarFetch(OPCIONES_ENDPOINT);

    if (!res.ok) {
        throw new Error(
            await extraerMensajeError(
                res,
                "No se pudieron cargar las opciones de respuesta."
            )
        );
    }

    return (await res.json()) as OpcionRespuesta[];
}
