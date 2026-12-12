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
 * DTO de respuesta al enviar las respuestas de un bloque del cuestionario (CU 26).
 * Si existen bloques pendientes devuelve el siguiente; si era el último bloque,
 * informa la finalización exitosa y el cierre del cuestionario.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RespuestaBloqueResponseDTO {

    private UUID cuestionarioId;
    private String clave;
    private NombreEstadoCuestionario estado;
    private int bloqueRespondidoNro;
    private int totalBloques;
    private int bloquesContestados;
    private boolean finalizado;
    private long tiempoRestanteSegundos;
    private String tiempoRestanteIso;
    private LocalDateTime fechaFin;
    private String mensaje;
    private BloqueCuestionarioDTO siguienteBloque;
}
