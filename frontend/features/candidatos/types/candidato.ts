export type TipoDocumento = "DNI" | "LE" | "LC" | "PP";
export type Genero = "H" | "M";

export interface RegistroImportacion {
    creados: number;
    actualizados: number;
    eliminados: number;
}

export interface CandidatoItem {
    nroCandidato: number;
    apellido: string;
    nombre: string;
    tipoDocumento: TipoDocumento;
    nroDocumento: string;
    fechaNacimiento: string;
    genero: Genero;
    nacionalidad: string;
    email: string;
    escolaridad: string;
    eliminado: boolean;
}

export interface FiltrosCandidatos {
    apellido?: string;
    nombre?: string;
    nroCandidato?: number;
}
