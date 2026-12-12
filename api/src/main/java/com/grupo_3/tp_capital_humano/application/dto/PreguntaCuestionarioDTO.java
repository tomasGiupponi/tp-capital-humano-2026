package com.grupo_3.tp_capital_humano.application.dto;

import java.util.List;
import java.util.UUID;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO que representa una pregunta asignada a un bloque del cuestionario junto con sus
 * opciones de respuesta ordenadas para el candidato (CU 26).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PreguntaCuestionarioDTO {

    private UUID preguntaSeleccionadaId;
    private UUID preguntaId;
    private int orden;
    private String enunciado;
    private String descripcion;
    private List<OpcionPreguntaCuestionarioDTO> opciones;
}
