package com.grupo_3.tp_capital_humano.application.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de salida con los datos de un factor perteneciente a una competencia (CU 16 y CU 17).
 * Compatible con los combos en cascada de gestión de preguntas.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FactorDTO {

    /** Código único identificador del factor. */
    private String codigo;

    /** Nombre del factor. */
    private String nombre;

    /** Descripción del factor. */
    private String descripcion;

    /** Número de orden consecutivo dentro de la competencia. */
    private int nroOrden;

    /** Código de la competencia a la que pertenece el factor. */
    private String codigoCompetencia;

    /** Nombre de la competencia a la que pertenece el factor. */
    private String nombreCompetencia;

    /** Indica si el factor se encuentra activo. */
    private boolean activo;
}
