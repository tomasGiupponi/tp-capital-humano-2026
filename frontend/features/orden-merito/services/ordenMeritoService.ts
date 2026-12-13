import type {
    BackendErrorResponse,
    EvaluacionResumen,
    FiltrosPuestoOrden,
    OrdenMeritoReporte,
    PuestoResumenOrden,
} from "../types/ordenMerito";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";
const ORDEN_MERITO_ENDPOINT = `${API_BASE_URL}/api/orden-merito`;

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

export async function buscarPuestosOrdenMerito(
    filtros?: FiltrosPuestoOrden
): Promise<PuestoResumenOrden[]> {
    const params = new URLSearchParams();
    if (filtros?.codigo?.trim()) {
        params.set("codigo", filtros.codigo.trim());
    }
    if (filtros?.nombre?.trim()) {
        params.set("nombre", filtros.nombre.trim());
    }
    if (filtros?.empresa?.trim()) {
        params.set("empresa", filtros.empresa.trim());
    }

    const query = params.toString() ? `?${params.toString()}` : "";
    const res = await ejecutarFetch(`${ORDEN_MERITO_ENDPOINT}/puestos${query}`);

    if (!res.ok) {
        throw new Error(
            await extraerMensajeError(res, "Error al consultar los puestos.")
        );
    }

    return (await res.json()) as PuestoResumenOrden[];
}

export async function obtenerEvaluacionesDePuesto(
    codigoPuesto: string
): Promise<EvaluacionResumen[]> {
    const res = await ejecutarFetch(
        `${ORDEN_MERITO_ENDPOINT}/puesto/${encodeURIComponent(codigoPuesto)}/evaluaciones`
    );

    if (!res.ok) {
        throw new Error(
            await extraerMensajeError(
                res,
                "No se pudieron obtener las evaluaciones del puesto."
            )
        );
    }

    return (await res.json()) as EvaluacionResumen[];
}

export async function emitirOrdenMerito(
    codigoPuesto: string,
    evaluacionIds?: string[]
): Promise<OrdenMeritoReporte> {
    const params = new URLSearchParams();
    if (evaluacionIds && evaluacionIds.length > 0) {
        evaluacionIds.forEach((id) => params.append("evaluacionIds", id));
    }
    const query = params.toString() ? `?${params.toString()}` : "";

    const res = await ejecutarFetch(
        `${ORDEN_MERITO_ENDPOINT}/puesto/${encodeURIComponent(codigoPuesto)}${query}`
    );

    if (!res.ok) {
        throw new Error(
            await extraerMensajeError(res, "Error al emitir el orden de mérito.")
        );
    }

    return (await res.json()) as OrdenMeritoReporte;
}
