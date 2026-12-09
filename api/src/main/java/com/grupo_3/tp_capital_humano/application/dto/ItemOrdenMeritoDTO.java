package com.grupo_3.tp_capital_humano.application.dto;

import com.grupo_3.tp_capital_humano.domain.model.enums.NombreEstadoCuestionario;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoDocumento;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ItemOrdenMeritoDTO {
    private Integer posicion;
    private Integer nroCandidato;
    private TipoDocumento tipoDocumento;
    private String nroDocumento;
    private String apellidoCandidato;
    private String nombreCandidato;
    private Float puntajeObtenido;
    private NombreEstadoCuestionario estadoCuestionario;
    private String datosAdicionales;
}
