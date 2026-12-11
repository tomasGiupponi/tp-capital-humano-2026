package com.grupo_3.tp_capital_humano.application.dto;

import java.util.UUID;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de entrada que asocia un valor de opción de respuesta con su ponderación
 * dentro de una pregunta (CU 21 y CU 22).
 */
@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class PonderacionValorRequestDTO {

    @NotNull(message = "El valor de opción es obligatorio")
    private UUID idValorOpcion;

    @NotNull(message = "La ponderación es obligatoria")
    @DecimalMin(value = "0.0", message = "La ponderación no puede ser negativa")
    @DecimalMax(value = "10.0", message = "La ponderación no puede superar 10")
    private Double ponderacion;
}
