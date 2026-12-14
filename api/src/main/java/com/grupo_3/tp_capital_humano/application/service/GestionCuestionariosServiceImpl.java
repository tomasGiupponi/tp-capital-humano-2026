package com.grupo_3.tp_capital_humano.application.service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.grupo_3.tp_capital_humano.application.dto.BloqueActualResponseDTO;
import com.grupo_3.tp_capital_humano.application.dto.BloqueCuestionarioDTO;
import com.grupo_3.tp_capital_humano.application.dto.FinalizacionCuestionarioResponseDTO;
import com.grupo_3.tp_capital_humano.application.dto.InicioCuestionarioResponseDTO;
import com.grupo_3.tp_capital_humano.application.dto.OpcionPreguntaCuestionarioDTO;
import com.grupo_3.tp_capital_humano.application.dto.PreguntaCuestionarioDTO;
import com.grupo_3.tp_capital_humano.application.dto.RespuestaBloqueResponseDTO;
import com.grupo_3.tp_capital_humano.application.dto.RespuestasBloqueDTO;
import com.grupo_3.tp_capital_humano.application.ports.in.GestionCuestionarios;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.ConfiguracionDAO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.EvaluacionDAO;
import com.grupo_3.tp_capital_humano.domain.exception.CuestionarioBloqueadoException;
import com.grupo_3.tp_capital_humano.domain.model.entities.BloqueCuestionario;
import com.grupo_3.tp_capital_humano.domain.model.entities.Candidato;
import com.grupo_3.tp_capital_humano.domain.model.entities.Competencia;
import com.grupo_3.tp_capital_humano.domain.model.entities.ConfiguracionCuestionario;
import com.grupo_3.tp_capital_humano.domain.model.entities.Cuestionario;
import com.grupo_3.tp_capital_humano.domain.model.entities.Evaluacion;
import com.grupo_3.tp_capital_humano.domain.model.entities.Factor;
import com.grupo_3.tp_capital_humano.domain.model.entities.OpcionDeRespuesta;
import com.grupo_3.tp_capital_humano.domain.model.entities.Pregunta;
import com.grupo_3.tp_capital_humano.domain.model.entities.PreguntaSeleccionada;
import com.grupo_3.tp_capital_humano.domain.model.entities.Puesto;
import com.grupo_3.tp_capital_humano.domain.model.entities.ResultadoCompetencia;
import com.grupo_3.tp_capital_humano.domain.model.entities.ResultadoFactor;
import com.grupo_3.tp_capital_humano.domain.model.entities.ValorOpcion;
import com.grupo_3.tp_capital_humano.domain.model.enums.NombreEstadoCuestionario;
import com.grupo_3.tp_capital_humano.domain.patterns.state.EstadoEnProceso;

import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;

/**
 * Servicio de aplicación que orquesta el ingreso, validación de accesos/tiempos,
 * resolución secuencial por bloques sin retroceso y cálculo de puntajes al finalizar
 * un cuestionario (CU 26).
 * Aplica el Patrón State polimórfico ({@code EstadoCuestionario}) e inversión de
 * dependencias (DIP) consumiendo únicamente interfaces DAO.
 */
@Service
@RequiredArgsConstructor
public class GestionCuestionariosServiceImpl implements GestionCuestionarios {

    private final EvaluacionDAO evaluacionDAO;
    private final ConfiguracionDAO configuracionDAO;

    // Transforma cada valor de escala a DTO sin mostrarle la ponderación al candidato
    private final Function<ValorOpcion, OpcionPreguntaCuestionarioDTO> aOpcionDTO = valor ->
            OpcionPreguntaCuestionarioDTO.builder()
                    .valorOpcionId(valor.getId())
                    .orden(valor.getOrden())
                    .descripcion(valor.getDescripcion())
                    .build();

    // Arma la pregunta del bloque con sus opciones activas ordenadas
    private final Function<PreguntaSeleccionada, PreguntaCuestionarioDTO> aPreguntaDTO = seleccionada -> {
        Pregunta pregunta = seleccionada.getPregunta();
        OpcionDeRespuesta escala = pregunta != null ? pregunta.getOpcionDeRespuesta() : null;
        List<ValorOpcion> valores = (escala != null && escala.getValores() != null)
                ? escala.getValores()
                : List.of();

        List<OpcionPreguntaCuestionarioDTO> opcionesOrdenadas = valores.stream()
                .filter(Objects::nonNull)
                .filter(ValorOpcion::isActivo)
                .sorted(Comparator.comparingInt(ValorOpcion::getOrden))
                .map(aOpcionDTO)
                .toList();

        return PreguntaCuestionarioDTO.builder()
                .preguntaSeleccionadaId(seleccionada.getId())
                .preguntaId(pregunta != null ? pregunta.getId() : null)
                .orden(seleccionada.getOrden())
                .enunciado(pregunta != null ? pregunta.getEnunciado() : "")
                .descripcion(pregunta != null ? pregunta.getDescripcion() : null)
                .opciones(opcionesOrdenadas)
                .build();
    };

