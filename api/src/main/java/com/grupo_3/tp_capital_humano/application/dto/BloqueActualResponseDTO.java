package com.grupo_3.tp_capital_humano.application.dto;

import java.util.UUID;

import com.grupo_3.tp_capital_humano.domain.model.enums.NombreEstadoCuestionario;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de respuesta con el bloque pendiente actual de un cuestionario en curso
 * y su tiempo restante disponible (CU 26).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BloqueActualResponseDTO {

    private UUID cuestionarioId;
    private String clave;
    private NombreEstadoCuestionario estado;
    private long tiempoRestanteSegundos;
    private String tiempoRestanteIso;
    private int totalBloques;
    private int bloquesContestados;
    private BloqueCuestionarioDTO bloqueActual;
}
