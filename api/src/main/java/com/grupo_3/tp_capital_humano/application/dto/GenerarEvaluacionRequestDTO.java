package com.grupo_3.tp_capital_humano.application.dto;

import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de entrada para generar y persistir una nueva evaluación de candidatos
 * para un puesto específico (CU 25).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GenerarEvaluacionRequestDTO {

    @NotBlank(message = "El código de puesto es obligatorio")
    private String codigoPuesto;

    @NotEmpty(message = "Debe seleccionar al menos un candidato para evaluar")
    private List<@NotNull(message = "El número de candidato no puede ser nulo") Integer> nrosCandidatos;
}
