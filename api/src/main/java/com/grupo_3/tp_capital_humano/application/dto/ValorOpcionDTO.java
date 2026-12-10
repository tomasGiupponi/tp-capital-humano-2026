package com.grupo_3.tp_capital_humano.application.dto;

import java.util.UUID;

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
 * DTO que representa un valor individual dentro de un conjunto de opciones de respuesta
 * (CU 24 y CU 29), incluyendo su orden de visualización y descripción.
 */
@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ValorOpcionDTO {

    /** Identificador único del valor de opción (nulo en solicitudes de alta, presente en respuestas). */
    private UUID id;

    /** Posición del valor dentro del conjunto (debe ser consecutivo comenzando en 1). */
    @NotNull(message = "El orden es obligatorio")
    @Min(value = 1, message = "El orden debe ser mayor a 0")
    private Integer orden;

    @NotBlank(message = "La descripción del valor es obligatoria")
    @Size(max = 150, message = "La descripción no puede superar los 150 caracteres")
    private String descripcion;
}
