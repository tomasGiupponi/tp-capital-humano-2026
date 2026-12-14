import {
    ErrorIngresoCuestionario,
    type BackendErrorResponse,
    type BloqueActualResponse,
    type InicioCuestionarioResponse,
    type RespuestaBloqueResponse,
    type RespuestasBloquePayload,
} from "../types/cuestionario";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";
const CUESTIONARIOS_ENDPOINT = `${API_BASE_URL}/api/cuestionarios`;

// Wrapper de fetch para mostrar un mensaje claro si el backend está apagado
async function ejecutarFetch(url: string, init?: RequestInit): Promise<Response> {
    try {
        return await fetch(url, init);
    } catch {
        throw new ErrorIngresoCuestionario({
            status: 0,
            motivo: "CONEXION",
            titulo: "Sin conexión con el servidor",
            mensaje:
                "No se pudo conectar con el servidor. Verificá que el backend esté en ejecución en el puerto 8080.",
        });
    }
}

// Traduce el JSON de error del GlobalExceptionHandler a un motivo claro para la pantalla
async function construirErrorCuestionario(
    res: Response,
    mensajePorDefecto: string
): Promise<ErrorIngresoCuestionario> {
    let backendError: Partial<BackendErrorResponse> | null = null;
    try {
        backendError = (await res.json()) as Partial<BackendErrorResponse> | null;
    } catch {
        backendError = null;
    }

    const detalles = backendError?.erroresValidacion
        ? Object.values(backendError.erroresValidacion).filter(
              (detalle): detalle is string => Boolean(detalle && detalle.trim())
          )
        : [];

    const mensajeBase = backendError?.mensaje?.trim() || mensajePorDefecto;
    const mensajeFinal =
        detalles.length > 0 ? `${mensajeBase}: ${detalles.join(" · ")}` : mensajeBase;

    if (res.status === 404) {
        return new ErrorIngresoCuestionario({
            status: 404,
            motivo: "CLAVE_NO_ENCONTRADA",
            titulo: "Recurso de cuestionario no encontrado",
            mensaje: mensajeFinal,
        });
    }

    if (res.status === 400) {
        return new ErrorIngresoCuestionario({
            status: 400,
            motivo: "VALIDACION",
            titulo: "Datos incompletos o inválidos",
            mensaje: mensajeFinal,
        });
    }

    const textoNormalizado = mensajeFinal.toLowerCase();

    if (textoNormalizado.includes("sin_contestar") || textoNormalizado.includes("vigencia")) {
        return new ErrorIngresoCuestionario({
            status: res.status,
            motivo: "PLAZO_VENCIDO",
            titulo: "Plazo de activación expirado",
            mensaje: mensajeFinal,
            estadoResultante: "SIN_CONTESTAR",
        });
    }

    if (
        textoNormalizado.includes("límite máximo de accesos") ||
        textoNormalizado.includes("máximo de accesos")
    ) {
        return new ErrorIngresoCuestionario({
            status: res.status,
            motivo: "MAXIMO_ACCESOS",
            titulo: "Límite máximo de accesos alcanzado",
            mensaje: mensajeFinal,
            estadoResultante: "INCOMPLETO",
        });
    }

    if (textoNormalizado.includes("tiempo máximo de resolución")) {
        return new ErrorIngresoCuestionario({
            status: res.status,
            motivo: "TIEMPO_AGOTADO",
            titulo: "Tiempo máximo de resolución agotado",
            mensaje: mensajeFinal,
            estadoResultante: "INCOMPLETO",
        });
    }

    if (textoNormalizado.includes("completado y entregado")) {
        return new ErrorIngresoCuestionario({
            status: res.status,
            motivo: "YA_COMPLETADO",
            titulo: "Cuestionario ya completado",
            mensaje: mensajeFinal,
            estadoResultante: "COMPLETO",
        });
    }

    return new ErrorIngresoCuestionario({
        status: res.status,
        motivo: "INCOMPLETO_PREVIO",
        titulo: "Cuestionario bloqueado",
        mensaje: mensajeFinal,
        estadoResultante: textoNormalizado.includes("incompleto") ? "INCOMPLETO" : null,
    });
}

// Llama al POST /previsualizar para validar la clave y mostrar instrucciones sin iniciar el reloj
export async function previsualizarCuestionarioPorClave(
    clave: string
): Promise<InicioCuestionarioResponse> {
    const res = await ejecutarFetch(`${CUESTIONARIOS_ENDPOINT}/previsualizar`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ clave: clave.trim().toUpperCase() }),
    });

    if (!res.ok) {
        throw await construirErrorCuestionario(
            res,
            "No fue posible acceder al cuestionario solicitado."
        );
    }

    return (await res.json()) as InicioCuestionarioResponse;
}

// Llama al POST /iniciar al aceptar las instrucciones: inicia el tiempo y registra el acceso
export async function iniciarCuestionarioPorClave(
    clave: string
): Promise<InicioCuestionarioResponse> {
    const res = await ejecutarFetch(`${CUESTIONARIOS_ENDPOINT}/iniciar`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ clave: clave.trim().toUpperCase() }),
    });

    if (!res.ok) {
        throw await construirErrorCuestionario(
            res,
            "No fue posible acceder al cuestionario solicitado."
        );
    }

    return (await res.json()) as InicioCuestionarioResponse;
}

// Trae el bloque pendiente actual si hace falta refrescar la pantalla
export async function obtenerBloqueActual(
    cuestionarioId: string
): Promise<BloqueActualResponse> {
    const res = await ejecutarFetch(
        `${CUESTIONARIOS_ENDPOINT}/${encodeURIComponent(cuestionarioId)}/bloque-actual`
    );

    if (!res.ok) {
        throw await construirErrorCuestionario(
            res,
            "No fue posible obtener el bloque pendiente del cuestionario."
        );
    }

    return (await res.json()) as BloqueActualResponse;
}

// Manda las respuestas del bloque actual y recibe el siguiente bloque o el cierre final
export async function responderBloqueCuestionario(
    payload: RespuestasBloquePayload
): Promise<RespuestaBloqueResponse> {
    const res = await ejecutarFetch(`${CUESTIONARIOS_ENDPOINT}/bloques/responder`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
    });

    if (!res.ok) {
        throw await construirErrorCuestionario(
            res,
            "No se pudieron guardar las respuestas del bloque actual."
        );
    }

    return (await res.json()) as RespuestaBloqueResponse;
}
