package com.grupo_3.tp_capital_humano.application.service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Predicate;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.grupo_3.tp_capital_humano.application.dto.EvaluacionResumenDTO;
import com.grupo_3.tp_capital_humano.application.dto.ItemOrdenMeritoDTO;
import com.grupo_3.tp_capital_humano.application.dto.OrdenMeritoDTO;
import com.grupo_3.tp_capital_humano.application.dto.PuestoResumenOrdenDTO;
import com.grupo_3.tp_capital_humano.application.ports.in.ServicioOrdenMerito;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.EvaluacionDAO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.PuestoDAO;
import com.grupo_3.tp_capital_humano.domain.model.entities.Candidato;
import com.grupo_3.tp_capital_humano.domain.model.entities.Competencia;
import com.grupo_3.tp_capital_humano.domain.model.entities.Cuestionario;
import com.grupo_3.tp_capital_humano.domain.model.entities.Evaluacion;
import com.grupo_3.tp_capital_humano.domain.model.entities.PonderacionPuesto;
import com.grupo_3.tp_capital_humano.domain.model.entities.Puesto;
import com.grupo_3.tp_capital_humano.domain.model.entities.ResultadoCompetencia;
import com.grupo_3.tp_capital_humano.domain.model.enums.NombreEstadoCuestionario;

import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;

/**
 * Servicio de aplicación que implementa el caso de uso Emitir Orden de Mérito
 * (CU 28). Permite buscar puestos con sus contadores de evaluaciones, consultar
 * evaluaciones por puesto y emitir el reporte clasificado en Aprobados,
 * No Aprobados y Cuestionarios No Completos.
 */
@Service
@RequiredArgsConstructor
public class OrdenMeritoServiceImpl implements ServicioOrdenMerito {

    public static final String CATEGORIA_APROBADO = "APROBADO";
    public static final String CATEGORIA_NO_APROBADO = "NO_APROBADO";
    public static final String CATEGORIA_NO_COMPLETO = "NO_COMPLETO";

    private static final DateTimeFormatter FORMATO_FECHA_HORA = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    private final PuestoDAO puestoDAO;
    private final EvaluacionDAO evaluacionDAO;

    private final Predicate<Cuestionario> esCuestionarioCompleto = c -> c != null
            && c.getNombreEstado() == NombreEstadoCuestionario.COMPLETO;

