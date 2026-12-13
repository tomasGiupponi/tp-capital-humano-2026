package com.grupo_3.tp_capital_humano.application.dto;

import com.grupo_3.tp_capital_humano.domain.model.enums.NombreEstadoCuestionario;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoDocumento;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO que representa una fila individual dentro del reporte de Orden de Mérito (CU 28).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ItemOrdenMeritoDTO {
    private Integer posicion;
    private Integer nroCandidato;
    private TipoDocumento tipoDocumento;
    private String nroDocumento;
    private String apellidoCandidato;
    private String nombreCandidato;
    private Float puntajeObtenido;
    private NombreEstadoCuestionario estadoCuestionario;
    private String categoria;
    private String datosAdicionales;
}
