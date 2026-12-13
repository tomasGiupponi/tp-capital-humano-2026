package com.grupo_3.tp_capital_humano.application.service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.grupo_3.tp_capital_humano.application.dto.CompetenciaDTO;
import com.grupo_3.tp_capital_humano.application.dto.CrearCompetenciaRequestDTO;
import com.grupo_3.tp_capital_humano.application.dto.CrearFactorRequestDTO;
import com.grupo_3.tp_capital_humano.application.dto.CrearPuestoRequestDTO;
import com.grupo_3.tp_capital_humano.application.dto.FactorDTO;
import com.grupo_3.tp_capital_humano.application.dto.PonderacionCompetenciaRequestDTO;
import com.grupo_3.tp_capital_humano.application.dto.PonderacionPuestoDTO;
import com.grupo_3.tp_capital_humano.application.dto.PuestoDTO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.CompetenciaDAO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.PuestoDAO;
import com.grupo_3.tp_capital_humano.domain.exception.PonderacionInvalidaException;
import com.grupo_3.tp_capital_humano.domain.model.entities.Competencia;
import com.grupo_3.tp_capital_humano.domain.model.entities.Factor;
import com.grupo_3.tp_capital_humano.domain.model.entities.PonderacionPuesto;
import com.grupo_3.tp_capital_humano.domain.model.entities.PonderacionPuestoId;
import com.grupo_3.tp_capital_humano.domain.model.entities.Puesto;

import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;

/**
 * Servicio cohesivo del catálogo estructural responsable de la consulta y el
 * alta de Competencias (CU 12/13), Factores (CU 16/17) y Puestos con sus
 * ponderaciones mínimas (CU 08/09).
 *
 * <p>Aplica SRP y DIP inyectando únicamente las interfaces {@link PuestoDAO} y
 * {@link CompetenciaDAO}.
 */
@Service
@RequiredArgsConstructor
public class GestionEstructuraServiceImpl {

    private static final double PONDERACION_MINIMA = 0.0;
    private static final double PONDERACION_MAXIMA = 10.0;

    private static final Function<Competencia, CompetenciaDTO> A_COMPETENCIA_DTO = comp -> CompetenciaDTO.builder()
            .codigo(comp.getCodigo())
            .nombre(comp.getNombre())
            .descripcion(comp.getDescripcion())
            .tipo(comp.getTipo())
            .activa(comp.isActiva())
            .build();

    private static final Function<Factor, FactorDTO> A_FACTOR_DTO = factor -> FactorDTO.builder()
            .codigo(factor.getCodigo())
            .nombre(factor.getNombre())
            .descripcion(factor.getDescripcion())
            .nroOrden(factor.getNroOrden())
            .codigoCompetencia(factor.getCompetencia() != null ? factor.getCompetencia().getCodigo() : null)
            .nombreCompetencia(factor.getCompetencia() != null ? factor.getCompetencia().getNombre() : null)
            .activo(factor.isActivo())
            .build();

    private static final Function<Puesto, PuestoDTO> A_PUESTO_DTO = puesto -> {
        List<PonderacionPuestoDTO> ponderaciones = (puesto.getPonderaciones() == null)
                ? List.of()
                : puesto.getPonderaciones().stream()
                        .filter(p -> p.getCompetencia() != null)
                        .map(p -> PonderacionPuestoDTO.builder()
                                .codigoCompetencia(p.getCompetencia().getCodigo())
                                .nombreCompetencia(p.getCompetencia().getNombre())
                                .tipoCompetencia(p.getCompetencia().getTipo())
                                .ponderacionMinima(p.getPonderacion())
                                .build())
                        .sorted(Comparator.comparing(PonderacionPuestoDTO::getCodigoCompetencia))
                        .toList();

        return PuestoDTO.builder()
                .codigo(puesto.getCodigo())
                .nombre(puesto.getNombre())
                .descripcion(puesto.getDescripcion())
                .empresa(puesto.getEmpresa())
                .activo(puesto.isActivo())
                .ponderaciones(ponderaciones)
                .build();
    };

    private final PuestoDAO puestoDAO;
    private final CompetenciaDAO competenciaDAO;

