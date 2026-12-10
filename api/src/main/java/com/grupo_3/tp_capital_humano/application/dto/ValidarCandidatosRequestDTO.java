package com.grupo_3.tp_capital_humano.application.dto;

import java.util.List;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de entrada para validar que los candidatos seleccionados no posean
 * cuestionarios activos o en proceso antes de continuar el CU 25 (Flujo 6.A).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ValidarCandidatosRequestDTO {

    @NotEmpty(message = "Debe seleccionar al menos un candidato para evaluar")
    private List<@NotNull(message = "El número de candidato no puede ser nulo") Integer> nrosCandidatos;
}