    /**
     * {@inheritDoc}
     *
     * @throws IllegalArgumentException       si la clave es nula, vacía o de longitud inválida.
     * @throws EntityNotFoundException        si la clave o la configuración global no existen.
     * @throws CuestionarioBloqueadoException si el estado, tiempo o cantidad de accesos impiden ingresar.
     */
    @Override
    @Transactional(noRollbackFor = CuestionarioBloqueadoException.class)
    public Cuestionario iniciarCuestionario(String clave) {
        return procesarIngreso(clave).cuestionario();
    }

    /**
     * {@inheritDoc}
     *
     * @throws IllegalArgumentException       si la clave es nula, vacía o de longitud inválida.
     * @throws EntityNotFoundException        si la clave o la configuración global no existen.
     * @throws CuestionarioBloqueadoException si el cuestionario está vencido, agotó accesos o ya cerró.
     */
    @Override
    @Transactional(noRollbackFor = CuestionarioBloqueadoException.class)
    public InicioCuestionarioResponseDTO previsualizarCuestionario(String clave) {
        String claveNormalizada = normalizarYValidarClave(clave);

        Cuestionario cuestionario = evaluacionDAO.obtenerCuestionarioPorClave(claveNormalizada)
                .orElseThrow(() -> new EntityNotFoundException(
                        "No se encontró ningún cuestionario asociado a la clave '" + claveNormalizada + "'."));

        ConfiguracionCuestionario configuracion = obtenerConfiguracionActiva();
        cuestionario.setConfiguracion(configuracion);

        NombreEstadoCuestionario estadoPrevio = cuestionario.getNombreEstado();
        int accesosPrevios = cuestionario.getCantidadAccesos();
        LocalDateTime ahora = LocalDateTime.now();

        if (estadoPrevio == NombreEstadoCuestionario.ACTIVO) {
            if (cuestionario.getFechaFin() != null && !ahora.isBefore(cuestionario.getFechaFin())) {
                cuestionario.vencer();
                evaluacionDAO.actualizarEstado(cuestionario);
                throw new CuestionarioBloqueadoException(
                        construirMensajeBloqueo(estadoPrevio, cuestionario.getNombreEstado(), accesosPrevios, configuracion));
            }
            if (accesosPrevios >= configuracion.getMaximoAccesos()) {
                cuestionario.permitirIngreso();
                evaluacionDAO.actualizarEstado(cuestionario);
                throw new CuestionarioBloqueadoException(
                        construirMensajeBloqueo(estadoPrevio, cuestionario.getNombreEstado(), accesosPrevios, configuracion));
            }
        } else if (estadoPrevio == NombreEstadoCuestionario.EN_PROCESO) {
            if (accesosPrevios >= configuracion.getMaximoAccesos()) {
                cuestionario.permitirIngreso();
                evaluacionDAO.actualizarEstado(cuestionario);
                throw new CuestionarioBloqueadoException(
                        construirMensajeBloqueo(estadoPrevio, cuestionario.getNombreEstado(), accesosPrevios, configuracion));
            }
            if (cuestionario.getEstado() instanceof EstadoEnProceso estadoEnProceso
                    && !estadoEnProceso.validarTiempo(cuestionario)) {
                evaluacionDAO.actualizarEstado(cuestionario);
                throw new CuestionarioBloqueadoException(
                        construirMensajeBloqueo(estadoPrevio, cuestionario.getNombreEstado(), accesosPrevios, configuracion));
            }
        } else {
            throw new CuestionarioBloqueadoException(
                    construirMensajeBloqueo(estadoPrevio, estadoPrevio, accesosPrevios, configuracion));
        }

        return construirInicioResponseDTO(cuestionario, configuracion);
    }

