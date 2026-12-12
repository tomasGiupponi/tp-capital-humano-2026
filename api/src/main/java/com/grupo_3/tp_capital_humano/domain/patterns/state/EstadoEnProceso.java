package com.grupo_3.tp_capital_humano.domain.patterns.state;

import com.grupo_3.tp_capital_humano.domain.model.entities.Cuestionario;
import com.grupo_3.tp_capital_humano.domain.model.enums.NombreEstadoCuestionario;
import java.time.Duration;
import java.time.LocalDateTime;

/**
 * Estado del cuestionario mientras está siendo resuelto por el candidato (Patrón State).
 * Controla los reingresos verificando el límite máximo de accesos y el tiempo máximo de resolución.
 */
public class EstadoEnProceso extends EstadoCuestionario {

    @Override
    public NombreEstadoCuestionario getNombre() {
        return NombreEstadoCuestionario.EN_PROCESO;
    }

    /**
     * Evalúa si el candidato puede retomar el cuestionario en curso.
     * Si alcanzó el máximo de accesos o agotó el tiempo permitido, transiciona a {@link EstadoIncompleto}.
     *
     * @param cuestionario cuestionario en curso.
     * @return {@code true} si puede continuar; {@code false} si quedó bloqueado en {@code INCOMPLETO}.
     */
    @Override
    public boolean permitirIngreso(Cuestionario cuestionario) {
        // 1. Validar límite de accesos / cortes de conexión
        if (cuestionario.getConfiguracion() != null
                && cuestionario.getCantidadAccesos() >= cuestionario.getConfiguracion().getMaximoAccesos()) {
            this.cambiarEstado(cuestionario, new EstadoIncompleto());
            return false;
        }

        // 2. Validar tiempo disponible
        if (!validarTiempo(cuestionario)) {
            return false;
        }

        cuestionario.incrementarAcceso();
        return true;
    }

    /**
     * Completa exitosamente el cuestionario fijando la fecha/hora de finalización.
     *
     * @param cuestionario cuestionario cuyos bloques fueron contestados en su totalidad.
     */
    @Override
    public void finalizar(Cuestionario cuestionario) {
        // Transición 4: El candidato entregó el cuestionario exitosamente
        cuestionario.setFechaFin(LocalDateTime.now());
        this.cambiarEstado(cuestionario, new EstadoCompleto());
    }

    /**
     * Cierra el cuestionario en estado {@code INCOMPLETO} por vencimiento de plazo.
     *
     * @param cuestionario cuestionario abierto con plazo vencido.
     */
    @Override
    public void vencer(Cuestionario cuestionario) {
        // Transición 6: El proceso batch lo encontró abierto pero con plazo vencido
        this.cambiarEstado(cuestionario, new EstadoIncompleto());
    }

    /**
     * Verifica si el cuestionario sigue dentro de la ventana de minutos máxima y vigencia permitida.
     * Si el tiempo expiró, transiciona automáticamente a {@link EstadoIncompleto}.
     *
     * @param cuestionario cuestionario en curso.
     * @return {@code true} si aún dispone de tiempo; {@code false} si expiró.
     */
    public boolean validarTiempo(Cuestionario cuestionario) {
        if (cuestionario.getFechaHoraInicio() == null) {
            return false;
        }
        LocalDateTime ahora = LocalDateTime.now();
        // Si ya pasó la fecha tope del cuestionario, lo cerramos como INCOMPLETO
        if (cuestionario.getFechaFin() != null && !ahora.isBefore(cuestionario.getFechaFin())) {
            this.cambiarEstado(cuestionario, new EstadoIncompleto());
            return false;
        }
        // Controlamos los minutos que pasaron desde el primer ingreso
        if (cuestionario.getConfiguracion() != null) {
            long minutosTranscurridos = Duration.between(cuestionario.getFechaHoraInicio(), ahora)
                    .toMinutes();
            if (minutosTranscurridos > cuestionario.getConfiguracion().getTiempoMaximo()) {
                // Transición 5: Tiempo agotado
                this.cambiarEstado(cuestionario, new EstadoIncompleto());
                return false;
            }
        }
        return true;
    }
}
