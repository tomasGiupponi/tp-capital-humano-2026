package com.grupo_3.tp_capital_humano.application.dto;

import java.util.List;
import java.util.UUID;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO que representa un bloque pendiente del cuestionario para su resolución secuencial (CU 26).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BloqueCuestionarioDTO {

    private UUID bloqueId;
    private int nroBloque;
    private int totalBloques;
    private int cantidadPreguntas;
    private boolean contestado;
    private boolean ultimoBloque;
    private List<PreguntaCuestionarioDTO> preguntas;
}
