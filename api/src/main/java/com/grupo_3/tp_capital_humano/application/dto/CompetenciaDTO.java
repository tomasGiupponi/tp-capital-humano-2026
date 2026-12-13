package com.grupo_3.tp_capital_humano.application.dto;

import com.grupo_3.tp_capital_humano.domain.model.enums.TipoCompetencia;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de salida con los datos de una competencia activa (CU 12 y CU 13).
 * Compatible con los selectores en cascada de gestión de preguntas y alta de puestos.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CompetenciaDTO {

    /** Código único identificador de la competencia. */
    private String codigo;

    /** Nombre único de la competencia. */
    private String nombre;

    /** Descripción detallada de la competencia. */
    private String descripcion;

    /** Clasificación de la competencia ({@code TECNICA} o {@code ACTITUDINAL}). */
    private TipoCompetencia tipo;

    /** Indica si la competencia se encuentra activa. */
    private boolean activa;
}