    // =========================================================================
    // COMPETENCIAS (CU 12 y CU 13)
    // =========================================================================

    /**
     * Lista las competencias activas aplicando opcionalmente un filtro parcial por
     * nombre con criterio "contiene" (CU 12).
     *
     * @param nombre texto parcial para filtrar por nombre (si es nulo o vacío retorna todas).
     * @return lista de competencias activas ordenadas por código.
     */
    @Transactional(readOnly = true)
    public List<CompetenciaDTO> listarCompetencias(String nombre) {
        String filtro = normalizarFiltro(nombre);
        return competenciaDAO.buscarPorNombre(filtro).stream()
                .filter(Competencia::isActiva)
                .sorted(Comparator.comparing(Competencia::getCodigo))
                .map(A_COMPETENCIA_DTO)
                .toList();
    }

    /**
     * Da de alta una nueva competencia validando obligatoriedad y unicidad de código
     * y nombre entre las competencias existentes (CU 13).
     *
     * @param request datos de la nueva competencia.
     * @return competencia creada y persistida.
     * @throws IllegalArgumentException si los datos son inválidos o el código/nombre ya existen.
     */
    @Transactional
    public CompetenciaDTO darDeAltaCompetencia(CrearCompetenciaRequestDTO request) {
        if (request == null) {
            throw new IllegalArgumentException("Los datos de la competencia son obligatorios.");
        }

        String codigo = exigirTexto(request.getCodigo(), "código de competencia").toUpperCase(Locale.ROOT);
        String nombre = exigirTexto(request.getNombre(), "nombre de competencia");
        String descripcion = exigirTexto(request.getDescripcion(), "descripción de competencia");
        if (request.getTipo() == null) {
            throw new IllegalArgumentException("El tipo de competencia es obligatorio.");
        }

        List<Competencia> existentes = competenciaDAO.buscarPorNombre(null);
        Predicate<Competencia> mismoCodigo = c -> c.getCodigo() != null && c.getCodigo().equalsIgnoreCase(codigo);
        Predicate<Competencia> mismoNombre = c -> c.getNombre() != null && c.getNombre().equalsIgnoreCase(nombre);

        if (existentes.stream().anyMatch(mismoCodigo)) {
            throw new IllegalArgumentException("Ya existe una competencia con el código '" + codigo + "'.");
        }
        if (existentes.stream().anyMatch(mismoNombre)) {
            throw new IllegalArgumentException("Ya existe una competencia con el nombre '" + nombre + "'.");
        }

        Competencia nueva = Competencia.builder()
                .codigo(codigo)
                .nombre(nombre)
                .descripcion(descripcion)
                .tipo(request.getTipo())
                .activa(true)
                .build();

        competenciaDAO.guardar(nueva);
        return A_COMPETENCIA_DTO.apply(nueva);
    }

    // =========================================================================
    // FACTORES (CU 16 y CU 17)
    // =========================================================================

    /**
     * Obtiene los factores activos pertenecientes a una competencia dada, ordenados
     * por {@code nroOrden} ascendente (soporte para combos en cascada y CU 16/20/21).
     *
     * @param codigoCompetencia código único de la competencia.
     * @return lista de factores activos de la competencia ordenados por {@code nroOrden}.
     * @throws EntityNotFoundException si no existe una competencia activa con ese código.
     */
    @Transactional(readOnly = true)
    public List<FactorDTO> listarFactoresPorCompetencia(String codigoCompetencia) {
        Competencia competencia = buscarCompetenciaActivaPorCodigo(codigoCompetencia);

        return competenciaDAO.obtenerFactores(competencia).stream()
                .filter(Factor::isActivo)
                .sorted(Comparator.comparingInt(Factor::getNroOrden))
                .map(A_FACTOR_DTO)
                .toList();
    }

