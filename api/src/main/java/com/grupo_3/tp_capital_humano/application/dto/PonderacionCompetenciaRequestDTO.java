package com.grupo_3.tp_capital_humano.application.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de entrada que vincula una competencia existente con su ponderación mínima
 * requerida (rango 0 a 10) durante el alta de un puesto (CU 09).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PonderacionCompetenciaRequestDTO {

    /** Código único de la competencia requerida por el puesto. */
    @NotBlank(message = "El código de la competencia es obligatorio.")
    private String codigoCompetencia;

    /** Ponderación mínima deseada para la competencia (debe estar entre 0 y 10). */
    @NotNull(message = "La ponderación mínima es obligatoria.")
    private Double ponderacionMinima;
}
