package com.grupo_3.tp_capital_humano.domain.patterns.state;

import com.grupo_3.tp_capital_humano.domain.model.entities.Cuestionario;
import com.grupo_3.tp_capital_humano.domain.model.enums.NombreEstadoCuestionario;
import java.time.LocalDateTime;

/**
 * Estado inicial del cuestionario una vez generado para un candidato (Patrón State).
 * Permite el primer ingreso dentro del plazo de vigencia y realiza la transición a
 * {@link EstadoEnProceso}, o bien transiciona a {@link EstadoSinContestar} si expiró
 * antes de ser iniciado.
 */
public class EstadoActivo extends EstadoCuestionario {

    @Override
    public NombreEstadoCuestionario getNombre() {
        return NombreEstadoCuestionario.ACTIVO;
    }

    /**
     * Evalúa si el candidato puede iniciar el cuestionario por primera vez.
     * Si el plazo de vigencia ({@code fechaFin}) ya expiró, transiciona a {@code SIN_CONTESTAR}.
     * Si alcanzó el límite máximo de accesos configurados, transiciona a {@code INCOMPLETO}.
     * En caso válido, registra fecha/hora de inicio, contabiliza el primer acceso y pasa a {@code EN_PROCESO}.
     *
     * @param cuestionario cuestionario sobre el cual se evalúa el ingreso.
     * @return {@code true} si el ingreso fue habilitado; {@code false} si quedó bloqueado.
     */
    @Override
    public boolean permitirIngreso(Cuestionario cuestionario) {
        LocalDateTime ahora = LocalDateTime.now();

        // Si ya pasó la fecha límite antes de empezar, pasa derecho a SIN_CONTESTAR
        if (cuestionario.getFechaFin() != null && !ahora.isBefore(cuestionario.getFechaFin())) {
            this.vencer(cuestionario);
            return false;
        }

        // Por si ya tenía los accesos agotados, lo cerramos como INCOMPLETO
        if (cuestionario.getConfiguracion() != null
                && cuestionario.getCantidadAccesos() >= cuestionario.getConfiguracion().getMaximoAccesos()) {
            this.cambiarEstado(cuestionario, new EstadoIncompleto());
            return false;
        }

        // Todo en orden: arrancamos el reloj, sumamos el 1er acceso y pasamos a EN_PROCESO
        cuestionario.setFechaHoraInicio(ahora);
        cuestionario.incrementarAcceso();

        // Transición 1: Comienza el examen
        this.cambiarEstado(cuestionario, new EstadoEnProceso());
        return true;
    }

    /**
     * Marca el cuestionario como {@code SIN_CONTESTAR} al vencer su plazo sin haber sido iniciado.
     *
     * @param cuestionario cuestionario vencido sin ingresos.
     */
    @Override
    public void vencer(Cuestionario cuestionario) {
        // Transición 2: El proceso batch o intento tardío detectó que expiró sin haber ingresado
        this.cambiarEstado(cuestionario, new EstadoSinContestar());
    }
}
