package com.grupo_3.tp_capital_humano.application.service;

import com.grupo_3.tp_capital_humano.application.dto.BajaPreguntaResponseDTO;
import com.grupo_3.tp_capital_humano.application.dto.PaginaDTO;
import com.grupo_3.tp_capital_humano.application.dto.PreguntaResumenDTO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.CompetenciaDAO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.PreguntaDAO;
import com.grupo_3.tp_capital_humano.domain.model.entities.Competencia;
import com.grupo_3.tp_capital_humano.domain.model.entities.Factor;
import com.grupo_3.tp_capital_humano.domain.model.entities.OpcionDeRespuesta;
import com.grupo_3.tp_capital_humano.domain.model.entities.Pregunta;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Stream;

/**
 * Service encargado de la gestión, búsqueda paginada y baja lógica
 * auditada de preguntas de evaluación (CU 20 y CU 23).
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
            String codigoNormalizado = codigoCompetencia.trim();
            competencia = competenciaDAO.buscarPorNombre("")
                    .stream()
                    .filter(Objects::nonNull)
                    .filter(c -> c.getCodigo() != null && c.getCodigo().equalsIgnoreCase(codigoNormalizado))
                    .findFirst()
                    .orElseThrow(() -> new EntityNotFoundException(
                            "No existe una competencia activa con el código: " + codigoCompetencia));
        }

        Factor factor = null;
        if (codigoFactor != null && !codigoFactor.isBlank()) {
            String codigoNormalizado = codigoFactor.trim();
            Stream<Factor> factoresStream = (competencia != null)
                    ? competenciaDAO.obtenerFactores(competencia).stream()
                    : competenciaDAO.buscarPorNombre("")
                            .stream()
                            .filter(Objects::nonNull)
                            .flatMap(c -> competenciaDAO.obtenerFactores(c).stream());

            factor = factoresStream
                    .filter(Objects::nonNull)
                    .filter(Factor::isActivo)
                    .filter(f -> f.getCodigo() != null && f.getCodigo().equalsIgnoreCase(codigoNormalizado))
                    .findFirst()
                    .orElseThrow(() -> new EntityNotFoundException(
                            "No existe un factor activo con el código: " + codigoFactor));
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

        Pregunta pregunta = preguntaDAO.buscar(null, null, "").stream()
                .filter(p -> p != null && id.equals(p.getId()))
                .findFirst()
                .orElseThrow(() -> new EntityNotFoundException(
                        "No se encontró una pregunta activa con el ID: " + id
                ));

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
}
