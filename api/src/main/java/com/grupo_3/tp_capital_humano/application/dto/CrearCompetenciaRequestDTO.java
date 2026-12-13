package com.grupo_3.tp_capital_humano.application.dto;

import com.grupo_3.tp_capital_humano.domain.model.enums.TipoCompetencia;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de entrada para dar de alta una nueva competencia en el catálogo (CU 13).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CrearCompetenciaRequestDTO {

    /** Código único de la competencia (máximo 20 caracteres). */
    @NotBlank(message = "El código de la competencia es obligatorio.")
    @Size(max = 20, message = "El código de la competencia no puede superar los 20 caracteres.")
    private String codigo;

    /** Nombre único de la competencia (máximo 100 caracteres). */
    @NotBlank(message = "El nombre de la competencia es obligatorio.")
    @Size(max = 100, message = "El nombre de la competencia no puede superar los 100 caracteres.")
    private String nombre;

    /** Descripción de la competencia. */
    @NotBlank(message = "La descripción de la competencia es obligatoria.")
    private String descripcion;

    /** Tipo de competencia ({@code TECNICA} o {@code ACTITUDINAL}). */
    @NotNull(message = "El tipo de competencia es obligatorio.")
    private TipoCompetencia tipo;
}
