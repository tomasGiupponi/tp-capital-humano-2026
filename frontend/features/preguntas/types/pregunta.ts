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

export interface PonderacionValor {
    idValorOpcion: string;
    orden: number;
    descripcion: string;
    ponderacion: number;
}

export interface PreguntaDetalle {
    id: string;
    nombre: string;
    enunciado: string;
    descripcion: string | null;
    tipoPregunta: string;
    activa: boolean;
    codigoCompetencia: string;
    nombreCompetencia: string;
    codigoFactor: string;
    nombreFactor: string;
    codigoOpcionRespuesta: string;
    nombreOpcionRespuesta: string;
    ponderaciones: PonderacionValor[];
}

export interface PonderacionValorPayload {
    idValorOpcion: string;
    ponderacion: number;
}

export interface CrearPreguntaPayload {
    codigoCompetencia: string;
    codigoFactor: string;
    nombre: string;
    enunciado: string;
    descripcion?: string;
    codigoOpcionRespuesta: string;
    ponderaciones: PonderacionValorPayload[];
}

export interface ModificarPreguntaPayload {
    nombre: string;
    enunciado: string;
    descripcion?: string;
    codigoOpcionRespuesta: string;
    ponderaciones: PonderacionValorPayload[];
}

export interface BackendErrorResponse {
    timestamp: string;
    status: number;
    error: string;
    mensaje: string;
    path: string;
    erroresValidacion?: Record<string, string>;
}