    /**
     * {@inheritDoc}
     *
     * @throws IllegalArgumentException       si la clave es nula, vacía o de longitud inválida.
     * @throws EntityNotFoundException        si la clave o la configuración global no existen.
     * @throws CuestionarioBloqueadoException si el cuestionario no permite el ingreso o no posee bloques pendientes.
     */
    @Override
    // noRollbackFor asegura que si se bloqueó (ej: pasó a INCOMPLETO), ese cambio igual quede guardado en BD
    @Transactional(noRollbackFor = CuestionarioBloqueadoException.class)
    public InicioCuestionarioResponseDTO iniciarYObtenerSesion(String clave) {
        ContextoSesion sesion = procesarIngreso(clave);
        return construirInicioResponseDTO(sesion.cuestionario(), sesion.configuracion());
    }

    private InicioCuestionarioResponseDTO construirInicioResponseDTO(
            Cuestionario cuestionario,
            ConfiguracionCuestionario configuracion) {
        // Buscamos los totales y el primer bloque que todavía falta responder
        List<BloqueCuestionario> bloques = obtenerBloquesSeguros(cuestionario);
        int totalBloques = bloques.size();
        int bloquesContestados = contarBloquesContestados(bloques);
        BloqueCuestionario bloquePendiente = obtenerPrimerBloquePendiente(bloques);

        Duration tiempoRestante = calcularTiempoRestante(cuestionario, configuracion);
        Candidato candidato = cuestionario.getCandidato();
        Evaluacion evaluacion = cuestionario.getEvaluacion();
        Puesto puesto = evaluacion != null ? evaluacion.getPuesto() : null;

        return InicioCuestionarioResponseDTO.builder()
                .cuestionarioId(cuestionario.getId())
                .clave(cuestionario.getClave())
                .estado(cuestionario.getNombreEstado())
                .nroCandidato(candidato != null ? candidato.getNroCandidato() : null)
                .nombreCompletoCandidato(formatearNombreCandidato(candidato))
                .documentoCandidato(candidato != null ? candidato.getDocumentoCompleto() : "")
                .codigoPuesto(puesto != null ? puesto.getCodigo() : null)
                .nombrePuesto(puesto != null ? puesto.getNombre() : null)
                .empresaPuesto(puesto != null ? puesto.getEmpresa() : null)
                .instrucciones(configuracion.getInstrucciones())
                .tiempoMaximoMinutos(configuracion.getTiempoMaximo())
                .tiempoRestanteSegundos(tiempoRestante.getSeconds())
                .tiempoRestanteIso(tiempoRestante.toString())
                .cantidadAccesos(cuestionario.getCantidadAccesos())
                .maximoAccesos(configuracion.getMaximoAccesos())
                .totalBloques(totalBloques)
                .bloquesContestados(bloquesContestados)
                .fechaHoraInicio(cuestionario.getFechaHoraInicio())
                .bloquePendiente(mapearBloqueDTO(bloquePendiente, totalBloques))
                .build();
    }

    /**
     * {@inheritDoc}
     *
     * @throws IllegalArgumentException       si el identificador del cuestionario es nulo.
     * @throws EntityNotFoundException        si el cuestionario o la configuración no existen.
     * @throws CuestionarioBloqueadoException si el cuestionario no está {@code EN_PROCESO} o expiró su tiempo.
     */
    @Override
    @Transactional(noRollbackFor = CuestionarioBloqueadoException.class)
    public BloqueActualResponseDTO obtenerBloqueActual(UUID cuestionarioId) {
        ContextoSesion sesion = cargarCuestionarioEnProcesoYValidarTiempo(cuestionarioId);
        Cuestionario cuestionario = sesion.cuestionario();
        ConfiguracionCuestionario configuracion = sesion.configuracion();

        List<BloqueCuestionario> bloques = obtenerBloquesSeguros(cuestionario);
        int totalBloques = bloques.size();
        int bloquesContestados = contarBloquesContestados(bloques);
        BloqueCuestionario bloquePendiente = obtenerPrimerBloquePendiente(bloques);
        Duration tiempoRestante = calcularTiempoRestante(cuestionario, configuracion);

        return BloqueActualResponseDTO.builder()
                .cuestionarioId(cuestionario.getId())
                .clave(cuestionario.getClave())
                .estado(cuestionario.getNombreEstado())
                .tiempoRestanteSegundos(tiempoRestante.getSeconds())
                .tiempoRestanteIso(tiempoRestante.toString())
                .totalBloques(totalBloques)
                .bloquesContestados(bloquesContestados)
                .bloqueActual(mapearBloqueDTO(bloquePendiente, totalBloques))
                .build();
    }

