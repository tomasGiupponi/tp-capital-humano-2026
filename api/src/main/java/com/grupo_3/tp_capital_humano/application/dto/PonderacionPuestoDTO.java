package com.grupo_3.tp_capital_humano.application.dto;

import com.grupo_3.tp_capital_humano.domain.model.enums.TipoCompetencia;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de salida con el detalle de una competencia asignada a un puesto y su
 * ponderación mínima requerida (CU 08 y CU 09).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PonderacionPuestoDTO {

    /** Código de la competencia asociada. */
    private String codigoCompetencia;

    /** Nombre de la competencia asociada. */
    private String nombreCompetencia;

    /** Tipo de competencia ({@code TECNICA} o {@code ACTITUDINAL}). */
    private TipoCompetencia tipoCompetencia;

    /** Ponderación mínima requerida (0 a 10). */
    private double ponderacionMinima;
}
