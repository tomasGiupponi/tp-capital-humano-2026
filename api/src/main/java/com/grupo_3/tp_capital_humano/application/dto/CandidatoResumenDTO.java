package com.grupo_3.tp_capital_humano.application.dto;

import com.grupo_3.tp_capital_humano.domain.model.enums.TipoDocumento;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de salida con los datos resumidos de un candidato para su búsqueda y
 * selección en el proceso de evaluación (CU 25).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CandidatoResumenDTO {

    private Integer nroCandidato;
    private String apellido;
    private String nombre;
    private TipoDocumento tipoDocumento;
    private String nroDocumento;
    private String email;
}