    /**
     * {@inheritDoc}
     *
     * @throws IllegalArgumentException       si faltan respuestas obligatorias o alguna opción no es válida.
     * @throws EntityNotFoundException        si el cuestionario, bloque o configuración no existen.
     * @throws CuestionarioBloqueadoException si el cuestionario venció, no está en proceso o se intenta retroceder.
     */
    @Override
    @Transactional(noRollbackFor = CuestionarioBloqueadoException.class)
    public RespuestaBloqueResponseDTO responderBloque(RespuestasBloqueDTO dto) {
        if (dto == null || dto.getCuestionarioId() == null || dto.getBloqueNro() == null) {
            throw new IllegalArgumentException(
                    "El identificador del cuestionario y el número de bloque son obligatorios.");
        }
        if (dto.getRespuestas() == null || dto.getRespuestas().isEmpty()) {
            throw new IllegalArgumentException(
                    "Es obligatorio responder todas las preguntas del bloque actual.");
        }

        ContextoSesion sesion = cargarCuestionarioEnProcesoYValidarTiempo(dto.getCuestionarioId());
        Cuestionario cuestionario = sesion.cuestionario();
        ConfiguracionCuestionario configuracion = sesion.configuracion();

        List<BloqueCuestionario> bloques = obtenerBloquesSeguros(cuestionario);
        BloqueCuestionario bloquePendienteActual = obtenerPrimerBloquePendiente(bloques);

        BloqueCuestionario bloqueSolicitado = bloques.stream()
                .filter(Objects::nonNull)
                .filter(b -> b.getNroBloque() == dto.getBloqueNro())
                .findFirst()
                .orElseThrow(() -> new EntityNotFoundException(
                        "No se encontró el bloque N° " + dto.getBloqueNro() + " en el cuestionario."));

        // Regla sin retroceso: no se puede volver a mandar un bloque ya contestado ni saltear bloques
        if (bloqueSolicitado.estaContestado()) {
            throw new CuestionarioBloqueadoException(
                    "El bloque N° " + bloqueSolicitado.getNroBloque()
                            + " ya fue contestado. No es posible retroceder ni modificar respuestas enviadas.");
        }

        if (bloqueSolicitado.getNroBloque() != bloquePendienteActual.getNroBloque()) {
            throw new CuestionarioBloqueadoException(
                    "No es posible saltar bloques. Debe completar primero el bloque N° "
                            + bloquePendienteActual.getNroBloque() + ".");
        }

        // Verificamos todas las respuestas antes de guardar para no dejar nada a medias si falta alguna
        Map<PreguntaSeleccionada, ValorOpcion> seleccionValidada =
                validarYResolverRespuestasBloque(bloqueSolicitado, dto.getRespuestas());

        LocalDateTime ahora = LocalDateTime.now();
        seleccionValidada.forEach((ps, valor) -> {
            ps.setValorElegido(valor);
            ps.setFechaHora(ahora);
        });

        bloqueSolicitado.marcarContestado();
        cuestionario.setUltimoIngreso(ahora);
        evaluacionDAO.guardarBloque(cuestionario, bloqueSolicitado);

        int totalBloques = bloques.size();
        int bloquesContestados = contarBloquesContestados(bloques);

        BloqueCuestionario siguienteBloque = bloques.stream()
                .filter(Objects::nonNull)
                .filter(Predicate.not(BloqueCuestionario::estaContestado))
                .min(Comparator.comparingInt(BloqueCuestionario::getNroBloque))
                .orElse(null);

        // Si ya no quedan bloques pendientes, calculamos puntajes y cerramos el cuestionario en el acto
        if (siguienteBloque == null) {
            ejecutarCalculoYFinalizacion(cuestionario);
            return RespuestaBloqueResponseDTO.builder()
                    .cuestionarioId(cuestionario.getId())
                    .clave(cuestionario.getClave())
                    .estado(cuestionario.getNombreEstado())
                    .bloqueRespondidoNro(bloqueSolicitado.getNroBloque())
                    .totalBloques(totalBloques)
                    .bloquesContestados(bloquesContestados)
                    .finalizado(true)
                    .tiempoRestanteSegundos(0L)
                    .tiempoRestanteIso(Duration.ZERO.toString())
                    .fechaFin(cuestionario.getFechaFin())
                    .mensaje("Cuestionario enviado exitosamente.")
                    .siguienteBloque(null)
                    .build();
        }

        Duration tiempoRestante = calcularTiempoRestante(cuestionario, configuracion);
        return RespuestaBloqueResponseDTO.builder()
                .cuestionarioId(cuestionario.getId())
                .clave(cuestionario.getClave())
                .estado(cuestionario.getNombreEstado())
                .bloqueRespondidoNro(bloqueSolicitado.getNroBloque())
                .totalBloques(totalBloques)
                .bloquesContestados(bloquesContestados)
                .finalizado(false)
                .tiempoRestanteSegundos(tiempoRestante.getSeconds())
                .tiempoRestanteIso(tiempoRestante.toString())
                .fechaFin(null)
                .mensaje("Bloque N° " + bloqueSolicitado.getNroBloque() + " guardado correctamente.")
                .siguienteBloque(mapearBloqueDTO(siguienteBloque, totalBloques))
                .build();
    }

