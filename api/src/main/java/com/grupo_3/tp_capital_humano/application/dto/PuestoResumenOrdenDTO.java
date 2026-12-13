package com.grupo_3.tp_capital_humano.application.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de salida con el resumen de un puesto y los contadores de candidatos y
 * cuestionarios completos para la grilla de búsqueda del CU 28.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PuestoResumenOrdenDTO {

    private String codigo;
    private String nombre;
    private String empresa;
    private int cantidadEvaluaciones;
    private int cantidadCandidatos;
    private int evaluacionesCompletas;
}
