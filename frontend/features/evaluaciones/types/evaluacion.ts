export type TipoDocumento = "DNI" | "LE" | "LC" | "PP";
export type TipoCompetencia = "TECNICA" | "ACTITUDINAL";
export type NombreEstadoCuestionario =
    | "ACTIVO"
    | "EN_PROCESO"
    | "COMPLETO"
    | "INCOMPLETO"
    | "SIN_CONTESTAR";

export interface CandidatoResumen {
    nroCandidato: number;
    apellido: string;
    nombre: string;
    tipoDocumento: TipoDocumento;
    nroDocumento: string;
    email: string;
}

export interface CompetenciaRequerida {
    codigo: string;
    nombre: string;
    tipoCompetencia: TipoCompetencia;
    ponderacionMinima: number;
    cantidadFactoresEvaluables: number;
    evaluable: boolean;
}

export interface PuestoEvaluacion {
    codigo: string;
    nombre: string;
    descripcion: string | null;
    empresa: string;
    evaluable: boolean;
    competencias: CompetenciaRequerida[];
}

export interface ClaveCandidato {
    cuestionarioId: string;
    nroCandidato: number;
    apellido: string;
    nombre: string;
    tipoDocumento: TipoDocumento;
    nroDocumento: string;
    clave: string;
    estado: NombreEstadoCuestionario;
    cantidadBloques: number;
}

export interface EvaluacionCreadaResponse {
    evaluacionId: string;
    codigoPuesto: string;
    nombrePuesto: string;
    empresa: string;
    fechaCreacion: string;
    cantidadCuestionarios: number;
    cuestionarios: ClaveCandidato[];
}

export interface FiltrosCandidato {
    apellido?: string;
    nombre?: string;
    nroCandidato?: string;
}

export interface BackendErrorResponse {
    timestamp: string;
    status: number;
    error: string;
    mensaje: string;
    path: string;
    erroresValidacion?: Record<string, string>;
}