    /**
     * {@inheritDoc}
     *
     * @throws IllegalArgumentException si el cuestionario es nulo.
     * @throws IllegalStateException    si el cuestionario no está {@code EN_PROCESO} o tiene bloques pendientes.
     */
    @Override
    @Transactional
    public void finalizarCuestionario(Cuestionario cuestionario) {
        if (cuestionario == null) {
            throw new IllegalArgumentException("El cuestionario a finalizar es obligatorio.");
        }
        ejecutarCalculoYFinalizacion(cuestionario);
    }

    /**
     * {@inheritDoc}
     *
     * @throws IllegalArgumentException       si el identificador es nulo.
     * @throws EntityNotFoundException        si el cuestionario o configuración no existen.
     * @throws CuestionarioBloqueadoException si el cuestionario expiró su tiempo o no está {@code EN_PROCESO}.
     * @throws IllegalStateException          si existen bloques pendientes sin responder.
     */
    @Override
    @Transactional(noRollbackFor = CuestionarioBloqueadoException.class)
    public FinalizacionCuestionarioResponseDTO finalizarCuestionarioPorId(UUID cuestionarioId) {
        ContextoSesion sesion = cargarCuestionarioEnProcesoYValidarTiempo(cuestionarioId);
        Cuestionario cuestionario = sesion.cuestionario();

        ResumenCalculo resumen = ejecutarCalculoYFinalizacion(cuestionario);

        return FinalizacionCuestionarioResponseDTO.builder()
                .cuestionarioId(cuestionario.getId())
                .clave(cuestionario.getClave())
                .estado(cuestionario.getNombreEstado())
                .fechaFin(cuestionario.getFechaFin())
                .cantidadCompetenciasEvaluadas(resumen.cantidadCompetencias())
                .cantidadFactoresEvaluados(resumen.cantidadFactores())
                .mensaje("Cuestionario finalizado y puntajes calculados correctamente.")
                .build();
    }

    // =========================================================================
    // Métodos auxiliares privados
    // =========================================================================

    private ContextoSesion procesarIngreso(String clave) {
        String claveNormalizada = normalizarYValidarClave(clave);

        Cuestionario cuestionario = evaluacionDAO.obtenerCuestionarioPorClave(claveNormalizada)
                .orElseThrow(() -> new EntityNotFoundException(
                        "No se encontró ningún cuestionario asociado a la clave '" + claveNormalizada + "'."));

        // Traemos el cuestionario y le inyectamos la config global en memoria para que el Patrón State la use
        ConfiguracionCuestionario configuracion = obtenerConfiguracionActiva();
        cuestionario.setConfiguracion(configuracion);

        NombreEstadoCuestionario estadoPrevio = cuestionario.getNombreEstado();
        int accesosPrevios = cuestionario.getCantidadAccesos();

        boolean ingresoPermitido = cuestionario.permitirIngreso();

        if (!ingresoPermitido) {
            // Si el ingreso falló pero el estado cambió (ej: pasó a INCOMPLETO), guardamos ese cambio en la BD
            if (cuestionario.getNombreEstado() != estadoPrevio) {
                evaluacionDAO.actualizarEstado(cuestionario);
            }
            throw new CuestionarioBloqueadoException(
                    construirMensajeBloqueo(estadoPrevio, cuestionario.getNombreEstado(), accesosPrevios, configuracion));
        }

        evaluacionDAO.actualizarEstado(cuestionario);
        return new ContextoSesion(cuestionario, configuracion);
    }

