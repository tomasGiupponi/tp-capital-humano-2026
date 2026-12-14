package com.grupo_3.tp_capital_humano.application.ports.in;

import java.util.UUID;

import com.grupo_3.tp_capital_humano.application.dto.BloqueActualResponseDTO;
import com.grupo_3.tp_capital_humano.application.dto.FinalizacionCuestionarioResponseDTO;
import com.grupo_3.tp_capital_humano.application.dto.InicioCuestionarioResponseDTO;
import com.grupo_3.tp_capital_humano.application.dto.RespuestaBloqueResponseDTO;
import com.grupo_3.tp_capital_humano.application.dto.RespuestasBloqueDTO;
import com.grupo_3.tp_capital_humano.domain.exception.CuestionarioBloqueadoException;
import com.grupo_3.tp_capital_humano.domain.model.entities.Cuestionario;

/**
 * Puerto de entrada para la gestión interactiva del ciclo de vida del cuestionario
 * de evaluación por parte del candidato (CU 26).
 */
public interface GestionCuestionarios {

    /**
     * Valida y registra el ingreso o reingreso de un candidato a su cuestionario a partir
     * de su clave única, delegando las reglas de transición en el Patrón State.
     *
     * @param clave clave alfanumérica única del cuestionario.
     * @return entidad {@link Cuestionario} actualizada en estado {@code EN_PROCESO}.
     * @throws CuestionarioBloqueadoException si el cuestionario no permite el acceso por
     *                                        estado inválido, plazo vencido o límite de accesos.
     */
    Cuestionario iniciarCuestionario(String clave);

    /**
     * Valida la elegibilidad de un cuestionario y devuelve sus instrucciones y datos previos
     * sin iniciar el temporizador ni consumir un acceso.
     *
     * @param clave clave alfanumérica única del cuestionario.
     * @return DTO con instrucciones, tiempo disponible y bloque pendiente.
     * @throws CuestionarioBloqueadoException si el cuestionario se encuentra bloqueado o vencido.
     */
    InicioCuestionarioResponseDTO previsualizarCuestionario(String clave);

    /**
     * Inicia o retoma un cuestionario a partir de su clave única y proyecta los datos
     * necesarios para presentar las instrucciones, el tiempo restante y el bloque pendiente.
     *
     * @param clave clave alfanumérica única del cuestionario.
     * @return DTO con instrucciones, tiempo restante y primer bloque pendiente.
     * @throws CuestionarioBloqueadoException si el cuestionario se encuentra bloqueado.
     */
    InicioCuestionarioResponseDTO iniciarYObtenerSesion(String clave);

    /**
     * Obtiene el bloque pendiente actual de un cuestionario en proceso sin permitir el acceso
     * a bloques ya respondidos (sin retroceso).
     *
     * @param cuestionarioId identificador del cuestionario.
     * @return DTO con el bloque pendiente actual y tiempo restante.
     * @throws CuestionarioBloqueadoException si el cuestionario expiró o no está {@code EN_PROCESO}.
     */
    BloqueActualResponseDTO obtenerBloqueActual(UUID cuestionarioId);

    /**
     * Registra las respuestas del bloque pendiente actual de un cuestionario en curso.
     * Si era el último bloque pendiente, dispara el cálculo de puntajes y la finalización
     * atómica del cuestionario.
     *
     * @param dto respuestas seleccionadas para cada pregunta del bloque actual.
     * @return resultado del guardado con el siguiente bloque pendiente o la confirmación de cierre.
     * @throws CuestionarioBloqueadoException si el cuestionario no está {@code EN_PROCESO}, venció su tiempo
     *                                        o se intenta reenviar un bloque ya contestado.
     */
    RespuestaBloqueResponseDTO responderBloque(RespuestasBloqueDTO dto);

    /**
     * Calcula los puntajes por factor y competencia, persiste los resultados y finaliza
     * el cuestionario pasando su estado a {@code COMPLETO}.
     *
     * @param cuestionario cuestionario a finalizar.
     */
    void finalizarCuestionario(Cuestionario cuestionario);

    /**
     * Finaliza explícitamente un cuestionario identificado por su UUID cuando todos sus
     * bloques han sido contestados.
     *
     * @param cuestionarioId identificador del cuestionario a finalizar.
     * @return resumen de la finalización y cantidad de competencias/factores evaluados.
     */
    FinalizacionCuestionarioResponseDTO finalizarCuestionarioPorId(UUID cuestionarioId);
}
