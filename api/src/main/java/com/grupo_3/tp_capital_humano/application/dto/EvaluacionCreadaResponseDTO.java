package com.grupo_3.tp_capital_humano.application.dto;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de salida con el resumen completo de una evaluación recién generada y
 * las claves alfanuméricas asignadas a cada candidato (CU 25).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EvaluacionCreadaResponseDTO {

    private UUID evaluacionId;
    private String codigoPuesto;
    private String nombrePuesto;
    private String empresa;
    private LocalDate fechaCreacion;
    private int cantidadCuestionarios;

    @Builder.Default
    private List<ClaveCandidatoDTO> cuestionarios = new ArrayList<>();
}
