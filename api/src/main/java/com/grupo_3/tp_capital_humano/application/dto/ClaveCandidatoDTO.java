package com.grupo_3.tp_capital_humano.application.dto;

import java.util.UUID;

import com.grupo_3.tp_capital_humano.domain.model.enums.NombreEstadoCuestionario;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoDocumento;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de salida con la clave alfanumérica generada y los datos identificatorios
 * del candidato y su cuestionario asignado (CU 25).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ClaveCandidatoDTO {

    private UUID cuestionarioId;
    private Integer nroCandidato;
    private String apellido;
    private String nombre;
    private TipoDocumento tipoDocumento;
    private String nroDocumento;
    private String clave;
    private NombreEstadoCuestionario estado;
    private int cantidadBloques;
}
