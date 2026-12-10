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
 * DTO de entrada para dar de alta nuevas opciones de respuesta (CU 29).
 */
@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class CrearOpcionRespuestaRequestDTO {

    /**
     * Código identificador opcional (máximo 20 caracteres; si se omite se genera en
     * el servicio).
     */
    @Size(max = 20, message = "El código no puede superar los 20 caracteres")
    private String codigo;

    @NotBlank(message = "El nombre es obligatorio")
    @Size(max = 100, message = "El nombre no puede superar los 100 caracteres")
    private String nombre;

    private String descripcion;

    @NotEmpty(message = "Debe cargar al menos una opción de valor")
    @Valid
    private List<ValorOpcionDTO> valores;
}
