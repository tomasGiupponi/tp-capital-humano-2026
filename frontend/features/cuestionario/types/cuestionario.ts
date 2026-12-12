export type NombreEstadoCuestionario =
    | "ACTIVO"
    | "EN_PROCESO"
    | "COMPLETO"
    | "INCOMPLETO"
    | "SIN_CONTESTAR";

export interface OpcionPreguntaCuestionario {
    valorOpcionId: string;
    orden: number;
    descripcion: string;
}

export interface PreguntaCuestionario {
    preguntaSeleccionadaId: string;
    preguntaId: string;
    orden: number;
    enunciado: string;
    descripcion: string | null;
    opciones: OpcionPreguntaCuestionario[];
}

export interface BloqueCuestionario {
    bloqueId: string;
    nroBloque: number;
    totalBloques: number;
    cantidadPreguntas: number;
    contestado: boolean;
    ultimoBloque: boolean;
    preguntas: PreguntaCuestionario[];
}

export interface InicioCuestionarioResponse {
    cuestionarioId: string;
    clave: string;
    estado: NombreEstadoCuestionario;
    nroCandidato: number | null;
    nombreCompletoCandidato: string;
    documentoCandidato: string;
    codigoPuesto: string | null;
    nombrePuesto: string | null;
    empresaPuesto: string | null;
    instrucciones: string;
    tiempoMaximoMinutos: number;
    tiempoRestanteSegundos: number;
    tiempoRestanteIso: string;
    cantidadAccesos: number;
    maximoAccesos: number;
    totalBloques: number;
    bloquesContestados: number;
    fechaHoraInicio: string | null;
    bloquePendiente: BloqueCuestionario;
}

export interface BloqueActualResponse {
    cuestionarioId: string;
    clave: string;
    estado: NombreEstadoCuestionario;
    tiempoRestanteSegundos: number;
    tiempoRestanteIso: string;
    totalBloques: number;
    bloquesContestados: number;
    bloqueActual: BloqueCuestionario;
}

export interface RespuestasBloquePayload {
    cuestionarioId: string;
    bloqueNro: number;
    respuestas: Record<string, string>;
}

export interface RespuestaBloqueResponse {
    cuestionarioId: string;
    clave: string;
    estado: NombreEstadoCuestionario;
    bloqueRespondidoNro: number;
    totalBloques: number;
    bloquesContestados: number;
    finalizado: boolean;
    tiempoRestanteSegundos: number;
    tiempoRestanteIso: string;
    fechaFin: string | null;
    mensaje: string;
    siguienteBloque: BloqueCuestionario | null;
}

export interface BackendErrorResponse {
    timestamp?: string;
    status?: number;
    error?: string;
    mensaje?: string;
    path?: string;
    erroresValidacion?: Record<string, string>;
}

export type MotivoBloqueoCuestionario =
    | "PLAZO_VENCIDO"
    | "MAXIMO_ACCESOS"
    | "TIEMPO_AGOTADO"
    | "YA_COMPLETADO"
    | "INCOMPLETO_PREVIO"
    | "CLAVE_NO_ENCONTRADA"
    | "VALIDACION"
    | "CONEXION";

export class ErrorIngresoCuestionario extends Error {
    readonly status: number;
    readonly motivo: MotivoBloqueoCuestionario;
    readonly titulo: string;
    readonly estadoResultante: NombreEstadoCuestionario | null;

    constructor(params: {
        mensaje: string;
        status: number;
        motivo: MotivoBloqueoCuestionario;
        titulo: string;
        estadoResultante?: NombreEstadoCuestionario | null;
    }) {
        super(params.mensaje);
        this.name = "ErrorIngresoCuestionario";
        this.status = params.status;
        this.motivo = params.motivo;
        this.titulo = params.titulo;
        this.estadoResultante = params.estadoResultante ?? null;
    }
}
