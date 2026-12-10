package com.grupo_3.tp_capital_humano.application.dto;

import java.util.ArrayList;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de salida con la información de un puesto y el detalle de sus
 * competencias requeridas para el proceso de evaluación (CU 25).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PuestoEvaluacionDTO {

    private String codigo;
    private String nombre;
    private String descripcion;
    private String empresa;
    private boolean evaluable;

    @Builder.Default
    private List<CompetenciaRequeridaDTO> competencias = new ArrayList<>();
}
