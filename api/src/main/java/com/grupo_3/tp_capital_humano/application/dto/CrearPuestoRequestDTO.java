package com.grupo_3.tp_capital_humano.application.dto;

import java.util.ArrayList;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de entrada para dar de alta un nuevo puesto o función con sus competencias
 * requeridas y ponderaciones mínimas (CU 09).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CrearPuestoRequestDTO {

    /** Código único del puesto (máximo 20 caracteres). */
    @NotBlank(message = "El código del puesto es obligatorio.")
    @Size(max = 20, message = "El código del puesto no puede superar los 20 caracteres.")
    private String codigo;

    /** Nombre único del puesto o función (máximo 100 caracteres). */
    @NotBlank(message = "El nombre del puesto es obligatorio.")
    @Size(max = 100, message = "El nombre del puesto no puede superar los 100 caracteres.")
    private String nombre;

    /** Descripción general del puesto o función. */
    @NotBlank(message = "La descripción del puesto es obligatoria.")
    private String descripcion;

    /** Nombre de la empresa solicitante (máximo 100 caracteres). */
    @NotBlank(message = "La empresa es obligatoria.")
    @Size(max = 100, message = "La empresa no puede superar los 100 caracteres.")
    private String empresa;

    /** Características del puesto: conjunto de competencias únicas y su ponderación mínima (0..10). */
    @NotEmpty(message = "Debe asignar al menos una competencia al puesto.")
    @Valid
    @Builder.Default
    private List<PonderacionCompetenciaRequestDTO> ponderaciones = new ArrayList<>();
}
