package com.grupo_3.tp_capital_humano.application.dto;

import com.grupo_3.tp_capital_humano.domain.model.enums.TipoAcceso;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoDocumento;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CredencialesLoginDTO {
    private TipoAcceso tipoAcceso;
    private String usuario;
    private String password;
    private TipoDocumento tipoDocumento;
    private String nroDocumento;
    private String clave;
}
