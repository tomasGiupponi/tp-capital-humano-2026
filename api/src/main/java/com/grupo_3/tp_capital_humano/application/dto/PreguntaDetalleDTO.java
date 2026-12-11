package com.grupo_3.tp_capital_humano.application.dto;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import com.grupo_3.tp_capital_humano.domain.model.enums.TipoPregunta;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de salida con el detalle completo de una pregunta de evaluación y sus
 * ponderaciones ordenadas (CU 21 y CU 22).
 */
@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class PreguntaDetalleDTO {

    private UUID id;

    private String nombre;

    private String enunciado;

    private String descripcion;

    private TipoPregunta tipoPregunta;

    private boolean activa;

    private String codigoCompetencia;

    private String nombreCompetencia;

    private String codigoFactor;

    private String nombreFactor;

    private String codigoOpcionRespuesta;

    private String nombreOpcionRespuesta;

    @Builder.Default
    private List<PonderacionValorResponseDTO> ponderaciones = new ArrayList<>();
}
