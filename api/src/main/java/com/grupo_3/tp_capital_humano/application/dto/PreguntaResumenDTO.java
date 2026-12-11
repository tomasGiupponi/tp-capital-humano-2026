package com.grupo_3.tp_capital_humano.application.dto;

import java.util.UUID;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de salida con el resumen de una pregunta activa para el listado de gestión (CU 20).
 */
@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class PreguntaResumenDTO {

    private UUID id;

    private String nombre;

    private String enunciado;

    private String codigoCompetencia;

    private String nombreCompetencia;

    private String codigoFactor;

    private String nombreFactor;

    private String codigoOpcionRespuesta;

    private String nombreOpcionRespuesta;

    private boolean activa;
}
