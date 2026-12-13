package com.grupo_3.tp_capital_humano.application.service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.grupo_3.tp_capital_humano.application.dto.ArchivoExportadoDTO;
import com.grupo_3.tp_capital_humano.application.dto.CandidatoResumenDTO;
import com.grupo_3.tp_capital_humano.application.dto.ClaveCandidatoDTO;
import com.grupo_3.tp_capital_humano.application.dto.CompetenciaRequeridaDTO;
import com.grupo_3.tp_capital_humano.application.dto.EvaluacionCreadaResponseDTO;
import com.grupo_3.tp_capital_humano.application.dto.GenerarEvaluacionRequestDTO;
import com.grupo_3.tp_capital_humano.application.dto.PuestoEvaluacionDTO;
import com.grupo_3.tp_capital_humano.application.ports.in.EvaluacionCandidatos;
import com.grupo_3.tp_capital_humano.application.ports.out.integration.ExportacionClavesCandidatos;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.CandidatoDAO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.CompetenciaDAO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.ConfiguracionDAO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.EvaluacionDAO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.PreguntaDAO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.PuestoDAO;
import com.grupo_3.tp_capital_humano.domain.exception.CandidatoConCuestionarioActivoException;
import com.grupo_3.tp_capital_humano.domain.exception.PreguntasInsuficientesPorFactorException;
import com.grupo_3.tp_capital_humano.domain.model.entities.Candidato;
import com.grupo_3.tp_capital_humano.domain.model.entities.Competencia;
import com.grupo_3.tp_capital_humano.domain.model.entities.ConfiguracionCuestionario;
import com.grupo_3.tp_capital_humano.domain.model.entities.Cuestionario;
import com.grupo_3.tp_capital_humano.domain.model.entities.Evaluacion;
import com.grupo_3.tp_capital_humano.domain.model.entities.Factor;
import com.grupo_3.tp_capital_humano.domain.model.entities.OpcionDeRespuesta;
import com.grupo_3.tp_capital_humano.domain.model.entities.PonderacionPuesto;
import com.grupo_3.tp_capital_humano.domain.model.entities.Pregunta;
import com.grupo_3.tp_capital_humano.domain.model.entities.Puesto;
import com.grupo_3.tp_capital_humano.domain.patterns.factory.FabricaCuestionarios;
import com.grupo_3.tp_capital_humano.domain.patterns.factory.PlantillaCuestionario;

import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;

/**
 * Servicio de aplicación que implementa el caso de uso Evaluar Candidatos (CU
 * 25).
 * Orquesta las validaciones de candidatos habilitados y puestos evaluables,
 * construye
 * la plantilla maestra (Prototype) y coordina la fábrica de cuestionarios
 * (Factory Method
 * y Builder) para generar y persistir la evaluación y sus cuestionarios en
 * estado ACTIVO.
 */
@Service
@RequiredArgsConstructor
public class EvaluacionCandidatosServiceImpl implements EvaluacionCandidatos {

    private static final int MINIMO_PREGUNTAS_POR_FACTOR = 2;

    private final CandidatoDAO candidatoDAO;
    private final PuestoDAO puestoDAO;
    private final CompetenciaDAO competenciaDAO;
    private final PreguntaDAO preguntaDAO;
    private final EvaluacionDAO evaluacionDAO;
    private final ConfiguracionDAO configuracionDAO;
    private final ExportacionClavesCandidatos exportacionClavesCandidatos;

    private final Function<Candidato, CandidatoResumenDTO> aCandidatoResumenDTO = candidato -> CandidatoResumenDTO
            .builder()
            .nroCandidato(candidato.getNroCandidato())
            .apellido(candidato.getApellido())
            .nombre(candidato.getNombre())
            .tipoDocumento(candidato.getTipoDocumento())
            .nroDocumento(candidato.getNroDocumento())
            .email(candidato.getEmail())
            .build();

