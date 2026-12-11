package com.grupo_3.tp_capital_humano.application.dto;

import java.util.UUID;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de salida que representa un valor de opción de respuesta junto con la
 * ponderación asignada dentro de una pregunta (CU 21 y CU 22).
 */
@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class PonderacionValorResponseDTO {

    private UUID idValorOpcion;

    private Integer orden;

    private String descripcion;

    private double ponderacion;
}
