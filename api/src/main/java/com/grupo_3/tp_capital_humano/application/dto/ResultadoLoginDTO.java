package com.grupo_3.tp_capital_humano.application.dto;

import java.util.UUID;

import com.grupo_3.tp_capital_humano.domain.model.enums.TipoAcceso;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ResultadoLoginDTO {
    private boolean autenticado;
    private TipoAcceso tipoAcceso;
    private UUID consultorId;
    private String nombreUsuario;
    private UUID cuestionarioId;
    private String claveCuestionario;
}
