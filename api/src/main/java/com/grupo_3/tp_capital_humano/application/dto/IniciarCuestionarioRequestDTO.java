package com.grupo_3.tp_capital_humano.application.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de entrada para solicitar el ingreso o reingreso a un cuestionario mediante su clave única (CU 26).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class IniciarCuestionarioRequestDTO {

    @NotBlank(message = "La clave del cuestionario es obligatoria.")
    @Size(min = 8, max = 10, message = "La clave del cuestionario debe tener entre 8 y 10 caracteres.")
    private String clave;
}
