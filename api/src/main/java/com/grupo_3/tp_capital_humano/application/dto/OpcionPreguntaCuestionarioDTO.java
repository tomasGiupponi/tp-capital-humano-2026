package com.grupo_3.tp_capital_humano.application.dto;

import java.util.UUID;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO que expone al candidato un valor seleccionable dentro de la escala de respuesta
 * de una pregunta del cuestionario, sin exponer su ponderación interna (CU 26).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OpcionPreguntaCuestionarioDTO {

    private UUID valorOpcionId;
    private int orden;
    private String descripcion;
}
