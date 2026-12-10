package com.grupo_3.tp_capital_humano.application.dto;

import com.grupo_3.tp_capital_humano.domain.model.enums.TipoCompetencia;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de salida que representa una competencia requerida por un puesto junto
 * con su ponderación mínima y estado de evaluabilidad (CU 25).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CompetenciaRequeridaDTO {

    private String codigo;
    private String nombre;
    private TipoCompetencia tipoCompetencia;
    private double ponderacionMinima;
    private int cantidadFactoresEvaluables;
    private boolean evaluable;
}
