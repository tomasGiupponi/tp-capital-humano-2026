package com.grupo_3.tp_capital_humano.application.dto;

import java.util.Map;
import java.util.UUID;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de entrada con las respuestas seleccionadas por el candidato para un bloque
 * del cuestionario (CU 26).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RespuestasBloqueDTO {

    @NotNull(message = "El identificador del cuestionario es obligatorio.")
    private UUID cuestionarioId;

    @NotNull(message = "El número de bloque es obligatorio.")
    @Min(value = 1, message = "El número de bloque debe ser mayor o igual a 1.")
    private Integer bloqueNro;

    @NotEmpty(message = "Debe enviar al menos una respuesta para el bloque.")
    private Map<UUID, UUID> respuestas;
}

