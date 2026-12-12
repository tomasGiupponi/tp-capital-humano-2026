package com.grupo_3.tp_capital_humano.application.dto;

import java.time.LocalDateTime;
import java.util.UUID;

import com.grupo_3.tp_capital_humano.domain.model.enums.NombreEstadoCuestionario;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de respuesta al finalizar un cuestionario y persistir sus resultados por factor
 * y por competencia (CU 26).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FinalizacionCuestionarioResponseDTO {

    private UUID cuestionarioId;
    private String clave;
    private NombreEstadoCuestionario estado;
    private LocalDateTime fechaFin;
    private int cantidadCompetenciasEvaluadas;
    private int cantidadFactoresEvaluados;
    private String mensaje;
}
