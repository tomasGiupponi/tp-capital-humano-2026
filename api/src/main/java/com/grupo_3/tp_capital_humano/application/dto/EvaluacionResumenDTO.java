package com.grupo_3.tp_capital_humano.application.dto;

import java.time.LocalDate;
import java.util.UUID;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de salida que resume cada evaluación asociada a un puesto para que el
 * consultor elija una evaluación específica o todas al emitir el Orden de Mérito (CU 28).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EvaluacionResumenDTO {

    private UUID evaluacionId;
    private LocalDate fechaCreacion;
    private boolean activa;
    private int cantidadCandidatos;
    private int cuestionariosCompletos;
}
