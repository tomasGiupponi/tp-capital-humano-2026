export interface CompetenciaCombo {
    codigo: string;
    nombre: string;
}

export interface FactorCombo {
    codigo: string;
    nombre: string;
    nroOrden?: number;
}

export interface PreguntaResumen {
    id: string;
    nombre: string;
    enunciado: string;
    codigoCompetencia: string;
    nombreCompetencia: string;
    codigoFactor: string;
    nombreFactor: string;
    codigoOpcionRespuesta: string;
    nombreOpcionRespuesta: string;
    activa: boolean;
}

export interface PaginaDTO<T> {
    contenido: T[];
    pagina: number;
    tamanio: number;
    totalElementos: number;
    totalPaginas: number;
}

export interface BajaPreguntaResponse {
    id: string;
    nombre: string;
    mensaje: string;
    fechaBaja: string;
}

export interface FiltrosPreguntas {
    codigoCompetencia?: string;
    codigoFactor?: string;
    nombre?: string;
    page?: number;
    size?: number;
}

export interface BackendErrorResponse {
    timestamp: string;
    status: number;
    error: string;
    mensaje: string;
    path: string;
    erroresValidacion?: Record<string, string>;
}
