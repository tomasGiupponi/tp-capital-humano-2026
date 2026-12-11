package com.grupo_3.tp_capital_humano.application.service;

import com.grupo_3.tp_capital_humano.application.dto.*;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.CompetenciaDAO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.PreguntaDAO;
import com.grupo_3.tp_capital_humano.domain.exception.PonderacionInvalidaException;
import com.grupo_3.tp_capital_humano.domain.model.entities.*;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoPregunta;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Service encargado de la gestión, alta, modificación, búsqueda paginada y baja lógica
 * auditada de preguntas de evaluación (CU 20, CU 21, CU 22 y CU 23).
 */
@Service
@RequiredArgsConstructor
public class GestionPreguntasServiceImpl {
    private final PreguntaDAO preguntaDAO;
    private final CompetenciaDAO competenciaDAO;
    private final RegistradorAuditoria registradorAuditoria;

    /**
     * Busca preguntas activas de forma paginada aplicando filtros opcionales por
     * competencia, factor y coincidencia parcial en el nombre.
     *
     * @param codigoCompetencia código de la competencia a filtrar (opcional).
     * @param codigoFactor      código del factor a filtrar (opcional).
     * @param nombre            texto parcial a buscar en el nombre (criterio "contiene").
     * @param pagina            número de página solicitada (base 0).
     * @param tamanio           cantidad máxima de elementos por página (0 usa 10, máx. 100).
     * @return página de resultados con el resumen de las preguntas activas encontradas.
     */
    @Transactional(readOnly = true)
    public PaginaDTO<PreguntaResumenDTO> buscarPreguntas(String codigoCompetencia, String codigoFactor, String nombre, int pagina, int tamanio) {
        if (pagina < 0) {
            throw new IllegalArgumentException("El número de página no puede ser negativo.");
        }

        if (tamanio < 0) {
            throw new IllegalArgumentException("El tamaño de la página no puede ser negativo.");
        }
        int tamanioNormalizado = (tamanio == 0) ? 10 : Math.min(tamanio, 100);

        String filtroNombre = (nombre == null) ? "" : nombre.trim();

        Competencia competencia = null;
        if (codigoCompetencia != null && !codigoCompetencia.isBlank()) {
            competencia = resolverCompetencia(codigoCompetencia);
        }

        Factor factor = null;
        if (codigoFactor != null && !codigoFactor.isBlank()) {
            factor = resolverFactor(competencia, codigoFactor);
        }

        List<Pregunta> preguntasEncontradas = preguntaDAO.buscar(competencia, factor, filtroNombre);

        Function<Pregunta, PreguntaResumenDTO> aResumenDTO = this::mapearAResumen;

        List<PreguntaResumenDTO> preguntaResumenDTOs = (preguntasEncontradas == null ? List.<Pregunta>of() : preguntasEncontradas)
                .stream()
                .filter(Objects::nonNull)
                .filter(Pregunta::isActiva)
                .sorted(Comparator.comparing(
                        Pregunta::getNombre,
                        Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER)))
                .map(aResumenDTO)
                .toList();

