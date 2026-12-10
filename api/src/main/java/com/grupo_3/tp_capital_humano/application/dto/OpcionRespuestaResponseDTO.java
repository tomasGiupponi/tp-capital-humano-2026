package com.grupo_3.tp_capital_humano.application.dto;

import java.util.ArrayList;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de salida que brinda opciones de respuesta junto con sus valores
 * ordenados para su visualización y selección (CU 24 y CU 29).
 */
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class OpcionRespuestaResponseDTO {

    private String codigo;

    private String nombre;

    private String descripcion;

    private boolean activa;

    @Builder.Default
    private List<ValorOpcionDTO> valores = new ArrayList<>();
}