    /**
     * Lista factores activos aplicando filtros opcionales "contiene" por nombre de
     * competencia y nombre de factor, ordenados alfabéticamente por nombre de factor (CU 16).
     *
     * @param nombreCompetencia texto parcial de nombre de competencia (opcional).
     * @param nombreFactor      texto parcial de nombre de factor (opcional).
     * @return lista de factores coincidentes ordenados por nombre.
     */
    @Transactional(readOnly = true)
    public List<FactorDTO> buscarFactores(String nombreCompetencia, String nombreFactor) {
        String filtroComp = normalizarFiltro(nombreCompetencia);
        String filtroFactor = normalizarFiltro(nombreFactor);

        Predicate<Factor> coincideNombreFactor = f -> filtroFactor == null
                || (f.getNombre() != null
                        && f.getNombre().toLowerCase(Locale.ROOT).contains(filtroFactor.toLowerCase(Locale.ROOT)));

        return competenciaDAO.buscarPorNombre(filtroComp).stream()
                .filter(Competencia::isActiva)
                .flatMap(comp -> competenciaDAO.obtenerFactores(comp).stream())
                .filter(Factor::isActivo)
                .filter(coincideNombreFactor)
                .sorted(Comparator.comparing(Factor::getNombre, String.CASE_INSENSITIVE_ORDER))
                .map(A_FACTOR_DTO)
                .toList();
    }

    /**
     * Da de alta un nuevo factor dentro de una competencia validando existencia de
     * la competencia, unicidad de código/nombre y que el número de orden sea único
     * y estrictamente consecutivo ({@code maxOrden + 1}) dentro de esa competencia (CU 17).
     *
     * @param request datos del nuevo factor.
     * @return factor creado y persistido.
     * @throws EntityNotFoundException  si la competencia asociada no existe o está inactiva.
     * @throws IllegalArgumentException si el código/nombre ya existen o el orden es duplicado/no consecutivo.
     */
    @Transactional
    public FactorDTO darDeAltaFactor(CrearFactorRequestDTO request) {
        if (request == null) {
            throw new IllegalArgumentException("Los datos del factor son obligatorios.");
        }

        String codigo = exigirTexto(request.getCodigo(), "código de factor").toUpperCase(Locale.ROOT);
        String nombre = exigirTexto(request.getNombre(), "nombre de factor");
        String descripcion = exigirTexto(request.getDescripcion(), "descripción de factor");
        String codigoCompetencia = exigirTexto(request.getCodigoCompetencia(), "código de competencia")
                .toUpperCase(Locale.ROOT);

        if (request.getNroOrden() == null || request.getNroOrden() < 1) {
            throw new IllegalArgumentException("El número de orden del factor debe ser un entero mayor o igual a 1.");
        }
        int nroOrden = request.getNroOrden();

        Competencia competencia = buscarCompetenciaActivaPorCodigo(codigoCompetencia);
        List<Factor> factoresDeCompetencia = competenciaDAO.obtenerFactores(competencia).stream()
                .filter(Factor::isActivo)
                .toList();

        // Validar unicidad de código y nombre frente a los factores activos de la competencia y catálogo
        List<Factor> todosFactoresActivos = competenciaDAO.buscarPorNombre(null).stream()
                .filter(Competencia::isActiva)
                .flatMap(comp -> competenciaDAO.obtenerFactores(comp).stream())
                .filter(Factor::isActivo)
                .toList();

        Predicate<Factor> mismoCodigo = f -> f.getCodigo() != null && f.getCodigo().equalsIgnoreCase(codigo);
        Predicate<Factor> mismoNombre = f -> f.getNombre() != null && f.getNombre().equalsIgnoreCase(nombre);

        if (todosFactoresActivos.stream().anyMatch(mismoCodigo)
                || factoresDeCompetencia.stream().anyMatch(mismoCodigo)) {
            throw new IllegalArgumentException("Ya existe un factor con el código '" + codigo + "'.");
        }
        if (factoresDeCompetencia.stream().anyMatch(mismoNombre)) {
            throw new IllegalArgumentException(
                    "Ya existe un factor con el nombre '" + nombre + "' para la competencia '" + competencia.getNombre() + "'.");
        }

        // Validar orden no duplicado y estrictamente consecutivo (1..N) dentro de la competencia
        boolean ordenDuplicado = factoresDeCompetencia.stream()
                .anyMatch(f -> f.getNroOrden() == nroOrden);
        if (ordenDuplicado) {
            throw new IllegalArgumentException(
                    "El número de orden " + nroOrden + " ya existe para la competencia '" + competencia.getNombre() + "'.");
        }

        int ordenEsperado = factoresDeCompetencia.stream()
                .mapToInt(Factor::getNroOrden)
                .max()
                .orElse(0) + 1;

        if (nroOrden != ordenEsperado) {
            throw new IllegalArgumentException(
                    "El número de orden debe ser consecutivo para la competencia '" + competencia.getNombre()
                            + "'. El próximo orden válido es " + ordenEsperado + ".");
        }

        Factor nuevo = Factor.builder()
                .codigo(codigo)
                .nombre(nombre)
                .descripcion(descripcion)
                .nroOrden(nroOrden)
                .competencia(competencia)
                .activo(true)
                .build();

        competenciaDAO.guardarFactor(nuevo);
        return A_FACTOR_DTO.apply(nuevo);
    }

