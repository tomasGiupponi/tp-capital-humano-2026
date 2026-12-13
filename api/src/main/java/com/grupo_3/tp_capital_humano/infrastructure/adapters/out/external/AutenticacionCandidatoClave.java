package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.external;

import java.util.Optional;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.grupo_3.tp_capital_humano.application.dto.CredencialesLoginDTO;
import com.grupo_3.tp_capital_humano.application.dto.ResultadoLoginDTO;
import com.grupo_3.tp_capital_humano.application.ports.in.EstrategiaAutenticacion;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.EvaluacionDAO;
import com.grupo_3.tp_capital_humano.domain.model.entities.Candidato;
import com.grupo_3.tp_capital_humano.domain.model.entities.Cuestionario;
import com.grupo_3.tp_capital_humano.domain.model.enums.NombreEstadoCuestionario;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoAcceso;

import lombok.RequiredArgsConstructor;

/**
 * Estrategia concreta de autenticación para candidatos que desean completar un
 * cuestionario mediante tipo de documento, número de documento y clave única
 * (Patrón Strategy — CU 01, Flujo Alternativo 3.A).
 */
@Component
@RequiredArgsConstructor
public class AutenticacionCandidatoClave implements EstrategiaAutenticacion {

    private final EvaluacionDAO evaluacionDAO;

    /**
     * Comprueba que exista un cuestionario asociado a la clave ingresada en estado
     * {@code ACTIVO} o {@code EN_PROCESO} y que pertenezca al candidato activo
     * identificado por el tipo y número de documento informados.
     *
     * @param credenciales datos de acceso ingresados por el candidato.
     * @return resultado de la autenticación con el identificador y clave del cuestionario si es válido.
     */
    @Override
    @Transactional(readOnly = true)
    public ResultadoLoginDTO autenticar(CredencialesLoginDTO credenciales) {
        if (credenciales == null
                || credenciales.getTipoDocumento() == null
                || credenciales.getNroDocumento() == null
                || credenciales.getNroDocumento().isBlank()
                || credenciales.getClave() == null
                || credenciales.getClave().isBlank()) {
            return ResultadoLoginDTO.builder()
                    .autenticado(false)
                    .tipoAcceso(TipoAcceso.CANDIDATO)
                    .build();
        }

        String claveNormalizada = credenciales.getClave().trim().toUpperCase();
        String nroDocNormalizado = credenciales.getNroDocumento().trim();

        Optional<Cuestionario> cuestionarioValido = evaluacionDAO.obtenerCuestionarioPorClave(claveNormalizada)
                .filter(this::estaActivoOEnProceso)
                .filter(cuestionario -> perteneceAlCandidato(
                        cuestionario.getCandidato(),
                        credenciales.getTipoDocumento(),
                        nroDocNormalizado));

        return cuestionarioValido
                .map(cuestionario -> ResultadoLoginDTO.builder()
                        .autenticado(true)
                        .tipoAcceso(TipoAcceso.CANDIDATO)
                        .cuestionarioId(cuestionario.getId())
                        .claveCuestionario(cuestionario.getClave())
                        .build())
                .orElseGet(() -> ResultadoLoginDTO.builder()
                        .autenticado(false)
                        .tipoAcceso(TipoAcceso.CANDIDATO)
                        .build());
    }

    private boolean estaActivoOEnProceso(Cuestionario cuestionario) {
        NombreEstadoCuestionario estado = cuestionario.getNombreEstado();
        return estado == NombreEstadoCuestionario.ACTIVO
                || estado == NombreEstadoCuestionario.EN_PROCESO;
    }

    private boolean perteneceAlCandidato(
            Candidato candidato,
            com.grupo_3.tp_capital_humano.domain.model.enums.TipoDocumento tipoDocumento,
            String nroDocumento) {
        return candidato != null && candidato.validarDocumento(tipoDocumento, nroDocumento);
    }
}
