package com.grupo_3.tp_capital_humano.application.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de entrada para dar de alta una nueva pregunta de evaluación (CU 21).
 */
@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class CrearPreguntaRequestDTO {

    @NotBlank(message = "La competencia es obligatoria")
    private String codigoCompetencia;

    @NotBlank(message = "El factor es obligatorio")
    private String codigoFactor;

    @NotBlank(message = "El nombre de la pregunta es obligatorio")
    @Size(max = 100, message = "El nombre no puede superar los 100 caracteres")
    private String nombre;

    @NotBlank(message = "El enunciado de la pregunta es obligatorio")
    private String enunciado;

    private String descripcion;

    @NotBlank(message = "La opción de respuesta es obligatoria")
    private String codigoOpcionRespuesta;

    @NotEmpty(message = "Debe asignar ponderaciones a la opción de respuesta")
    @Valid
    private List<PonderacionValorRequestDTO> ponderaciones;
}