    /**
     * Busca puestos activos según filtros opcionales y calcula la cantidad de
     * evaluaciones, candidatos y cuestionarios completos para cada puesto
     * (CU 28 — Pasos 1 a 4).
     *
     * @param codigo  filtro parcial por código de puesto (opcional).
     * @param nombre  filtro parcial por nombre de puesto (opcional).
     * @param empresa filtro parcial por empresa (opcional).
     * @return lista ordenada alfabéticamente de puestos con sus totales resumidos.
     */
    @Transactional(readOnly = true)
    public List<PuestoResumenOrdenDTO> buscarPuestosConResumen(String codigo, String nombre, String empresa) {
        List<Puesto> puestos = puestoDAO.buscarPorFiltros(
                normalizarFiltro(codigo),
                normalizarFiltro(nombre),
                normalizarFiltro(empresa));

        if (puestos == null) {
            return List.of();
        }

        return puestos.stream()
                .filter(Objects::nonNull)
                .map(this::construirResumenPuesto)
                .sorted(Comparator.comparing(
                        PuestoResumenOrdenDTO::getNombre,
                        Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER)))
                .toList();
    }

    /**
     * Obtiene el listado de evaluaciones registradas para un puesto determinado
     * (CU 28 — Pasos 5 y 6). Si el puesto no posee evaluaciones lanza conflicto
     * (Flujo 6.A).
     *
     * @param puestoCodigo código único del puesto.
     * @return lista de evaluaciones ordenadas de más reciente a más antigua.
     * @throws EntityNotFoundException si el puesto no existe o está inactivo.
     * @throws IllegalStateException   si el puesto no posee evaluaciones asociadas (Flujo 6.A).
     */
    @Transactional(readOnly = true)
    public List<EvaluacionResumenDTO> obtenerEvaluacionesDePuesto(String puestoCodigo) {
        Puesto puesto = obtenerPuestoConCompetencias(puestoCodigo);
        List<Evaluacion> evaluaciones = obtenerEvaluacionesRequeridas(puesto);

        return evaluaciones.stream()
                .map(evaluacion -> {
                    List<Cuestionario> cuestionarios = obtenerCuestionariosDeEvaluacion(evaluacion);
                    int completos = (int) cuestionarios.stream()
                            .filter(esCuestionarioCompleto)
                            .count();
                    return EvaluacionResumenDTO.builder()
                            .evaluacionId(evaluacion.getId())
                            .fechaCreacion(evaluacion.getFechaCreacion())
                            .activa(evaluacion.isActiva())
                            .cantidadCandidatos(cuestionarios.size())
                            .cuestionariosCompletos(completos)
                            .build();
                })
                .sorted(Comparator.comparing(
                        EvaluacionResumenDTO::getFechaCreacion,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    /**
     * Implementación del puerto de entrada {@link ServicioOrdenMerito}. Emite el
     * orden de mérito contemplando todas las evaluaciones del puesto.
     *
     * @param puestoCodigo código único del puesto.
     * @return reporte de orden de mérito completo.
     */
    @Override
    @Transactional(readOnly = true)
    public OrdenMeritoDTO generarOrdenMerito(String puestoCodigo) {
        return generarOrdenMerito(puestoCodigo, null);
    }

    /**
     * Emite el orden de mérito de un puesto filtrando opcionalmente por uno o más
     * identificadores de evaluación. Si {@code evaluacionIds} es nulo o vacío,
     * incluye todas las evaluaciones del puesto (CU 28 — Paso 7).
     *
     * @param puestoCodigo  código único del puesto.
     * @param evaluacionIds identificadores de evaluaciones seleccionadas (opcional; vacío = TODAS).
     * @return reporte clasificado en Aprobados, No Aprobados y No Completos con sus totales.
     * @throws EntityNotFoundException si el puesto o alguna evaluación solicitada no existen.
     * @throws IllegalStateException   si el puesto no posee evaluaciones asociadas (Flujo 6.A).
     */
    @Transactional(readOnly = true)
    public OrdenMeritoDTO generarOrdenMerito(String puestoCodigo, List<UUID> evaluacionIds) {
        Puesto puesto = obtenerPuestoConCompetencias(puestoCodigo);
        List<Evaluacion> todasLasEvaluaciones = obtenerEvaluacionesRequeridas(puesto);

        List<Evaluacion> evaluacionesSeleccionadas = filtrarEvaluaciones(todasLasEvaluaciones, evaluacionIds);
        boolean incluyeTodas = (evaluacionIds == null || evaluacionIds.isEmpty())
                || evaluacionesSeleccionadas.size() == todasLasEvaluaciones.size();

        List<PonderacionPuesto> requisitosPuesto = puesto.getPonderaciones() != null
                ? puesto.getPonderaciones()
                : List.of();

        List<Cuestionario> cuestionarios = evaluacionesSeleccionadas.stream()
                .flatMap(ev -> obtenerCuestionariosDeEvaluacion(ev).stream())
                .filter(Objects::nonNull)
                .filter(c -> c.getCandidato() != null)
                .toList();

        List<ItemOrdenMeritoDTO> aprobados = new ArrayList<>();
        List<ItemOrdenMeritoDTO> noAprobados = new ArrayList<>();
        List<ItemOrdenMeritoDTO> noCompletos = new ArrayList<>();

        for (Cuestionario cuestionario : cuestionarios) {
            if (esCuestionarioCompleto.test(cuestionario)) {
                clasificarCuestionarioCompleto(cuestionario, requisitosPuesto, aprobados, noAprobados);
            } else {
                noCompletos.add(construirItemNoCompleto(cuestionario));
            }
        }

        Comparator<ItemOrdenMeritoDTO> comparadorPuntajeDesc = Comparator
                .comparing(ItemOrdenMeritoDTO::getPuntajeObtenido, Comparator.nullsLast(Comparator.reverseOrder()))
                .thenComparing(ItemOrdenMeritoDTO::getApellidoCandidato,
                        Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER))
                .thenComparing(ItemOrdenMeritoDTO::getNombreCandidato,
                        Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER));

        aprobados.sort(comparadorPuntajeDesc);
        for (int i = 0; i < aprobados.size(); i++) {
            aprobados.get(i).setPosicion(i + 1);
        }

        noAprobados.sort(comparadorPuntajeDesc);

        noCompletos.sort(Comparator
                .comparingInt((ItemOrdenMeritoDTO item) -> prioridadEstadoNoCompleto(item.getEstadoCuestionario()))
                .thenComparing(ItemOrdenMeritoDTO::getApellidoCandidato,
                        Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER))
                .thenComparing(ItemOrdenMeritoDTO::getNombreCandidato,
                        Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER)));

        List<ItemOrdenMeritoDTO> itemsUnificados = new ArrayList<>(
                aprobados.size() + noAprobados.size() + noCompletos.size());
        itemsUnificados.addAll(aprobados);
        itemsUnificados.addAll(noAprobados);
        itemsUnificados.addAll(noCompletos);

        OrdenMeritoDTO reporte = new OrdenMeritoDTO();
        reporte.setFechaEmision(LocalDateTime.now());
        reporte.setPuestoCodigo(puesto.getCodigo());
        reporte.setPuestoNombre(puesto.getNombre());
        reporte.setEmpresa(puesto.getEmpresa());
        reporte.setIncluyeTodasLasEvaluaciones(incluyeTodas);

        if (evaluacionesSeleccionadas.size() == 1) {
            Evaluacion unica = evaluacionesSeleccionadas.get(0);
            reporte.setEvaluacionId(unica.getId());
            reporte.setFechaEvaluacion(unica.getFechaCreacion());
        } else {
            evaluacionesSeleccionadas.stream()
                    .map(Evaluacion::getFechaCreacion)
                    .filter(Objects::nonNull)
                    .max(Comparator.naturalOrder())
                    .ifPresent(reporte::setFechaEvaluacion);
        }

        reporte.setAprobados(aprobados);
        reporte.setNoAprobados(noAprobados);
        reporte.setNoCompletos(noCompletos);
        reporte.setItems(itemsUnificados);
        reporte.setTotalCandidatos(itemsUnificados.size());
        reporte.setTotalAprobados(aprobados.size());
        reporte.setTotalNoAprobados(noAprobados.size());
        reporte.setTotalNoCompletos(noCompletos.size());

        return reporte;
    }

    // =========================================================================
    // Métodos internos de clasificación, puntaje y armado de DTOs
    // =========================================================================

    private PuestoResumenOrdenDTO construirResumenPuesto(Puesto puesto) {
        List<Evaluacion> evaluaciones = evaluacionDAO.obtenerEvaluacionesPorPuesto(puesto);
        if (evaluaciones == null || evaluaciones.isEmpty()) {
            return PuestoResumenOrdenDTO.builder()
                    .codigo(puesto.getCodigo())
                    .nombre(puesto.getNombre())
                    .empresa(puesto.getEmpresa())
                    .cantidadEvaluaciones(0)
                    .cantidadCandidatos(0)
                    .evaluacionesCompletas(0)
                    .build();
        }

        List<Cuestionario> cuestionarios = evaluaciones.stream()
                .flatMap(ev -> obtenerCuestionariosDeEvaluacion(ev).stream())
                .filter(Objects::nonNull)
                .toList();

        int completos = (int) cuestionarios.stream()
                .filter(esCuestionarioCompleto)
                .count();

        return PuestoResumenOrdenDTO.builder()
                .codigo(puesto.getCodigo())
                .nombre(puesto.getNombre())
                .empresa(puesto.getEmpresa())
                .cantidadEvaluaciones(evaluaciones.size())
                .cantidadCandidatos(cuestionarios.size())
                .evaluacionesCompletas(completos)
                .build();
    }

    private Puesto obtenerPuestoConCompetencias(String puestoCodigo) {
        if (puestoCodigo == null || puestoCodigo.isBlank()) {
            throw new IllegalArgumentException("El código de puesto es obligatorio.");
        }
        String codigoNormalizado = puestoCodigo.trim();
        return puestoDAO.obtenerConCompetencias(codigoNormalizado)
                .filter(Puesto::isActivo)
                .orElseThrow(() -> new EntityNotFoundException(
                        "No se encontró el puesto activo con código '" + codigoNormalizado + "'."));
    }

    private List<Evaluacion> obtenerEvaluacionesRequeridas(Puesto puesto) {
        List<Evaluacion> evaluaciones = evaluacionDAO.obtenerEvaluacionesPorPuesto(puesto);
        if (evaluaciones == null || evaluaciones.isEmpty()) {
            throw new IllegalStateException(
                    "El puesto seleccionado (" + puesto.getNombre() + ") no posee evaluaciones asociadas.");
        }
        return evaluaciones;
    }

    private List<Evaluacion> filtrarEvaluaciones(List<Evaluacion> evaluacionesDelPuesto, List<UUID> evaluacionIds) {
        if (evaluacionIds == null || evaluacionIds.isEmpty()) {
            return evaluacionesDelPuesto;
        }

        Set<UUID> idsSolicitados = evaluacionIds.stream()
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        if (idsSolicitados.isEmpty()) {
            return evaluacionesDelPuesto;
        }

        List<Evaluacion> filtradas = evaluacionesDelPuesto.stream()
                .filter(ev -> idsSolicitados.contains(ev.getId()))
                .toList();

        if (filtradas.isEmpty()) {
            throw new EntityNotFoundException(
                    "Ninguna de las evaluaciones seleccionadas pertenece al puesto indicado.");
        }

        return filtradas;
    }

    private List<Cuestionario> obtenerCuestionariosDeEvaluacion(Evaluacion evaluacion) {
        List<Cuestionario> lista = evaluacionDAO.obtenerCuestionariosPorEvaluacion(evaluacion);
        return lista != null ? lista : List.of();
    }

    private void clasificarCuestionarioCompleto(
            Cuestionario cuestionario,
            List<PonderacionPuesto> requisitosPuesto,
            List<ItemOrdenMeritoDTO> aprobados,
            List<ItemOrdenMeritoDTO> noAprobados) {

        List<ResultadoCompetencia> resultados = evaluacionDAO.obtenerResultadosPorCuestionario(cuestionario);
        Map<String, Float> puntajesPorCompetencia = (resultados != null ? resultados : List.<ResultadoCompetencia>of())
                .stream()
                .filter(rc -> rc.getCompetencia() != null && rc.getCompetencia().getCodigo() != null)
                .collect(Collectors.toMap(
                        rc -> rc.getCompetencia().getCodigo(),
                        ResultadoCompetencia::getPuntajeObtenido,
                        (a, b) -> b));

        List<String> competenciasFalladas = new ArrayList<>();
        double sumaPuntajes = 0.0;
        int competenciasEvaluadas = 0;

        if (!requisitosPuesto.isEmpty()) {
            for (PonderacionPuesto requisito : requisitosPuesto) {
                Competencia comp = requisito.getCompetencia();
                if (comp == null || !comp.isActiva()) {
                    continue;
                }
                competenciasEvaluadas++;
                Float obtenido = puntajesPorCompetencia.get(comp.getCodigo());
                double puntaje = obtenido != null ? obtenido : 0.0;
                sumaPuntajes += puntaje;

                if (obtenido == null || puntaje < requisito.getPonderacionMinima()) {
                    competenciasFalladas.add(String.format(
                            Locale.US, "%s (%.2f / mín. %.2f)",
                            comp.getNombre(), puntaje, requisito.getPonderacionMinima()));
                }
            }
        } else if (!puntajesPorCompetencia.isEmpty()) {
            competenciasEvaluadas = puntajesPorCompetencia.size();
            sumaPuntajes = puntajesPorCompetencia.values().stream()
                    .mapToDouble(Float::doubleValue)
                    .sum();
        }

        float puntajeTotal = competenciasEvaluadas > 0
                ? (float) (Math.round((sumaPuntajes / competenciasEvaluadas) * 1000.0) / 1000.0)
                : 0.0f;

        boolean aprueba = competenciasEvaluadas > 0 && competenciasFalladas.isEmpty();
        Candidato candidato = cuestionario.getCandidato();

        String datosAdicionales = aprueba
                ? construirDetalleAprobado(cuestionario)
                : "No alcanzó el mínimo en: " + String.join("; ", competenciasFalladas);

        ItemOrdenMeritoDTO item = ItemOrdenMeritoDTO.builder()
                .posicion(null)
                .nroCandidato(candidato.getNroCandidato())
                .tipoDocumento(candidato.getTipoDocumento())
                .nroDocumento(candidato.getNroDocumento())
                .apellidoCandidato(candidato.getApellido())
                .nombreCandidato(candidato.getNombre())
                .puntajeObtenido(puntajeTotal)
                .estadoCuestionario(cuestionario.getNombreEstado())
                .categoria(aprueba ? CATEGORIA_APROBADO : CATEGORIA_NO_APROBADO)
                .datosAdicionales(datosAdicionales)
                .build();

        if (aprueba) {
            aprobados.add(item);
        } else {
            noAprobados.add(item);
        }
    }

    private ItemOrdenMeritoDTO construirItemNoCompleto(Cuestionario cuestionario) {
        Candidato candidato = cuestionario.getCandidato();
        return ItemOrdenMeritoDTO.builder()
                .posicion(null)
                .nroCandidato(candidato.getNroCandidato())
                .tipoDocumento(candidato.getTipoDocumento())
                .nroDocumento(candidato.getNroDocumento())
                .apellidoCandidato(candidato.getApellido())
                .nombreCandidato(candidato.getNombre())
                .puntajeObtenido(null)
                .estadoCuestionario(cuestionario.getNombreEstado())
                .categoria(CATEGORIA_NO_COMPLETO)
                .datosAdicionales(construirDetalleNoCompleto(cuestionario))
                .build();
    }

    private String construirDetalleAprobado(Cuestionario cuestionario) {
        if (cuestionario.getFechaFin() != null) {
            return "Finalizado el " + cuestionario.getFechaFin().format(FORMATO_FECHA_HORA);
        }
        return "Cumple todas las competencias requeridas";
    }

    private String construirDetalleNoCompleto(Cuestionario cuestionario) {
        StringBuilder detalle = new StringBuilder();
        detalle.append("Accesos: ").append(cuestionario.getCantidadAccesos());
        if (cuestionario.getUltimoIngreso() != null) {
            detalle.append(" · Último ingreso: ")
                    .append(cuestionario.getUltimoIngreso().format(FORMATO_FECHA_HORA));
        } else {
            detalle.append(" · Sin ingresos registrados");
        }
        return detalle.toString();
    }

    private int prioridadEstadoNoCompleto(NombreEstadoCuestionario estado) {
        if (estado == null) {
            return 99;
        }
        return switch (estado) {
            case EN_PROCESO -> 1;
            case INCOMPLETO -> 2;
            case ACTIVO -> 3;
            case SIN_CONTESTAR -> 4;
            case COMPLETO -> 0;
        };
    }

    private String normalizarFiltro(String valor) {
        return (valor == null) ? "" : valor.trim();
    }
}
