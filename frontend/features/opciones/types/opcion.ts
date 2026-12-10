export interface ValorOpcionDTO {
    id?: string;
    orden: number;
    descripcion: string
}

export interface OpcionRespuesta {
    codigo: string;
    nombre: string;
    descripcion: string | null;
    activa: boolean;
    valores: ValorOpcionDTO[]
}

export interface CrearOpcionRespuestaPayload {
    codigo?: string;
    nombre: string;
    descripcion?: string;
    valores: Array<{ orden: number; descripcion: string }>
}

export interface BackendErrorResponse {
    timestamp: string;
    status: number;
    error: string;
    mensaje: string;
    path: string;
    erroresValidacion?: Record<string, string>
}