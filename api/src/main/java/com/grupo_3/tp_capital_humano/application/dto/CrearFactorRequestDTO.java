package com.grupo_3.tp_capital_humano.application.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de entrada para dar de alta un nuevo factor dentro de una competencia (CU 17).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CrearFactorRequestDTO {

    /** Código único del factor (máximo 20 caracteres). */
    @NotBlank(message = "El código del factor es obligatorio.")
    @Size(max = 20, message = "El código del factor no puede superar los 20 caracteres.")
    private String codigo;

    /** Nombre del factor (máximo 100 caracteres). */
    @NotBlank(message = "El nombre del factor es obligatorio.")
    @Size(max = 100, message = "El nombre del factor no puede superar los 100 caracteres.")
    private String nombre;

    /** Descripción del factor. */
    @NotBlank(message = "La descripción del factor es obligatoria.")
    private String descripcion;

    /** Código de la competencia existente a la cual se asocia el factor. */
    @NotBlank(message = "La competencia es obligatoria.")
    private String codigoCompetencia;

    /** Número de orden consecutivo del factor dentro de la competencia (desde 1). */
    @NotNull(message = "El número de orden es obligatorio.")
    @Min(value = 1, message = "El número de orden debe ser mayor o igual a 1.")
    private Integer nroOrden;
}