    private ContextoSesion cargarCuestionarioEnProcesoYValidarTiempo(UUID cuestionarioId) {
        if (cuestionarioId == null) {
            throw new IllegalArgumentException("El identificador del cuestionario es obligatorio.");
        }

        Cuestionario cuestionario = evaluacionDAO.obtenerCuestionarioPorId(cuestionarioId)
                .orElseThrow(() -> new EntityNotFoundException(
                        "No se encontró el cuestionario con ID '" + cuestionarioId + "'."));

        ConfiguracionCuestionario configuracion = obtenerConfiguracionActiva();
        cuestionario.setConfiguracion(configuracion);

        if (cuestionario.getNombreEstado() != NombreEstadoCuestionario.EN_PROCESO) {
            throw new CuestionarioBloqueadoException(
                    construirMensajeBloqueo(
                            cuestionario.getNombreEstado(),
                            cuestionario.getNombreEstado(),
                            cuestionario.getCantidadAccesos(),
                            configuracion));
        }

        if (cuestionario.getEstado() instanceof EstadoEnProceso estadoEnProceso) {
            if (!estadoEnProceso.validarTiempo(cuestionario)) {
                evaluacionDAO.actualizarEstado(cuestionario);
                throw new CuestionarioBloqueadoException(
                        "Se agotó el tiempo máximo de resolución (" + configuracion.getTiempoMaximo()
                                + " minutos). El cuestionario quedó bloqueado en estado INCOMPLETO.");
            }
        }

        return new ContextoSesion(cuestionario, configuracion);
    }

    private ConfiguracionCuestionario obtenerConfiguracionActiva() {
        return configuracionDAO.obtenerConfiguracionCuestionario()
                .orElseThrow(() -> new EntityNotFoundException(
                        "No se encontró una configuración de cuestionario activa en la base de datos."));
    }

    private Map<PreguntaSeleccionada, ValorOpcion> validarYResolverRespuestasBloque(
            BloqueCuestionario bloque,
            Map<UUID, UUID> respuestas) {

        List<PreguntaSeleccionada> preguntas = bloque.getPreguntas() != null
                ? bloque.getPreguntas()
                : List.of();

        if (preguntas.isEmpty()) {
            throw new IllegalStateException(
                    "El bloque N° " + bloque.getNroBloque() + " no posee preguntas asignadas.");
        }

        Map<PreguntaSeleccionada, ValorOpcion> resultado = new LinkedHashMap<>();

        // Aceptamos tanto el ID de la pregunta seleccionada en el cuestionario como el ID de la pregunta base
        for (PreguntaSeleccionada ps : preguntas) {
            UUID valorElegidoId = null;
            if (ps.getId() != null && respuestas.containsKey(ps.getId())) {
                valorElegidoId = respuestas.get(ps.getId());
            } else if (ps.getPregunta() != null && ps.getPregunta().getId() != null) {
                valorElegidoId = respuestas.get(ps.getPregunta().getId());
            }

            if (valorElegidoId == null) {
                throw new IllegalArgumentException(
                        "Es obligatorio responder todas las preguntas del bloque actual.");
            }

            UUID idBuscado = valorElegidoId;
            Pregunta pregunta = ps.getPregunta();
            List<ValorOpcion> valoresDisponibles = (pregunta != null
                    && pregunta.getOpcionDeRespuesta() != null
                    && pregunta.getOpcionDeRespuesta().getValores() != null)
                    ? pregunta.getOpcionDeRespuesta().getValores()
                    : List.of();

            ValorOpcion valorElegido = valoresDisponibles.stream()
                    .filter(Objects::nonNull)
                    .filter(ValorOpcion::isActivo)
                    .filter(v -> idBuscado.equals(v.getId()))
                    .findFirst()
                    .orElseThrow(() -> new IllegalArgumentException(
                            "La opción de respuesta seleccionada no pertenece a la pregunta N° "
                                    + ps.getOrden() + "."));

            resultado.put(ps, valorElegido);
        }

        return resultado;
    }

