package com.grupo_3.tp_capital_humano.application.service;

import org.springframework.stereotype.Service;

import com.grupo_3.tp_capital_humano.application.dto.CredencialesLoginDTO;
import com.grupo_3.tp_capital_humano.application.dto.ResultadoLoginDTO;
import com.grupo_3.tp_capital_humano.application.ports.in.EstrategiaAutenticacion;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoAcceso;
import com.grupo_3.tp_capital_humano.infrastructure.adapters.out.external.AutenticacionCandidatoClave;
import com.grupo_3.tp_capital_humano.infrastructure.adapters.out.external.AutenticacionConsultorLDAP;

import lombok.RequiredArgsConstructor;

/**
 * Controlador de contexto del Patrón Strategy encargado de seleccionar y ejecutar
 * la estrategia de autenticación correspondiente según el tipo de acceso elegido
 * por el usuario (CU 01 — Autenticar Usuario).
 */
@Service
@RequiredArgsConstructor
public class ManejadorAutenticacion {

    private final AutenticacionConsultorLDAP estrategiaConsultor;
    private final AutenticacionCandidatoClave estrategiaCandidato;

    /**
     * Almacena por hilo la estrategia seleccionada explícitamente mediante
     * {@link #seleccionarEstrategia(EstrategiaAutenticacion)} para garantizar
     * seguridad ante peticiones HTTP concurrentes.
     */
    private final ThreadLocal<EstrategiaAutenticacion> estrategiaActual = new ThreadLocal<>();

    /**
     * Selecciona explícitamente la estrategia de autenticación a utilizar en la
     * siguiente invocación de {@link #autenticar(CredencialesLoginDTO)}, respetando
     * el contrato del diagrama de clases de DDS.
     *
     * @param estrategia estrategia concreta de autenticación.
     */
    public void seleccionarEstrategia(EstrategiaAutenticacion estrategia) {
        if (estrategia == null) {
            this.estrategiaActual.remove();
        } else {
            this.estrategiaActual.set(estrategia);
        }
    }

    /**
     * Ejecuta la autenticación delegando en la estrategia seleccionada o resolviéndola
     * automáticamente a partir de {@link CredencialesLoginDTO#getTipoAcceso()}.
     *
     * @param credenciales datos de acceso provistos por el usuario.
     * @return resultado de la autenticación.
     * @throws IllegalArgumentException si las credenciales o el tipo de acceso son nulos.
     */
    public ResultadoLoginDTO autenticar(CredencialesLoginDTO credenciales) {
        if (credenciales == null) {
            throw new IllegalArgumentException("Las credenciales de autenticación son obligatorias.");
        }

        try {
            EstrategiaAutenticacion estrategia = this.estrategiaActual.get();
            if (estrategia == null) {
                if (credenciales.getTipoAcceso() == null) {
                    throw new IllegalArgumentException("Debe seleccionar el tipo de acceso (CONSULTOR o CANDIDATO).");
                }
                estrategia = (credenciales.getTipoAcceso() == TipoAcceso.CONSULTOR)
                        ? estrategiaConsultor
                        : estrategiaCandidato;
            }
            return estrategia.autenticar(credenciales);
        } finally {
            this.estrategiaActual.remove();
        }
    }
}