        return PaginaDTO.paginar(preguntaResumenDTOs, pagina, tamanioNormalizado);
    }

    /**
     * Realiza la baja lógica ({@code activa = false}) de una pregunta activa y notifica
     * al observador de auditoría para registrar la operación en {@code registro_auditoria}.
     *
     * @param id      identificador único de la pregunta a dar de baja.
     * @param usuario nombre del usuario consultor que ejecuta la baja.
     * @return confirmación de la baja con el ID, nombre, mensaje y fecha/hora de la operación.
     */
    @Transactional
    public BajaPreguntaResponseDTO darDeBajaPregunta(UUID id, String usuario) {
        if (id == null) {
            throw new IllegalArgumentException("El identificador de la pregunta es obligatorio.");
        }

        String usuarioAuditoria = (usuario == null || usuario.isBlank()) ? "CONSULTOR" : usuario.trim();

        Pregunta pregunta = obtenerPreguntaActivaPorId(id);

        pregunta.registrarObservador(registradorAuditoria);
        pregunta.darDeBaja(usuarioAuditoria);

        preguntaDAO.guardar(pregunta);

        return BajaPreguntaResponseDTO.builder()
                .id(id)
                .nombre(pregunta.getNombre())
                .mensaje("Los datos de la Pregunta " + pregunta.getNombre() + " han sido eliminados del sistema.")
                .fechaBaja(LocalDateTime.now())
                .build();
    }

    /**
     * Obtiene el detalle completo de una pregunta activa junto con sus ponderaciones
     * ordenadas por el orden de cada valor de opción (CU 21 y CU 22).
     *
     * @param id identificador UUID de la pregunta.
     * @return detalle completo de la pregunta y sus ponderaciones.
     */
    @Transactional(readOnly = true)
    public PreguntaDetalleDTO obtenerPorId(UUID id) {
        Pregunta preguntaEncontrada = obtenerPreguntaActivaPorId(id);

        Function<Pregunta, PreguntaDetalleDTO> aDetalleDTO = this::mapearADetalle;

        return aDetalleDTO.apply(preguntaEncontrada);
    }

    /**
     * Da de alta una nueva pregunta de evaluación validando unicidad de nombre y enunciado
     * en el factor, existencia de la opción de respuesta y suma de ponderaciones igual a 10 (CU 21).
     *
     * @param request datos de la nueva pregunta y sus ponderaciones por valor de opción.
     * @return detalle completo de la pregunta creada con sus ponderaciones ordenadas.
     */
    @Transactional
    public PreguntaDetalleDTO darDeAltaPregunta(CrearPreguntaRequestDTO request) {
        if (request == null) {
            throw new IllegalArgumentException("La petición de crear una nueva pregunta no puede ser nula.");
        }
        String nombreNormalizado = normalizarObligatorio(
                request.getNombre(), "El nombre de la pregunta es obligatorio.");
        String enunciadoNormalizado = normalizarObligatorio(
                request.getEnunciado(), "El enunciado de la pregunta es obligatorio.");
        String descripcionNormalizada = (request.getDescripcion() != null && !request.getDescripcion().isBlank())
                ? request.getDescripcion().trim()
                : null;

        Competencia competencia = resolverCompetencia(request.getCodigoCompetencia());
        Factor factor = resolverFactor(competencia, request.getCodigoFactor());

        validarUnicidadPregunta(null, factor, nombreNormalizado, enunciadoNormalizado);

        OpcionDeRespuesta opcionDeRespuesta = resolverOpcionDeRespuesta(request.getCodigoOpcionRespuesta());

        Map<ValorOpcion, Double> ponderacionesValidadas =
                validarYResolverPonderaciones(opcionDeRespuesta, request.getPonderaciones());

        Pregunta preguntaAlta = Pregunta.builder()
                .nombre(nombreNormalizado)
                .enunciado(enunciadoNormalizado)
                .descripcion(descripcionNormalizada)
                .tipoPregunta(TipoPregunta.SINGLE_CHOICE)
                .activa(true)
                .factor(factor)
                .opcionDeRespuesta(opcionDeRespuesta)
                .ponderacionesValores(new ArrayList<>())
                .build();

        agregarPonderacionesAPregunta(preguntaAlta, ponderacionesValidadas);

        preguntaDAO.guardar(preguntaAlta);

        return mapearADetalle(preguntaAlta);
    }

    /**
     * Modifica los datos editables y ponderaciones de una pregunta activa existente
     * manteniendo competencia y factor en solo lectura, y validando que las
     * ponderaciones sumen exactamente 10 puntos (CU 22).
     *
     * @param id      identificador UUID de la pregunta a modificar.
     * @param request nuevos datos y ponderaciones de la pregunta.
     * @return detalle actualizado de la pregunta con sus ponderaciones ordenadas.
     */
    @Transactional
    public PreguntaDetalleDTO modificarPregunta(UUID id, ModificarPreguntaRequestDTO request) {
        if (request == null) {
            throw new IllegalArgumentException("Se debe proporcionar el nuevo cuerpo de la pregunta a modificar.");
        }

        Pregunta preguntaActiva = obtenerPreguntaActivaPorId(id);

        String nombreNormalizado = normalizarObligatorio(
                request.getNombre(), "El nombre de la pregunta es obligatorio.");
        String enunciadoNormalizado = normalizarObligatorio(
                request.getEnunciado(), "El enunciado de la pregunta es obligatorio.");
        String descripcionNormalizada = (request.getDescripcion() != null && !request.getDescripcion().isBlank())
                ? request.getDescripcion().trim()
                : null;

        validarUnicidadPregunta(id, preguntaActiva.getFactor(), nombreNormalizado, enunciadoNormalizado);

        OpcionDeRespuesta opcionNueva = resolverOpcionDeRespuesta(request.getCodigoOpcionRespuesta());
        Map<ValorOpcion, Double> ponderacionesValidadas =
                validarYResolverPonderaciones(opcionNueva, request.getPonderaciones());

        preguntaActiva.setNombre(nombreNormalizado);
        preguntaActiva.setEnunciado(enunciadoNormalizado);
        preguntaActiva.setDescripcion(descripcionNormalizada);

        actualizarPonderacionesPregunta(preguntaActiva, opcionNueva, ponderacionesValidadas);

        preguntaDAO.guardar(preguntaActiva);

        return mapearADetalle(preguntaActiva);
    }

    private PreguntaResumenDTO mapearAResumen(Pregunta pregunta) {
        Factor factor = pregunta.getFactor();
        Competencia competencia = (factor != null) ? factor.getCompetencia() : null;
        OpcionDeRespuesta opcion = pregunta.getOpcionDeRespuesta();

        return PreguntaResumenDTO.builder()
                .id(pregunta.getId())
                .nombre(pregunta.getNombre())
                .enunciado(pregunta.getEnunciado())
                .codigoCompetencia(competencia != null ? competencia.getCodigo() : null)
                .nombreCompetencia(competencia != null ? competencia.getNombre() : null)
                .codigoFactor(factor != null ? factor.getCodigo() : null)
                .nombreFactor(factor != null ? factor.getNombre() : null)
                .codigoOpcionRespuesta(opcion != null ? opcion.getCodigo() : null)
                .nombreOpcionRespuesta(opcion != null ? opcion.getNombre() : null)
                .activa(pregunta.isActiva())
                .build();
    }

    private Pregunta obtenerPreguntaActivaPorId(UUID id) {
        if (id == null) {
            throw new IllegalArgumentException("El identificador de la pregunta es obligatorio.");
        }

        List<Pregunta> activas = preguntaDAO.buscar(null, null, "");
        return (activas == null ? List.<Pregunta>of() : activas).stream()
                .filter(p -> p != null && id.equals(p.getId()))
                .findFirst()
                .orElseThrow(() -> new EntityNotFoundException("No se encontró una pregunta activa con el ID: " + id));
    }

    private PreguntaDetalleDTO mapearADetalle(Pregunta pregunta) {
        Factor factor = pregunta.getFactor();
        Competencia competencia = (factor != null) ? factor.getCompetencia() : null;
        OpcionDeRespuesta opcion = pregunta.getOpcionDeRespuesta();

        List<PonderacionValorResponseDTO> ponderacionValorResponseDTOs =
                (pregunta.getPonderacionesValores() == null
                        ? List.<PreguntaValorOpcion>of()
                        : pregunta.getPonderacionesValores())
                        .stream()
                        .filter(pvo -> pvo != null && pvo.getValorOpcion() != null)
                        .sorted(Comparator.comparingInt(pvo -> pvo.getValorOpcion().getOrden()))
                        .map(pvo -> PonderacionValorResponseDTO.builder()
                                .idValorOpcion(pvo.getValorOpcion().getId())
                                .orden(pvo.getValorOpcion().getOrden())
                                .descripcion(pvo.getValorOpcion().getDescripcion())
                                .ponderacion(pvo.getPonderacion())
                                .build())
                        .toList();

        return PreguntaDetalleDTO.builder()
                .id(pregunta.getId())
                .nombre(pregunta.getNombre())
                .enunciado(pregunta.getEnunciado())
                .descripcion(pregunta.getDescripcion())
                .tipoPregunta(pregunta.getTipoPregunta())
                .activa(pregunta.isActiva())
                .codigoCompetencia(competencia != null ? competencia.getCodigo() : null)
                .nombreCompetencia(competencia != null ? competencia.getNombre() : null)
                .codigoFactor(factor != null ? factor.getCodigo() : null)
                .nombreFactor(factor != null ? factor.getNombre() : null)
                .codigoOpcionRespuesta(opcion != null ? opcion.getCodigo() : null)
                .nombreOpcionRespuesta(opcion != null ? opcion.getNombre() : null)
                .ponderaciones(ponderacionValorResponseDTOs)
                .build();
    }

    private Competencia resolverCompetencia(String codigoCompetencia) {
        String codigoNormalizado = normalizarObligatorio(
                codigoCompetencia, "La competencia es obligatoria.");
        return competenciaDAO.buscarPorNombre("")
                .stream()
                .filter(Objects::nonNull)
                .filter(c -> c.getCodigo() != null && c.getCodigo().equalsIgnoreCase(codigoNormalizado))
                .findFirst()
                .orElseThrow(() -> new EntityNotFoundException(
                        "No existe una competencia activa con el código: " + codigoCompetencia));
    }

    private Factor resolverFactor(Competencia competencia, String codigoFactor) {
        String codigoNormalizado = normalizarObligatorio(
                codigoFactor, "El factor es obligatorio.");
        Stream<Factor> factoresStream = (competencia != null)
                ? competenciaDAO.obtenerFactores(competencia).stream()
                : competenciaDAO.buscarPorNombre("")
                .stream()
                .filter(Objects::nonNull)
                .flatMap(c -> competenciaDAO.obtenerFactores(c).stream());

        return factoresStream
                .filter(Objects::nonNull)
                .filter(Factor::isActivo)
                .filter(f -> f.getCodigo() != null && f.getCodigo().equalsIgnoreCase(codigoNormalizado))
                .findFirst()
                .orElseThrow(() -> new EntityNotFoundException(
                        "No existe un factor activo con el código: " + codigoFactor));
    }

    private Map<ValorOpcion, Double> validarYResolverPonderaciones(OpcionDeRespuesta opcion, List<PonderacionValorRequestDTO> ponderacionesRequest) {
        Map<UUID, ValorOpcion> valoresActivosPorId = (opcion.getValores() == null
            ? List.<ValorOpcion>of()
            : opcion.getValores()).stream()
                .filter(Objects::nonNull)
                .filter(ValorOpcion::isActivo)
                .collect(Collectors.toMap(
                        ValorOpcion::getId,
                        Function.identity(),
                        (a, b) -> a,
                        LinkedHashMap::new
                ));

        if (valoresActivosPorId.isEmpty()) {
            throw new IllegalArgumentException("La opción de respuesta seleccionada no posee valores activos.");
        }

        if (ponderacionesRequest == null || ponderacionesRequest.isEmpty()) {
            throw new PonderacionInvalidaException(
                    "Debe asignar ponderaciones a todos los valores de la opción de respuesta.");
        }

        Predicate<PonderacionValorRequestDTO> itemValido = item -> item != null
                && item.getIdValorOpcion() != null
                && item.getPonderacion() != null
                && !Double.isNaN(item.getPonderacion())
                && !Double.isInfinite(item.getPonderacion())
                && item.getPonderacion() >= 0.0
                && item.getPonderacion() <= 10.0;

        if (!ponderacionesRequest.stream().allMatch(itemValido)) {
            throw new PonderacionInvalidaException(
                    "Todas las ponderaciones deben corresponder a un valor válido y estar entre 0 y 10."
            );
        }

        long idsUnicos = ponderacionesRequest.stream()
                .map(PonderacionValorRequestDTO::getIdValorOpcion)
                .distinct()
                .count();

        if (idsUnicos != ponderacionesRequest.size()) {
            throw new PonderacionInvalidaException(
                    "No pueden existir valores de opción repetidos en las ponderaciones.");
        }

        boolean todosPertenecen = ponderacionesRequest.stream()
                .map(PonderacionValorRequestDTO::getIdValorOpcion)
                .allMatch(valoresActivosPorId::containsKey);

        if (!todosPertenecen || ponderacionesRequest.size() != valoresActivosPorId.size()) {
            throw new PonderacionInvalidaException(
                    "Debe asignar una ponderación a cada uno de los valores activos de la opción de respuesta.");
        }

        double suma = ponderacionesRequest.stream()
                .mapToDouble(PonderacionValorRequestDTO::getPonderacion)
                .sum();

        if (Math.abs(suma -10.0) > 1e-6) {
            throw new PonderacionInvalidaException(
                    "Las ponderaciones de la pregunta deben sumar exactamente 10 puntos (suma actual: " + suma + ").");
        }

        Map<UUID, Double> ponderacionPorId = ponderacionesRequest.stream()
                .collect(Collectors.toMap(
                        PonderacionValorRequestDTO::getIdValorOpcion,
                        PonderacionValorRequestDTO::getPonderacion
                ));

        return valoresActivosPorId.values().stream()
                .sorted(Comparator.comparingInt(ValorOpcion::getOrden))
                .collect(Collectors.toMap(
                        Function.identity(),
                        v -> ponderacionPorId.get(v.getId()),
                        (a, b) -> a,
                        LinkedHashMap::new
                ));
    }

    private void validarUnicidadPregunta(
            UUID idExcluido,
            Factor factor,
            String nombreNormalizado,
            String enunciadoNormalizado) {
        List<Pregunta> todasActivas = preguntaDAO.buscar(null, null, "");
        List<Pregunta> preguntasActivas = (todasActivas == null) ? List.of() : todasActivas;

        if (preguntasActivas.stream()
                .filter(Objects::nonNull)
                .filter(p -> idExcluido == null || !idExcluido.equals(p.getId()))
                .anyMatch(p -> p.getNombre() != null && p.getNombre().equalsIgnoreCase(nombreNormalizado))) {
            throw new IllegalArgumentException("Ya existe una pregunta con el nombre: " + nombreNormalizado);
        }

        if (preguntasActivas.stream()
                .filter(Objects::nonNull)
                .filter(p -> idExcluido == null || !idExcluido.equals(p.getId()))
                .anyMatch(p -> Objects.equals(p.getFactor(), factor)
                        && p.getEnunciado() != null
                        && p.getEnunciado().equalsIgnoreCase(enunciadoNormalizado))) {
            throw new IllegalArgumentException(
                    "Ya existe una pregunta con el mismo enunciado para la competencia y factor seleccionados.");
        }
    }

    private String normalizarObligatorio(String valor, String mensajeError) {
        if (valor == null || valor.isBlank()) {
            throw new IllegalArgumentException(mensajeError);
        }
        return valor.trim();
    }

    private OpcionDeRespuesta resolverOpcionDeRespuesta(String codigoOpcion) {
        String codigoNormalizado = normalizarObligatorio(
                codigoOpcion, "La opción de respuesta es obligatoria.");
        List<OpcionDeRespuesta> opcionesActivas = preguntaDAO.buscarOpcionesDeRespuesta("");
        return (opcionesActivas == null ? List.<OpcionDeRespuesta>of() : opcionesActivas).stream()
                .filter(Objects::nonNull)
                .filter(OpcionDeRespuesta::isActiva)
                .filter(o -> o.getCodigo() != null && o.getCodigo().equalsIgnoreCase(codigoNormalizado))
                .findFirst()
                .orElseThrow(() -> new EntityNotFoundException(
                        "No existe una opción de respuesta activa con el código: " + codigoOpcion));
    }

    private void agregarPonderacionesAPregunta(
            Pregunta pregunta,
            Map<ValorOpcion, Double> ponderacionesValidadas) {
        ponderacionesValidadas.entrySet().stream()
                .map(entry -> PreguntaValorOpcion.builder()
                        .pregunta(pregunta)
                        .valorOpcion(entry.getKey())
                        .ponderacion(entry.getValue())
                        .build())
                .forEach(pregunta.getPonderacionesValores()::add);
    }

    private void actualizarPonderacionesPregunta(
            Pregunta pregunta,
            OpcionDeRespuesta opcionNueva,
            Map<ValorOpcion, Double> ponderacionesValidadas) {
        if (pregunta.getPonderacionesValores() == null) {
            pregunta.setPonderacionesValores(new ArrayList<>());
        }

        OpcionDeRespuesta opcionActual = pregunta.getOpcionDeRespuesta();
        boolean mismaOpcion = opcionActual != null
                && opcionActual.getCodigo() != null
                && opcionActual.getCodigo().equalsIgnoreCase(opcionNueva.getCodigo());

        if (!mismaOpcion) {
            pregunta.setOpcionDeRespuesta(opcionNueva);
            pregunta.getPonderacionesValores().clear();
            agregarPonderacionesAPregunta(pregunta, ponderacionesValidadas);
            return;
        }

        Map<UUID, Double> ponderacionPorValorId = ponderacionesValidadas.entrySet().stream()
                .collect(Collectors.toMap(
                        e -> e.getKey().getId(),
                        Map.Entry::getValue
                ));

        Set<UUID> valoresYaPresentes = new HashSet<>();
        Iterator<PreguntaValorOpcion> it = pregunta.getPonderacionesValores().iterator();
        while (it.hasNext()) {
            PreguntaValorOpcion pv = it.next();
            UUID idValor = (pv.getValorOpcion() != null) ? pv.getValorOpcion().getId() : null;
            if (idValor != null && ponderacionPorValorId.containsKey(idValor)) {
                pv.setPonderacion(ponderacionPorValorId.get(idValor));
                valoresYaPresentes.add(idValor);
            } else {
                it.remove();
            }
        }

        ponderacionesValidadas.entrySet().stream()
                .filter(entry -> !valoresYaPresentes.contains(entry.getKey().getId()))
                .map(entry -> PreguntaValorOpcion.builder()
                        .pregunta(pregunta)
                        .valorOpcion(entry.getKey())
                        .ponderacion(entry.getValue())
                        .build())
                .forEach(pregunta.getPonderacionesValores()::add);
    }
}