    private final Function<Cuestionario, ClaveCandidatoDTO> aClaveCandidatoDTO = cuestionario -> ClaveCandidatoDTO
            .builder()
            .cuestionarioId(cuestionario.getId())
            .nroCandidato(cuestionario.getCandidato().getNroCandidato())
            .apellido(cuestionario.getCandidato().getApellido())
            .nombre(cuestionario.getCandidato().getNombre())
            .tipoDocumento(cuestionario.getCandidato().getTipoDocumento())
            .nroDocumento(cuestionario.getCandidato().getNroDocumento())
            .clave(cuestionario.getClave())
            .estado(cuestionario.getNombreEstado())
            .cantidadBloques(cuestionario.getBloques() != null ? cuestionario.getBloques().size() : 0)
            .build();

    /**
     * Busca candidatos activos aplicando filtros opcionales por apellido, nombre
     * y/o número de candidato (CU 25 — Pasos 1 a 3).
     *
     * @param apellido     texto parcial para filtrar por apellido (opcional).
     * @param nombre       texto parcial para filtrar por nombre (opcional).
     * @param nroCandidato número exacto de candidato (opcional).
     * @return lista ordenada alfabéticamente de candidatos encontrados.
     */
    @Transactional(readOnly = true)
    public List<CandidatoResumenDTO> buscarCandidatos(String apellido, String nombre, Integer nroCandidato) {
        String filtroApellido = normalizarFiltroTexto(apellido);
        String filtroNombre = normalizarFiltroTexto(nombre);

        List<Candidato> candidatos = candidatoDAO.buscarPorFiltros(filtroApellido, filtroNombre, nroCandidato);
        if (candidatos == null) {
            return List.of();
        }

        return candidatos.stream()
                .filter(Objects::nonNull)
                .map(aCandidatoResumenDTO)
                .sorted(Comparator
                        .comparing(CandidatoResumenDTO::getApellido,
                                Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER))
                        .thenComparing(CandidatoResumenDTO::getNombre,
                                Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER)))
                .toList();
    }

    /**
     * Valida que todos los candidatos seleccionados existan, estén activos y no
     * posean un cuestionario en estado ACTIVO o EN_PROCESO (CU 25 — Paso 6 y Flujo
     * 6.A).
     *
     * @param nrosCandidatos lista de números de candidato seleccionados.
     * @return lista de DTOs de los candidatos habilitados para continuar.
     * @throws IllegalArgumentException                si no se seleccionó ningún
     *                                                 candidato.
     * @throws EntityNotFoundException                 si algún candidato no existe
     *                                                 o está eliminado.
     * @throws CandidatoConCuestionarioActivoException si al menos un candidato
     *                                                 tiene un cuestionario activo
     *                                                 o en proceso.
     */
    @Transactional(readOnly = true)
    public List<CandidatoResumenDTO> validarCandidatos(List<Integer> nrosCandidatos) { // recibe los numeros de los
                                                                                       // candidatos que selecciono el
                                                                                       // consultor
        List<Candidato> candidatos = resolverYValidarCandidatos(nrosCandidatos); // al necesitar las entidades reales de
                                                                                 // candidato, este metodo las busca y
                                                                                 // las carga
        return candidatos.stream()
                .map(aCandidatoResumenDTO)
                .toList();
    }

    /**
     * Lista los puestos activos disponibles filtrando opcionalmente por código,
     * nombre o empresa (CU 25 — Paso 7).
     *
     * @param codigo  texto parcial de código de puesto (opcional).
     * @param nombre  texto parcial de nombre de puesto (opcional).
     * @param empresa texto parcial de empresa (opcional).
     * @return lista ordenada de puestos activos.
     */
    @Transactional(readOnly = true)
    public List<PuestoEvaluacionDTO> listarPuestos(String codigo, String nombre, String empresa) {
        String filtroCodigo = normalizarFiltroTexto(codigo);
        String filtroNombre = normalizarFiltroTexto(nombre);
        String filtroEmpresa = normalizarFiltroTexto(empresa);

        List<Puesto> puestos = puestoDAO.buscarPorFiltros(filtroCodigo, filtroNombre, filtroEmpresa);
        if (puestos == null) {
            return List.of();
        }

        return puestos.stream()
                .filter(Objects::nonNull)
                .map(puesto -> PuestoEvaluacionDTO.builder()
                        .codigo(puesto.getCodigo())
                        .nombre(puesto.getNombre())
                        .descripcion(puesto.getDescripcion())
                        .empresa(puesto.getEmpresa())
                        .evaluable(true)
                        .build())
                .sorted(Comparator.comparing(PuestoEvaluacionDTO::getNombre,
                        Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER)))
                .toList();
    }

    /**
     * Obtiene el detalle completo de un puesto con sus competencias requeridas y
     * valida que todas ellas posean al menos un factor evaluable con 2 o más
     * preguntas activas (CU 25 — Pasos 8, 9 y Flujo 9.A).
     *
     * @param codigoPuesto código identificador del puesto seleccionado.
     * @return detalle del puesto junto con sus competencias y ponderaciones
     *         mínimas.
     * @throws EntityNotFoundException                  si el puesto no existe o
     *                                                  está inactivo.
     * @throws PreguntasInsuficientesPorFactorException si el puesto carece de
     *                                                  competencias evaluables
     *                                                  (Flujo 9.A).
     */
    @Transactional(readOnly = true)
    public PuestoEvaluacionDTO obtenerYValidarPuesto(String codigoPuesto) {
        Puesto puesto = obtenerPuestoActivoConCompetencias(codigoPuesto);
        AnalisisPuesto analisis = analizarYValidarPuesto(puesto);

        return PuestoEvaluacionDTO.builder()
                .codigo(puesto.getCodigo())
                .nombre(puesto.getNombre())
                .descripcion(puesto.getDescripcion())
                .empresa(puesto.getEmpresa())
                .evaluable(true)
                .competencias(analisis.competenciasDTO())
                .build();
    }

    /**
     * Implementación del puerto de entrada {@link EvaluacionCandidatos}. Genera y
     * persiste una evaluación junto con sus cuestionarios en estado ACTIVO.
     *
     * @param candidatos lista de candidatos a evaluar.
     * @param puesto     puesto objetivo de la evaluación.
     * @return la evaluación creada y persistida.
     */
    @Override
    @Transactional
    public Evaluacion generarEvaluacion(List<Candidato> candidatos, Puesto puesto) {
        if (candidatos == null || candidatos.isEmpty()) {
            throw new IllegalArgumentException("Debe indicar al menos un candidato para generar la evaluación.");
        }
        if (puesto == null || puesto.getCodigo() == null || puesto.getCodigo().isBlank()) {
            throw new IllegalArgumentException("Debe indicar un puesto válido para generar la evaluación.");
        }

        validarCandidatosSinCuestionarioActivo(candidatos);
        Puesto puestoCargado = puesto.getPonderaciones() != null && !puesto.getPonderaciones().isEmpty()
                ? puesto
                : obtenerPuestoActivoConCompetencias(puesto.getCodigo());

        return ejecutarGeneracionYPersistencia(candidatos, puestoCargado).evaluacion();
    }

    /**
     * Orquesta el flujo completo de generación y persistencia de la evaluación a
     * partir del DTO recibido por la API REST (CU 25 — Pasos 10 a 13).
     *
     * @param request datos de entrada con el código de puesto y los números de
     *                candidato.
     * @return resumen de la evaluación creada junto con las claves generadas por
     *         candidato.
     * @throws IllegalArgumentException                 si los datos de entrada son
     *                                                  inválidos.
     * @throws EntityNotFoundException                  si el puesto, algún
     *                                                  candidato o la configuración
     *                                                  no existen.
     * @throws CandidatoConCuestionarioActivoException  si algún candidato ya tiene
     *                                                  un cuestionario activo o en
     *                                                  proceso.
     * @throws PreguntasInsuficientesPorFactorException si alguna competencia del
     *                                                  puesto no es evaluable.
     */
    @Transactional
    public EvaluacionCreadaResponseDTO generarYGuardarEvaluacion(GenerarEvaluacionRequestDTO request) {
        if (request == null) {
            throw new IllegalArgumentException("Los datos para generar la evaluación son obligatorios.");
        }

        List<Candidato> candidatos = resolverYValidarCandidatos(request.getNrosCandidatos());
        Puesto puesto = obtenerPuestoActivoConCompetencias(request.getCodigoPuesto());

        ResultadoGeneracion resultado = ejecutarGeneracionYPersistencia(candidatos, puesto);

        List<ClaveCandidatoDTO> clavesDTO = resultado.cuestionarios().stream()
                .map(aClaveCandidatoDTO)
                .sorted(Comparator
                        .comparing(ClaveCandidatoDTO::getApellido, Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER))
                        .thenComparing(ClaveCandidatoDTO::getNombre,
                                Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER)))
                .toList();

        return EvaluacionCreadaResponseDTO.builder()
                .evaluacionId(resultado.evaluacion().getId())
                .codigoPuesto(puesto.getCodigo())
                .nombrePuesto(puesto.getNombre())
                .empresa(puesto.getEmpresa())
                .fechaCreacion(resultado.evaluacion().getFechaCreacion())
                .cantidadCuestionarios(clavesDTO.size())
                .cuestionarios(clavesDTO)
                .build();
    }

    /**
     * Genera el archivo Excel (.xls) con las claves alfanuméricas de todos los
     * candidatos pertenecientes a una evaluación existente (CU 25 — Pasos 14 a 18).
     *
     * @param evaluacionId identificador único de la evaluación a exportar.
     * @return archivo Excel serializado con nombre {@code aaaa-mm-dd-hh-mm-NombrePuesto.xls}.
     * @throws IllegalArgumentException si el identificador es nulo o no hay cuestionarios.
     * @throws EntityNotFoundException  si la evaluación no existe.
     */
    @Transactional(readOnly = true)
    public ArchivoExportadoDTO exportarClavesExcel(UUID evaluacionId) {
        if (evaluacionId == null) {
            throw new IllegalArgumentException("El identificador de evaluación es obligatorio para exportar.");
        }

        Evaluacion evaluacion = evaluacionDAO.obtenerEvaluacionPorId(evaluacionId)
                .orElseThrow(() -> new EntityNotFoundException(
                        "No se encontró la evaluación con identificador '" + evaluacionId + "'."));

        List<Cuestionario> cuestionarios = evaluacionDAO.obtenerCuestionariosPorEvaluacion(evaluacion);
        if (cuestionarios == null || cuestionarios.isEmpty()) {
            throw new IllegalArgumentException(
                    "La evaluación '" + evaluacionId + "' no posee cuestionarios asociados para exportar.");
        }

        return exportacionClavesCandidatos.exportarClavesCandidatos(cuestionarios, evaluacion.getPuesto());
    }

    // =========================================================================
    // Métodos internos de validación, armado de Prototype y persistencia
    // =========================================================================

    private List<Candidato> resolverYValidarCandidatos(List<Integer> nrosCandidatos) {
        if (nrosCandidatos == null || nrosCandidatos.isEmpty()) {
            throw new IllegalArgumentException("Debe seleccionar al menos un candidato para evaluar.");
        }

        Set<Integer> nrosUnicos = nrosCandidatos.stream()
                .filter(Objects::nonNull)
                .collect(Collectors.toCollection(LinkedHashSet::new));

        if (nrosUnicos.isEmpty()) {
            throw new IllegalArgumentException("Debe seleccionar al menos un candidato válido para evaluar.");
        }

        List<Candidato> candidatos = nrosUnicos.stream()
                .map(nro -> candidatoDAO.buscarPorNroCandidato(nro)
                        .filter(Predicate.not(Candidato::isEliminado))
                        .orElseThrow(() -> new EntityNotFoundException(
                                "No se encontró el candidato activo N° " + nro + ".")))
                .toList();

        validarCandidatosSinCuestionarioActivo(candidatos);
        return candidatos;
    }

    private void validarCandidatosSinCuestionarioActivo(List<Candidato> candidatos) {
        Predicate<Candidato> tieneCuestionarioPendiente = candidato -> {
            List<Cuestionario> activos = evaluacionDAO.obtenerCuestionariosActivosOEnProceso(candidato);
            return activos != null && !activos.isEmpty();
        };

        List<Candidato> candidatosEnConflicto = candidatos.stream()
                .filter(tieneCuestionarioPendiente)
                .toList();

        if (!candidatosEnConflicto.isEmpty()) {
            String detalle = candidatosEnConflicto.stream()
                    .map(c -> "N° " + c.getNroCandidato() + " (" + c.getApellido() + ", " + c.getNombre() + ")")
                    .collect(Collectors.joining(", "));
            throw new CandidatoConCuestionarioActivoException(
                    "Los siguientes candidatos ya poseen un cuestionario activo o en proceso: " + detalle + ".");
        }
    }

    private Puesto obtenerPuestoActivoConCompetencias(String codigoPuesto) {
        if (codigoPuesto == null || codigoPuesto.isBlank()) {
            throw new IllegalArgumentException("El código de puesto es obligatorio.");
        }

        String codigoNormalizado = codigoPuesto.trim();
        return puestoDAO.obtenerConCompetencias(codigoNormalizado)
                .filter(Puesto::isActivo)
                .orElseThrow(() -> new EntityNotFoundException(
                        "No se encontró el puesto activo con código '" + codigoNormalizado + "'."));
    }

    /**
     * Recorre en cascada Puesto -> Competencias -> Factores activos -> Preguntas
     * activas,
     * valida la regla de evaluabilidad (Flujo 9.A) y construye la plantilla maestra
     * (Prototype) acotada exclusivamente al puesto elegido.
     */
    private AnalisisPuesto analizarYValidarPuesto(Puesto puesto) {
        List<PonderacionPuesto> ponderaciones = puesto.getPonderaciones();
        if (ponderaciones == null || ponderaciones.isEmpty()) {
            throw new PreguntasInsuficientesPorFactorException(
                    "El puesto '" + puesto.getNombre() + "' no tiene competencias requeridas configuradas.");
        }

        List<Competencia> competenciasDelPuesto = new ArrayList<>();
        List<Factor> factoresEvaluables = new ArrayList<>();
        List<Pregunta> preguntasDelPuesto = new ArrayList<>();
        Set<OpcionDeRespuesta> opcionesDelPuesto = new LinkedHashSet<>();
        List<CompetenciaRequeridaDTO> competenciasDTO = new ArrayList<>();
        List<String> competenciasNoEvaluables = new ArrayList<>();

        for (PonderacionPuesto ponderacion : ponderaciones) {
            Competencia competencia = ponderacion.getCompetencia();
            if (competencia == null || !competencia.isActiva()) {
                continue;
            }

            competenciasDelPuesto.add(competencia);
            List<Factor> factoresActivos = obtenerFactoresActivos(competencia);

            int cantidadFactoresEvaluables = 0;
            for (Factor factor : factoresActivos) {
                List<Pregunta> preguntasActivas = preguntaDAO.obtenerPreguntasActivasPorFactor(factor);
                if (preguntasActivas != null && preguntasActivas.size() >= MINIMO_PREGUNTAS_POR_FACTOR) {
                    cantidadFactoresEvaluables++;
                    factoresEvaluables.add(factor);
                    preguntasDelPuesto.addAll(preguntasActivas);
                    preguntasActivas.stream()
                            .map(Pregunta::getOpcionDeRespuesta)
                            .filter(Objects::nonNull)
                            .forEach(opcionesDelPuesto::add);
                }
            }

            boolean esEvaluable = cantidadFactoresEvaluables > 0;
            if (!esEvaluable) {
                competenciasNoEvaluables.add(competencia.getNombre() + " (" + competencia.getCodigo() + ")");
            }

            competenciasDTO.add(CompetenciaRequeridaDTO.builder()
                    .codigo(competencia.getCodigo())
                    .nombre(competencia.getNombre())
                    .tipoCompetencia(competencia.getTipo())
                    .ponderacionMinima(ponderacion.getPonderacionMinima())
                    .cantidadFactoresEvaluables(cantidadFactoresEvaluables)
                    .evaluable(esEvaluable)
                    .build());
        }

        if (competenciasDelPuesto.isEmpty()) {
            throw new PreguntasInsuficientesPorFactorException(
                    "El puesto '" + puesto.getNombre() + "' no posee competencias activas configuradas.");
        }

        if (!competenciasNoEvaluables.isEmpty()) {
            throw new PreguntasInsuficientesPorFactorException(
                    "El puesto '" + puesto.getNombre()
                            + "' no puede ser evaluado porque las siguientes competencias no tienen factores con al menos "
                            + MINIMO_PREGUNTAS_POR_FACTOR + " preguntas activas: "
                            + String.join(", ", competenciasNoEvaluables) + ".");
        }

        PlantillaCuestionario plantilla = new PlantillaCuestionario(
                competenciasDelPuesto,
                factoresEvaluables,
                preguntasDelPuesto,
                new ArrayList<>(opcionesDelPuesto));

        return new AnalisisPuesto(plantilla, competenciasDTO);
    }

    private List<Factor> obtenerFactoresActivos(Competencia competencia) {
        List<Factor> factores = competenciaDAO.obtenerFactores(competencia);
        if (factores == null) {
            return List.of();
        }
        return factores.stream()
                .filter(Objects::nonNull)
                .filter(Factor::isActivo)
                .toList();
    }

    private ResultadoGeneracion ejecutarGeneracionYPersistencia(List<Candidato> candidatos, Puesto puesto) {
        AnalisisPuesto analisis = analizarYValidarPuesto(puesto);

        ConfiguracionCuestionario configuracion = configuracionDAO.obtenerConfiguracionCuestionario()
                .orElseThrow(() -> new EntityNotFoundException(
                        "No se encontró una configuración de cuestionario activa en la base de datos."));

        Evaluacion evaluacion = Evaluacion.builder()
                .puesto(puesto)
                .fechaCreacion(LocalDate.now())
                .activa(true)
                .build();

        // Patrón Prototype + Factory Method + Builder: una plantilla maestra clonada
        // por candidato
        FabricaCuestionarios fabrica = new FabricaCuestionarios(analisis.plantilla());
        Set<String> clavesEnTanda = new HashSet<>();

        List<Cuestionario> cuestionarios = candidatos.stream()
                .map(candidato -> {
                    Cuestionario cuestionario = fabrica.crearCuestionario(candidato, evaluacion, configuracion);
                    asegurarClaveUnica(cuestionario, clavesEnTanda);
                    return cuestionario;
                })
                .toList();

        evaluacionDAO.crearEvaluacion(evaluacion, cuestionarios);
        return new ResultadoGeneracion(evaluacion, cuestionarios);
    }

    private void asegurarClaveUnica(Cuestionario cuestionario, Set<String> clavesEnTanda) {
        String clave = cuestionario.getClave();
        while (clave == null
                || !clavesEnTanda.add(clave)
                || evaluacionDAO.obtenerCuestionarioPorClave(clave).isPresent()) {
            clave = Cuestionario.generarClave();
            cuestionario.setClave(clave);
        }
    }

    private String normalizarFiltroTexto(String valor) {
        return (valor == null) ? "" : valor.trim();
    }

    private record AnalisisPuesto(
            PlantillaCuestionario plantilla,
            List<CompetenciaRequeridaDTO> competenciasDTO) {
    }

    private record ResultadoGeneracion(
            Evaluacion evaluacion,
            List<Cuestionario> cuestionarios) {
    }
}