    private ResumenCalculo ejecutarCalculoYFinalizacion(Cuestionario cuestionario) {
        if (cuestionario.getNombreEstado() != NombreEstadoCuestionario.EN_PROCESO) {
            cuestionario.finalizar();
        }

        List<BloqueCuestionario> bloques = obtenerBloquesSeguros(cuestionario);
        boolean existenPendientes = bloques.stream()
                .filter(Objects::nonNull)
                .anyMatch(Predicate.not(BloqueCuestionario::estaContestado));

        if (existenPendientes) {
            throw new IllegalStateException(
                    "No es posible finalizar el cuestionario porque aún existen bloques sin responder.");
        }

        List<PreguntaSeleccionada> todasLasPreguntas = bloques.stream()
                .filter(Objects::nonNull)
                .flatMap(b -> (b.getPreguntas() != null ? b.getPreguntas() : List.<PreguntaSeleccionada>of()).stream())
                .filter(Objects::nonNull)
                .filter(ps -> ps.getPregunta() != null && ps.getPregunta().getFactor() != null
                        && ps.getPregunta().getFactor().getCompetencia() != null)
                .toList();

        if (todasLasPreguntas.isEmpty()) {
            throw new IllegalStateException(
                    "El cuestionario no posee preguntas válidas asociadas para calcular puntajes.");
        }

        // Agrupamos todas las preguntas respondidas por competencia y después por factor para sacar los promedios
        Map<Competencia, List<PreguntaSeleccionada>> porCompetencia = todasLasPreguntas.stream()
                .collect(Collectors.groupingBy(
                        ps -> ps.getPregunta().getFactor().getCompetencia(),
                        LinkedHashMap::new,
                        Collectors.toList()));

        List<ResultadoCompetencia> resultadosCompetencia = new ArrayList<>();
        int totalFactores = 0;

        for (Map.Entry<Competencia, List<PreguntaSeleccionada>> entradaCompetencia : porCompetencia.entrySet()) {
            Competencia competencia = entradaCompetencia.getKey();
            List<PreguntaSeleccionada> preguntasCompetencia = entradaCompetencia.getValue();

            Map<Factor, List<PreguntaSeleccionada>> porFactor = preguntasCompetencia.stream()
                    .collect(Collectors.groupingBy(
                            ps -> ps.getPregunta().getFactor(),
                            LinkedHashMap::new,
                            Collectors.toList()));

            ResultadoCompetencia resultadoCompetencia = ResultadoCompetencia.builder()
                    .cuestionario(cuestionario)
                    .competencia(competencia)
                    .resultadosFactores(new ArrayList<>())
                    .build();

            List<ResultadoFactor> resultadosFactores = porFactor.entrySet().stream()
                    .map(entradaFactor -> {
                        Factor factor = entradaFactor.getKey();
                        float puntajeFactor = factor.calcularPuntaje(entradaFactor.getValue());
                        return ResultadoFactor.builder()
                                .resultadoCompetencia(resultadoCompetencia)
                                .factor(factor)
                                .puntajeObtenido(puntajeFactor)
                                .build();
                    })
                    .toList();

            float promedioCompetencia = (float) resultadosFactores.stream()
                    .mapToDouble(ResultadoFactor::getPuntajeObtenido)
                    .average()
                    .orElse(0.0);

            resultadoCompetencia.setPuntajeObtenido(promedioCompetencia);
            resultadoCompetencia.setResultadosFactores(new ArrayList<>(resultadosFactores));

            resultadosCompetencia.add(resultadoCompetencia);
            totalFactores += resultadosFactores.size();
        }

        cuestionario.finalizar();
        // Guardamos todos los resultados (competencias + factores) y el estado COMPLETO juntos
        evaluacionDAO.guardarResultados(cuestionario, resultadosCompetencia);

        return new ResumenCalculo(resultadosCompetencia.size(), totalFactores);
    }

    private List<BloqueCuestionario> obtenerBloquesSeguros(Cuestionario cuestionario) {
        return cuestionario.getBloques() != null ? cuestionario.getBloques() : List.of();
    }

    private int contarBloquesContestados(List<BloqueCuestionario> bloques) {
        return (int) bloques.stream()
                .filter(Objects::nonNull)
                .filter(BloqueCuestionario::estaContestado)
                .count();
    }

    private BloqueCuestionario obtenerPrimerBloquePendiente(List<BloqueCuestionario> bloques) {
        return bloques.stream()
                .filter(Objects::nonNull)
                .filter(Predicate.not(BloqueCuestionario::estaContestado))
                .min(Comparator.comparingInt(BloqueCuestionario::getNroBloque))
                .orElseThrow(() -> new CuestionarioBloqueadoException(
                        "El cuestionario no posee bloques pendientes de resolución."));
    }

    private String normalizarYValidarClave(String clave) {
        if (clave == null || clave.trim().isEmpty()) {
            throw new IllegalArgumentException("La clave del cuestionario es obligatoria.");
        }
        String normalizada = clave.trim().toUpperCase(Locale.ROOT);
        if (normalizada.length() < 8 || normalizada.length() > 10) {
            throw new IllegalArgumentException("La clave del cuestionario debe tener entre 8 y 10 caracteres.");
        }
        return normalizada;
    }

