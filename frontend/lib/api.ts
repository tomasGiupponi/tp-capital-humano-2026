/**
 * Estructura de error uniforme devuelta por {@code GlobalExceptionHandler} en el backend.
 */
export interface BackendErrorResponse {
    timestamp: string;
    status: number;
    error: string;
    mensaje: string;
    path: string;
    erroresValidacion?: Record<string, string>;
}

/**
 * Error tipado emitido por el cliente HTTP cuando el backend responde con un
 * código de estado fuera del rango 2xx.
 */
export class ApiError extends Error {
    readonly status: number;
    readonly error: string;
    readonly path?: string;
    readonly erroresValidacion?: Record<string, string>;

    constructor(
        mensaje: string,
        status: number,
        error = "Error",
        path?: string,
        erroresValidacion?: Record<string, string>
    ) {
        super(mensaje);
        this.name = "ApiError";
        this.status = status;
        this.error = error;
        this.path = path;
        this.erroresValidacion = erroresValidacion;
    }
}

export const API_BASE_URL = (
    process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080"
).replace(/\/+$/, "");

function construirUrl(path: string): string {
    if (/^https?:\/\//i.test(path)) {
        return path;
    }
    const rutaNormalizada = path.startsWith("/") ? path : `/${path}`;
    return `${API_BASE_URL}${rutaNormalizada}`;
}

async function parsearErrorBackend(
    res: Response,
    mensajePorDefecto: string
): Promise<ApiError> {
    try {
        const data = (await res.json()) as Partial<BackendErrorResponse> | null;
        if (data && typeof data === "object") {
            const detalles = data.erroresValidacion
                ? Object.values(data.erroresValidacion).filter(
                      (valor): valor is string => Boolean(valor && valor.trim())
                  )
                : [];
            const mensajeBase = data.mensaje?.trim() || mensajePorDefecto;
            const mensajeFinal =
                detalles.length > 0
                    ? `${mensajeBase}: ${detalles.join(" · ")}`
                    : mensajeBase;

            return new ApiError(
                mensajeFinal,
                data.status ?? res.status,
                data.error ?? res.statusText,
                data.path,
                data.erroresValidacion
            );
        }
    } catch {
        // Si el cuerpo no es JSON válido, se usa el mensaje por defecto.
    }

    return new ApiError(mensajePorDefecto, res.status, res.statusText);
}

/**
 * Wrapper tipado sobre {@code fetch} para consumir la API REST de Spring Boot.
 * Agrega automáticamente {@code Content-Type: application/json} cuando el cuerpo
 * no es {@code FormData} y traduce los errores de {@code GlobalExceptionHandler}.
 */
export async function apiFetch<T>(
    path: string,
    init?: RequestInit,
    mensajeErrorPorDefecto = "Ocurrió un error al comunicarse con el servidor."
): Promise<T> {
    const headers = new Headers(init?.headers);
    const esFormData =
        typeof FormData !== "undefined" && init?.body instanceof FormData;

    if (!esFormData && init?.body && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
    }

    let response: Response;
    try {
        response = await fetch(construirUrl(path), {
            ...init,
            headers,
        });
    } catch {
        throw new ApiError(
            "No se pudo conectar con el servidor. Verificá que el backend esté en ejecución en " +
                API_BASE_URL +
                ".",
            0,
            "NetworkError"
        );
    }

    if (!response.ok) {
        throw await parsearErrorBackend(response, mensajeErrorPorDefecto);
    }

    if (response.status === 204) {
        return undefined as T;
    }

    const texto = await response.text();
    if (!texto.trim()) {
        return undefined as T;
    }

    return JSON.parse(texto) as T;
}

/**
 * Extrae un mensaje legible de cualquier error capturado en la capa de UI.
 */
export function extraerMensajeError(
    error: unknown,
    fallback = "Ocurrió un error inesperado."
): string {
    if (error instanceof Error && error.message.trim()) {
        return error.message;
    }
    return fallback;
}
