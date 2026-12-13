export type TipoCompetencia = "TECNICA" | "ACTITUDINAL";

export interface CompetenciaItem {
    codigo: string;
    nombre: string;
    descripcion: string;
    tipo: TipoCompetencia;
    activa: boolean;
}

export interface PonderacionCompetenciaPayload {
    codigoCompetencia: string;
    ponderacionMinima: number;
}

export interface CrearPuestoPayload {
    codigo: string;
    nombre: string;
    descripcion: string;
    empresa: string;
    ponderaciones: PonderacionCompetenciaPayload[];
}

export interface PonderacionPuestoItem {
    codigoCompetencia: string;
    nombreCompetencia: string;
    tipoCompetencia: TipoCompetencia;
    ponderacionMinima: number;
}

export interface PuestoItem {
    codigo: string;
    nombre: string;
    descripcion: string;
    empresa: string;
    activo: boolean;
    ponderaciones: PonderacionPuestoItem[];
}
