package com.grupo_3.tp_capital_humano.infrastructure.adapters.in.web;

import com.grupo_3.tp_capital_humano.application.dto.BajaPreguntaResponseDTO;
import com.grupo_3.tp_capital_humano.application.dto.PaginaDTO;
import com.grupo_3.tp_capital_humano.application.dto.PreguntaResumenDTO;
import com.grupo_3.tp_capital_humano.application.service.GestionPreguntasServiceImpl;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/**
 * Controlador REST para la gestión, búsqueda paginada y baja lógica auditada
 * de preguntas de evaluación (CU 20 y CU 23).
 */
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/preguntas")
@Tag(name = "Preguntas", description = "Gestión y baja lógica auditada de preguntas de evaluación (CU 20 y CU 23)")
public class PreguntaRestController {

    private final GestionPreguntasServiceImpl gestionPreguntasService;

    /**
     * Busca preguntas activas de forma paginada aplicando filtros opcionales por
     * competencia, factor y coincidencia parcial en el nombre.
     *
     * @param codigoCompetencia código de la competencia a filtrar (opcional).
     * @param codigoFactor      código del factor a filtrar (opcional).
     * @param nombre            texto parcial para filtrar por nombre (criterio "contiene", opcional).
     * @param page              número de página solicitada (base 0).
     * @param size              cantidad de elementos por página.
     * @return respuesta HTTP 200 con la página de resultados de preguntas activas.
     */
    @Operation(
            summary = "Buscar preguntas",
            description = "Lista preguntas activas paginadas filtrando por competencia, factor y nombre con criterio 'contiene'."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Página de preguntas obtenida correctamente"),
            @ApiResponse(
                    responseCode = "400",
                    description = "Parámetros de paginación inválidos",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "Competencia o factor indicado no encontrado",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            )
    })
    @GetMapping
    public ResponseEntity<PaginaDTO<PreguntaResumenDTO>> buscarPreguntas(
            @Parameter(description = "Código de competencia (opcional)")
            @RequestParam(required = false) String codigoCompetencia,
            @Parameter(description = "Código de factor (opcional)")
            @RequestParam(required = false) String codigoFactor,
            @Parameter(description = "Texto parcial del nombre de la pregunta (opcional)")
            @RequestParam(required = false) String nombre,
            @Parameter(description = "Número de página (base 0)")
            @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Cantidad de elementos por página")
            @RequestParam(defaultValue = "10") int size
    ) {
        PaginaDTO<PreguntaResumenDTO> paginaDTO = gestionPreguntasService.buscarPreguntas(
                codigoCompetencia, codigoFactor, nombre, page, size);

        return ResponseEntity.ok(paginaDTO);
    }

    /**
     * Realiza la baja lógica de una pregunta activa y registra la auditoría
     * correspondiente mediante el patrón Observer.
     *
     * @param id      identificador UUID de la pregunta a dar de baja.
     * @param usuario nombre del usuario consultor que ejecuta la baja.
     * @return respuesta HTTP 200 con los datos de confirmación de la baja.
     */
    @Operation(
            summary = "Dar de baja una pregunta",
            description = "Realiza la baja lógica (activa = false) de la pregunta y genera un registro en registro_auditoria mediante el patrón Observer."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Pregunta dada de baja y auditada correctamente"),
            @ApiResponse(
                    responseCode = "404",
                    description = "No se encontró una pregunta activa con el ID indicado",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            )
    })
    @DeleteMapping("/{id}")
    public ResponseEntity<BajaPreguntaResponseDTO> darDeBajaPregunta(
            @Parameter(description = "UUID de la pregunta a eliminar lógicamente")
            @PathVariable UUID id,
            @Parameter(description = "Nombre del usuario consultor que ejecuta la baja")
            @RequestParam(required = false, defaultValue = "CONSULTOR") String usuario
    ) {
        BajaPreguntaResponseDTO bajaPreguntaResponseDTO = gestionPreguntasService.darDeBajaPregunta(id, usuario);

        return ResponseEntity.ok(bajaPreguntaResponseDTO);
    }

}
