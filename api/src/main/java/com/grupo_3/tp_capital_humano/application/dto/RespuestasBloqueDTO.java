package com.grupo_3.tp_capital_humano.application.dto;

import java.util.Map;
import java.util.UUID;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RespuestasBloqueDTO {
    private UUID cuestionarioId;
    private Integer bloqueNro;
    private Map<UUID, UUID> respuestas;
}
