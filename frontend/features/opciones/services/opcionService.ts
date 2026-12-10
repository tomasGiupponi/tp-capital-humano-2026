import type {
    BackendErrorResponse,
    CrearOpcionRespuestaPayload,
    OpcionRespuesta,
} from "../types/opcion";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";
const OPCIONES_ENDPOINT = `${API_BASE_URL}/api/opciones-respuesta`;

async function ejecutarFetch(url: string, init?: RequestInit): Promise<Response> {
    try {
        return await fetch(url, init);
    } catch {
        throw new Error(
            "No se pudo conectar con el servidor."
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

export async function buscarOpciones(nombre?: string): Promise<OpcionRespuesta[]> {
    const filtro = nombre?.trim();
    const query = filtro ? `?nombre=${encodeURIComponent(filtro)}` : "";

    const res = await ejecutarFetch(`${OPCIONES_ENDPOINT}${query}`);

    if (!res.ok) {
        throw new Error(
            await extraerMensajeError(res, "Error al buscar las opciones de respuesta.")
        );
    }

    return (await res.json()) as OpcionRespuesta[];
}

export async function crearOpcion(
    payload: CrearOpcionRespuestaPayload
): Promise<OpcionRespuesta> {
    const res = await ejecutarFetch(OPCIONES_ENDPOINT, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
    });

    if (!res.ok) {
        throw new Error(
            await extraerMensajeError(res, "Error al crear la opción de respuesta.")
        );
    }

    return (await res.json()) as OpcionRespuesta;
}
