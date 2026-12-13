export type TipoAcceso = "CONSULTOR" | "CANDIDATO";

export type TipoDocumento = "DNI" | "LE" | "LC" | "PP";

export interface CredencialesConsultorPayload {
    tipoAcceso: "CONSULTOR";
    usuario: string;
    password: string;
}

export interface CredencialesCandidatoPayload {
    tipoAcceso: "CANDIDATO";
    tipoDocumento: TipoDocumento;
    nroDocumento: string;
    clave: string;
}

export type CredencialesLoginPayload =
    | CredencialesConsultorPayload
    | CredencialesCandidatoPayload;

export interface ResultadoLoginResponse {
    autenticado: boolean;
    tipoAcceso: TipoAcceso;
    consultorId?: string | null;
    nombreUsuario?: string | null;
    cuestionarioId?: string | null;
    claveCuestionario?: string | null;
}
