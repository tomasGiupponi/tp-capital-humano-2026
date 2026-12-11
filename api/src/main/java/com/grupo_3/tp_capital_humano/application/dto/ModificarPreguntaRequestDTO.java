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
 * DTO de entrada para modificar una pregunta de evaluación existente (CU 22).
 * La competencia y el factor permanecen de solo lectura.
 */
@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ModificarPreguntaRequestDTO {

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
