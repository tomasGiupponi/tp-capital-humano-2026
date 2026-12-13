package com.grupo_3.tp_capital_humano.application.dto;

import java.util.ArrayList;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de salida con el detalle de un puesto o función y las competencias con
 * sus ponderaciones mínimas asignadas (CU 08 y CU 09).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PuestoDTO {

    /** Código único del puesto. */
    private String codigo;

    /** Nombre del puesto o función. */
    private String nombre;

    /** Descripción del puesto. */
    private String descripcion;

    /** Empresa asociada al puesto. */
    private String empresa;

    /** Indica si el puesto se encuentra activo. */
    private boolean activo;

    /** Lista de competencias requeridas y su ponderación mínima. */
    @Builder.Default
    private List<PonderacionPuestoDTO> ponderaciones = new ArrayList<>();
}