    private String construirMensajeBloqueo(
            NombreEstadoCuestionario estadoPrevio,
            NombreEstadoCuestionario estadoActual,
            int accesosPrevios,
            ConfiguracionCuestionario configuracion) {

        if (estadoActual == NombreEstadoCuestionario.COMPLETO) {
            return "El cuestionario ya fue completado y entregado anteriormente. No es posible volver a ingresar.";
        }

        if (estadoActual == NombreEstadoCuestionario.SIN_CONTESTAR) {
            if (estadoPrevio == NombreEstadoCuestionario.ACTIVO) {
                return "El plazo de vigencia para iniciar el cuestionario ha expirado. El cuestionario pasó a estado SIN_CONTESTAR.";
            }
            return "El cuestionario se encuentra cerrado en estado SIN_CONTESTAR porque venció su plazo de activación sin ingresos.";
        }

        if (estadoActual == NombreEstadoCuestionario.INCOMPLETO) {
            if (estadoPrevio == NombreEstadoCuestionario.INCOMPLETO) {
                return "El cuestionario ya se encuentra bloqueado en estado INCOMPLETO por tiempo agotado o límite de accesos superado.";
            }
            if (accesosPrevios >= configuracion.getMaximoAccesos()) {
                return "Se alcanzó el límite máximo de accesos permitidos (" + configuracion.getMaximoAccesos()
                        + "). El cuestionario quedó bloqueado en estado INCOMPLETO.";
            }
            return "Se agotó el tiempo máximo de resolución (" + configuracion.getTiempoMaximo()
                    + " minutos). El cuestionario quedó bloqueado en estado INCOMPLETO.";
        }

        return "El cuestionario no permite el ingreso en su estado actual (" + estadoActual + ").";
    }

    private Duration calcularTiempoRestante(
            Cuestionario cuestionario,
            ConfiguracionCuestionario configuracion) {

        Duration limite = Duration.ofMinutes(configuracion.getTiempoMaximo());
        LocalDateTime ahora = LocalDateTime.now();

        Duration restante = limite;
        if (cuestionario.getFechaHoraInicio() != null) {
            Duration transcurrido = Duration.between(cuestionario.getFechaHoraInicio(), ahora);
            if (transcurrido.isNegative()) {
                transcurrido = Duration.ZERO;
            }
            Duration calculado = limite.minus(transcurrido);
            restante = calculado.isNegative() ? Duration.ZERO : calculado;
        }

        if (cuestionario.getFechaFin() != null) {
            Duration hastaFechaFin = Duration.between(ahora, cuestionario.getFechaFin());
            if (hastaFechaFin.isNegative()) {
                return Duration.ZERO;
            }
            if (hastaFechaFin.compareTo(restante) < 0) {
                restante = hastaFechaFin;
            }
        }

        return restante;
    }

    private BloqueCuestionarioDTO mapearBloqueDTO(BloqueCuestionario bloque, int totalBloques) {
        List<PreguntaSeleccionada> seleccionadas = bloque.getPreguntas() != null
                ? bloque.getPreguntas()
                : List.of();

        List<PreguntaCuestionarioDTO> preguntasOrdenadas = seleccionadas.stream()
                .filter(Objects::nonNull)
                .sorted(Comparator.comparingInt(PreguntaSeleccionada::getOrden))
                .map(aPreguntaDTO)
                .toList();

        return BloqueCuestionarioDTO.builder()
                .bloqueId(bloque.getId())
                .nroBloque(bloque.getNroBloque())
                .totalBloques(totalBloques)
                .cantidadPreguntas(preguntasOrdenadas.size())
                .contestado(bloque.estaContestado())
                .ultimoBloque(bloque.getNroBloque() == totalBloques)
                .preguntas(preguntasOrdenadas)
                .build();
    }

    private String formatearNombreCandidato(Candidato candidato) {
        if (candidato == null) {
            return "";
        }
        String apellido = candidato.getApellido() != null ? candidato.getApellido().trim() : "";
        String nombre = candidato.getNombre() != null ? candidato.getNombre().trim() : "";
        if (apellido.isEmpty()) {
            return nombre;
        }
        if (nombre.isEmpty()) {
            return apellido;
        }
        return apellido + ", " + nombre;
    }

    private record ContextoSesion(
            Cuestionario cuestionario,
            ConfiguracionCuestionario configuracion) {
    }

    private record ResumenCalculo(
            int cantidadCompetencias,
            int cantidadFactores) {
    }
}
