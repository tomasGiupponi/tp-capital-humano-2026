export type TipoDocumento = "DNI" | "LE" | "LC" | "PP";

export type NombreEstadoCuestionario =
    | "ACTIVO"
    | "EN_PROCESO"
    | "COMPLETO"
    | "INCOMPLETO"
    | "SIN_CONTESTAR";

export type CategoriaOrdenMerito = "APROBADO" | "NO_APROBADO" | "NO_COMPLETO";

export interface PuestoResumenOrden {
    codigo: string;
    nombre: string;
    empresa: string;
    cantidadEvaluaciones: number;
    cantidadCandidatos: number;
    evaluacionesCompletas: number;
}

export interface EvaluacionResumen {
    evaluacionId: string;
    fechaCreacion: string;
    activa: boolean;
    cantidadCandidatos: number;
    cuestionariosCompletos: number;
}

export interface ItemOrdenMerito {
    posicion: number | null;
    nroCandidato: number;
    tipoDocumento: TipoDocumento;
    nroDocumento: string;
    apellidoCandidato: string;
    nombreCandidato: string;
    puntajeObtenido: number | null;
    estadoCuestionario: NombreEstadoCuestionario;
    categoria: CategoriaOrdenMerito;
    datosAdicionales: string | null;
}

export interface OrdenMeritoReporte {
    fechaEmision: string;
    puestoCodigo: string;
    puestoNombre: string;
    empresa: string;
    evaluacionId: string | null;
    fechaEvaluacion: string | null;
    incluyeTodasLasEvaluaciones: boolean;
    aprobados: ItemOrdenMerito[];
    noAprobados: ItemOrdenMerito[];
    noCompletos: ItemOrdenMerito[];
    items: ItemOrdenMerito[];
    totalCandidatos: number;
    totalAprobados: number;
    totalNoAprobados: number;
    totalNoCompletos: number;
}

export interface FiltrosPuestoOrden {
    codigo?: string;
    nombre?: string;
    empresa?: string;
}

export interface BackendErrorResponse {
    timestamp: string;
    status: number;
    error: string;
    mensaje: string;
    path: string;
    erroresValidacion?: Record<string, string>;
}