    // =========================================================================
    // PUESTOS (CU 08 y CU 09)
    // =========================================================================

    /**
     * Busca puestos activos aplicando filtros opcionales "contiene" por código,
     * nombre y empresa (CU 08).
     *
     * @param codigo  filtro parcial por código (opcional).
     * @param nombre  filtro parcial por nombre (opcional).
     * @param empresa filtro parcial por empresa (opcional).
     * @return lista de puestos activos con sus competencias y ponderaciones.
     */
    @Transactional(readOnly = true)
    public List<PuestoDTO> listarPuestos(String codigo, String nombre, String empresa) {
        String filtroCodigo = normalizarFiltro(codigo);
        String filtroNombre = normalizarFiltro(nombre);
        String filtroEmpresa = normalizarFiltro(empresa);

        return puestoDAO.buscarPorFiltros(filtroCodigo, filtroNombre, filtroEmpresa).stream()
                .filter(Puesto::isActivo)
                .sorted(Comparator.comparing(Puesto::getCodigo))
                .map(A_PUESTO_DTO)
                .toList();
    }

    /**
     * Obtiene un puesto activo con sus competencias y ponderaciones por código.
     *
     * @param codigo código único del puesto.
     * @return detalle del puesto encontrado.
     * @throws EntityNotFoundException si no existe un puesto activo con el código indicado.
     */
    @Transactional(readOnly = true)
    public PuestoDTO obtenerPuestoPorCodigo(String codigo) {
        String codigoNormalizado = exigirTexto(codigo, "código de puesto").toUpperCase(Locale.ROOT);
        Puesto puesto = puestoDAO.obtenerConCompetencias(codigoNormalizado)
                .filter(Puesto::isActivo)
                .orElseThrow(() -> new EntityNotFoundException(
                        "No se encontró un puesto activo con el código '" + codigoNormalizado + "'."));

        return A_PUESTO_DTO.apply(puesto);
    }

