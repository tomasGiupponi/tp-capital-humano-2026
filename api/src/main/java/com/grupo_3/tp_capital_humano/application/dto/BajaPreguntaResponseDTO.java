package com.grupo_3.tp_capital_humano.application.dto;

import java.time.LocalDateTime;
import java.util.UUID;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de respuesta al dar de baja lógica una pregunta (CU 23).
 */
@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class BajaPreguntaResponseDTO {

    private UUID id;

    private String nombre;

    private String mensaje;

    private LocalDateTime fechaBaja;
}
