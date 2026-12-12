package com.grupo_3.tp_capital_humano.application.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.grupo_3.tp_capital_humano.application.dto.ResultadoVencimientoDTO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.AuditoriaDAO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.EvaluacionDAO;
import com.grupo_3.tp_capital_humano.domain.model.entities.Cuestionario;
import com.grupo_3.tp_capital_humano.domain.model.enums.AccionEjecucion;
import com.grupo_3.tp_capital_humano.domain.model.enums.NombreEstadoCuestionario;
import com.grupo_3.tp_capital_humano.domain.patterns.audit.RegistroEjecucion;

import lombok.RequiredArgsConstructor;

/**
 * Controlador de aplicación para el proceso de cierre automático de cuestionarios
 * vencidos (CU 32). Registra inicio y fin de ejecución en {@code registro_ejecucion}
 * y delega las transiciones de estado en el Patrón State ({@code cuestionario.vencer()}).
 */
@Service
@RequiredArgsConstructor
public class ControladorFinalizarCuestionarios {

    private final EvaluacionDAO evaluacionDAO;
    private final AuditoriaDAO auditoriaDAO;

    /**
     * Ejecuta el cierre de todos los cuestionarios cuyo plazo venció antes de la
     * fecha/hora actual:
     * <ul>
     *   <li>{@code ACTIVO -> SIN_CONTESTAR}</li>
     *   <li>{@code EN_PROCESO -> INCOMPLETO}</li>
     * </ul>
     * Audita el inicio y el fin del proceso en {@link RegistroEjecucion}.
     *
     * @return resumen cuantitativo de la ejecución realizada.
     */
    @Transactional
    public ResultadoVencimientoDTO ejecutarVencimiento() {
        LocalDateTime fechaInicio = LocalDateTime.now();
        // Dejamos asentado el arranque del proceso en la tabla de auditoría
        auditoriaDAO.registrarEjecucion(new RegistroEjecucion(fechaInicio, AccionEjecucion.INICIO));

        int procesados = 0;
        int sinContestar = 0;
        int incompletos = 0;

        try {
            // Traemos los vencidos y cada uno decide polimórficamente a qué estado pasar según su Estado actual
            List<Cuestionario> vencidos = evaluacionDAO.obtenerVencidos(fechaInicio);
            if (vencidos != null) {
                for (Cuestionario cuestionario : vencidos.stream().filter(Objects::nonNull).toList()) {
                    NombreEstadoCuestionario estadoPrevio = cuestionario.getNombreEstado();
                    cuestionario.vencer();
                    NombreEstadoCuestionario estadoNuevo = cuestionario.getNombreEstado();

                    if (estadoNuevo != estadoPrevio) {
                        evaluacionDAO.actualizarEstado(cuestionario);
                        procesados++;
                        if (estadoNuevo == NombreEstadoCuestionario.SIN_CONTESTAR) {
                            sinContestar++;
                        } else if (estadoNuevo == NombreEstadoCuestionario.INCOMPLETO) {
                            incompletos++;
                        }
                    }
                }
            }
        } finally {
            // Pase lo que pase, registramos el fin de la ejecución
            LocalDateTime fechaFin = LocalDateTime.now();
            auditoriaDAO.registrarEjecucion(new RegistroEjecucion(fechaFin, AccionEjecucion.FIN));
        }

        LocalDateTime fechaCierre = LocalDateTime.now();
        return ResultadoVencimientoDTO.builder()
                .fechaInicio(fechaInicio)
                .fechaFin(fechaCierre)
                .cantidadProcesados(procesados)
                .pasadosASinContestar(sinContestar)
                .pasadosAIncompleto(incompletos)
                .mensaje("Proceso de vencimientos ejecutado correctamente. Cuestionarios cerrados: " + procesados + ".")
                .build();
    }
}