    /**
     * Da de alta un nuevo puesto con asignación múltiple de competencias y sus
     * ponderaciones mínimas en el rango {@code [0, 10]} (CU 09).
     *
     * @param request datos del nuevo puesto y lista de competencias con ponderación mínima.
     * @return puesto creado con sus competencias asociadas.
     * @throws PonderacionInvalidaException si alguna ponderación está fuera del rango {@code 0..10}.
     * @throws EntityNotFoundException      si alguna competencia asignada no existe o está inactiva.
     * @throws IllegalArgumentException     si faltan datos, el código/nombre ya existen o hay competencias duplicadas.
     */
    @Transactional
    public PuestoDTO darDeAltaPuesto(CrearPuestoRequestDTO request) {
        if (request == null) {
            throw new IllegalArgumentException("Los datos del puesto son obligatorios.");
        }

        String codigo = exigirTexto(request.getCodigo(), "código del puesto").toUpperCase(Locale.ROOT);
        String nombre = exigirTexto(request.getNombre(), "nombre del puesto");
        String descripcion = exigirTexto(request.getDescripcion(), "descripción del puesto");
        String empresa = exigirTexto(request.getEmpresa(), "empresa");

        List<PonderacionCompetenciaRequestDTO> items = request.getPonderaciones();
        if (items == null || items.isEmpty()) {
            throw new IllegalArgumentException("Debe asignar al menos una competencia al puesto.");
        }

        // Validar unicidad de código y nombre (CU 009 — Flujo Alternativo 2.B)
        if (puestoDAO.obtenerConCompetencias(codigo).isPresent()) {
            throw new IllegalArgumentException("Ya existe un puesto con el código '" + codigo + "'.");
        }

        List<Puesto> puestosActivos = puestoDAO.buscarPorFiltros(null, null, null);
        Predicate<Puesto> mismoCodigo = p -> p.getCodigo() != null && p.getCodigo().equalsIgnoreCase(codigo);
        Predicate<Puesto> mismoNombre = p -> p.getNombre() != null && p.getNombre().equalsIgnoreCase(nombre);

        if (puestosActivos.stream().anyMatch(mismoCodigo)) {
            throw new IllegalArgumentException("Ya existe un puesto con el código '" + codigo + "'.");
        }
        if (puestosActivos.stream().anyMatch(mismoNombre)) {
            throw new IllegalArgumentException("Ya existe un puesto con el nombre '" + nombre + "'.");
        }

        // Mapa de competencias activas indexadas por código en mayúsculas
        Map<String, Competencia> competenciasActivas = competenciaDAO.buscarPorNombre(null).stream()
                .filter(Competencia::isActiva)
                .collect(Collectors.toMap(
                        c -> c.getCodigo().toUpperCase(Locale.ROOT),
                        Function.identity(),
                        (a, b) -> a
                ));

        Puesto nuevoPuesto = Puesto.builder()
                .codigo(codigo)
                .nombre(nombre)
                .descripcion(descripcion)
                .empresa(empresa)
                .activo(true)
                .ponderaciones(new ArrayList<>())
                .build();

        Set<String> competenciasAsignadas = new HashSet<>();
        for (PonderacionCompetenciaRequestDTO item : items) {
            if (item == null) {
                throw new IllegalArgumentException("Cada competencia asignada debe contener datos válidos.");
            }
            String codComp = exigirTexto(item.getCodigoCompetencia(), "código de competencia")
                    .toUpperCase(Locale.ROOT);

            if (!competenciasAsignadas.add(codComp)) {
                throw new IllegalArgumentException(
                        "La competencia '" + codComp + "' no puede asignarse más de una vez al mismo puesto.");
            }

            Double valor = item.getPonderacionMinima();
            if (valor == null || Double.isNaN(valor) || valor < PONDERACION_MINIMA || valor > PONDERACION_MAXIMA) {
                throw new PonderacionInvalidaException(
                        "La ponderación mínima para la competencia '" + codComp
                                + "' debe estar comprendida entre 0 y 10 (recibido: " + valor + ").");
            }

            Competencia competencia = Optional.ofNullable(competenciasActivas.get(codComp))
                    .orElseThrow(() -> new EntityNotFoundException(
                            "No se encontró una competencia activa con el código '" + codComp + "'."));

            PonderacionPuesto ponderacion = PonderacionPuesto.builder()
                    .id(new PonderacionPuestoId(codigo, competencia.getCodigo()))
                    .puesto(nuevoPuesto)
                    .competencia(competencia)
                    .build();
            ponderacion.setPonderacion(valor);
            nuevoPuesto.getPonderaciones().add(ponderacion);
        }

        puestoDAO.guardar(nuevoPuesto);
        return A_PUESTO_DTO.apply(nuevoPuesto);
    }

    private Competencia buscarCompetenciaActivaPorCodigo(String codigoCompetencia) {
        String codigoNormalizado = exigirTexto(codigoCompetencia, "código de competencia")
                .toUpperCase(Locale.ROOT);

        return competenciaDAO.buscarPorNombre(null).stream()
                .filter(Competencia::isActiva)
                .filter(c -> c.getCodigo() != null && c.getCodigo().equalsIgnoreCase(codigoNormalizado))
                .findFirst()
                .orElseThrow(() -> new EntityNotFoundException(
                        "No se encontró una competencia activa con el código '" + codigoNormalizado + "'."));
    }

    private String normalizarFiltro(String valor) {
        return (valor == null || valor.isBlank()) ? null : valor.trim();
    }

    private String exigirTexto(String valor, String nombreCampo) {
        if (valor == null || valor.isBlank()) {
            throw new IllegalArgumentException("El campo '" + nombreCampo + "' es obligatorio.");
        }
        return valor.trim();
    }
}
