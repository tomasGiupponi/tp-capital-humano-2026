package com.grupo_3.tp_capital_humano.infrastructure.adapters.in.web;

import java.util.List;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.grupo_3.tp_capital_humano.application.dto.EvaluacionResumenDTO;
import com.grupo_3.tp_capital_humano.application.dto.OrdenMeritoDTO;
import com.grupo_3.tp_capital_humano.application.dto.PuestoResumenOrdenDTO;
import com.grupo_3.tp_capital_humano.application.service.OrdenMeritoServiceImpl;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

/**
 * Controlador REST para el caso de uso Emitir Orden de Mérito (CU 28).
 * Expone la búsqueda de puestos con resumen de evaluaciones, el listado de
 * evaluaciones por puesto y la emisión del ranking clasificado en tres bloques.
 */
@RestController
@RequestMapping("/api/orden-merito")
@CrossOrigin(origins = "http://localhost:3000")
@RequiredArgsConstructor
@Tag(name = "Orden de Mérito", description = "Emisión del ranking de candidatos evaluados por puesto (CU 28)")
public class OrdenMeritoRestController {

    private final OrdenMeritoServiceImpl ordenMeritoService;

    /**
     * Busca puestos activos aplicando filtros opcionales e incluyendo los
     * contadores de candidatos y evaluaciones completas (CU 28 — Pasos 1 a 4).
     *
     * @param codigo  filtro parcial por código de puesto.
     * @param nombre  filtro parcial por nombre de puesto.
     * @param empresa filtro parcial por empresa.
     * @return respuesta HTTP 200 con el listado resumido de puestos.
     */
    @Operation(
            summary = "Buscar puestos con resumen de evaluaciones",
            description = "Lista los puestos activos filtrando por código, nombre o empresa junto con la cantidad de candidatos y cuestionarios completos."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Listado de puestos con resumen obtenido correctamente")
    })
    @GetMapping("/puestos")
    public ResponseEntity<List<PuestoResumenOrdenDTO>> buscarPuestos(
            @Parameter(description = "Texto parcial para filtrar por código de puesto")
            @RequestParam(required = false) String codigo,
            @Parameter(description = "Texto parcial para filtrar por nombre de puesto")
            @RequestParam(required = false) String nombre,
            @Parameter(description = "Texto parcial para filtrar por empresa")
            @RequestParam(required = false) String empresa) {
        return ResponseEntity.ok(ordenMeritoService.buscarPuestosConResumen(codigo, nombre, empresa));
    }

    /**
     * Lista las evaluaciones asociadas a un puesto específico para que el
     * consultor elija una o todas (CU 28 — Pasos 5 y 6).
     *
     * @param codigo código único del puesto.
     * @return respuesta HTTP 200 con las evaluaciones del puesto.
     */
    @Operation(
            summary = "Listar evaluaciones de un puesto",
            description = "Obtiene las evaluaciones disponibles del puesto. Si el puesto no posee evaluaciones responde HTTP 409 (Flujo 6.A)."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Evaluaciones del puesto obtenidas correctamente"),
            @ApiResponse(
                    responseCode = "404",
                    description = "Puesto no encontrado o inactivo",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "409",
                    description = "El puesto seleccionado no posee evaluaciones asociadas (Flujo 6.A)",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            )
    })
    @GetMapping("/puesto/{codigo}/evaluaciones")
    public ResponseEntity<List<EvaluacionResumenDTO>> obtenerEvaluaciones(
            @Parameter(description = "Código del puesto", example = "PUE-DEV-JR")
            @PathVariable String codigo) {
        return ResponseEntity.ok(ordenMeritoService.obtenerEvaluacionesDePuesto(codigo));
    }

    /**
     * Emite el reporte de Orden de Mérito para un puesto, clasificado en
     * Aprobados (orden descendente por puntaje), No Aprobados y No Completos
     * (CU 28 — Paso 7).
     *
     * @param codigo        código único del puesto.
     * @param evaluacionIds lista opcional de UUIDs de evaluaciones a incluir (si se omite incluye TODAS).
     * @return respuesta HTTP 200 con el reporte completo de orden de mérito.
     */
    @Operation(
            summary = "Emitir orden de mérito de un puesto",
            description = "Clasifica candidatos en Aprobados (superan mínimo en todas las competencias, orden descendente), No Aprobados y No Completos."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Orden de mérito emitido correctamente"),
            @ApiResponse(
                    responseCode = "404",
                    description = "Puesto o evaluaciones solicitadas no encontrados",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "409",
                    description = "El puesto seleccionado no posee evaluaciones asociadas",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            )
    })
    @GetMapping("/puesto/{codigo}")
    public ResponseEntity<OrdenMeritoDTO> emitirOrdenMerito(
            @Parameter(description = "Código del puesto", example = "PUE-DEV-JR")
            @PathVariable String codigo,
            @Parameter(description = "IDs de evaluaciones a incluir (omitir para incluir TODAS)")
            @RequestParam(required = false) List<UUID> evaluacionIds) {
        return ResponseEntity.ok(ordenMeritoService.generarOrdenMerito(codigo, evaluacionIds));
    }
}
