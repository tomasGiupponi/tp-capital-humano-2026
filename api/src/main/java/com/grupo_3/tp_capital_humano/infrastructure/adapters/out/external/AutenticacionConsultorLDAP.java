package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.external;

import java.util.Optional;

import org.springframework.stereotype.Component;

import com.grupo_3.tp_capital_humano.application.dto.CredencialesLoginDTO;
import com.grupo_3.tp_capital_humano.application.dto.ResultadoLoginDTO;
import com.grupo_3.tp_capital_humano.application.ports.in.EstrategiaAutenticacion;
import com.grupo_3.tp_capital_humano.domain.model.entities.Consultor;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoAcceso;

import lombok.RequiredArgsConstructor;

/**
 * Estrategia concreta de autenticación para usuarios con perfil Consultor
 * mediante el adaptador del directorio corporativo LDAP (Patrón Strategy — CU 01).
 */
@Component
@RequiredArgsConstructor
public class AutenticacionConsultorLDAP implements EstrategiaAutenticacion {

    private final AdaptadorLDAP directorio;

    /**
     * Autentica a un consultor validando su nombre de usuario y contraseña a través
     * de {@link AdaptadorLDAP}.
     *
     * @param credenciales datos de acceso ingresados en el formulario de login.
     * @return resultado de la autenticación con el identificador del consultor si fue exitosa.
     */
    @Override
    public ResultadoLoginDTO autenticar(CredencialesLoginDTO credenciales) {
        if (credenciales == null) {
            return ResultadoLoginDTO.builder()
                    .autenticado(false)
                    .tipoAcceso(TipoAcceso.CONSULTOR)
                    .build();
        }

        String usuario = credenciales.getUsuario() != null
                ? credenciales.getUsuario().trim().toUpperCase()
                : null;
        String password = credenciales.getPassword();

        boolean esValido = directorio.validarCredenciales(usuario, password);
        if (!esValido) {
            return ResultadoLoginDTO.builder()
                    .autenticado(false)
                    .tipoAcceso(TipoAcceso.CONSULTOR)
                    .build();
        }

        Optional<Consultor> consultorOpt = directorio.autenticarConsultor(usuario, password);
        return ResultadoLoginDTO.builder()
                .autenticado(true)
                .tipoAcceso(TipoAcceso.CONSULTOR)
                .consultorId(consultorOpt.map(Consultor::getId).orElse(null))
                .nombreUsuario(consultorOpt
                        .map(Consultor::getNombreUsuario)
                        .map(String::toUpperCase)
                        .orElse(usuario))
                .build();
    }
}
