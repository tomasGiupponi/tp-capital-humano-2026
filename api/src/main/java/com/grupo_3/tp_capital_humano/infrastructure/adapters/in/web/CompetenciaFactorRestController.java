package com.grupo_3.tp_capital_humano.infrastructure.adapters.in.web;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.grupo_3.tp_capital_humano.application.dto.CompetenciaDTO;
import com.grupo_3.tp_capital_humano.application.dto.CrearCompetenciaRequestDTO;
import com.grupo_3.tp_capital_humano.application.dto.CrearFactorRequestDTO;
import com.grupo_3.tp_capital_humano.application.dto.FactorDTO;
import com.grupo_3.tp_capital_humano.application.service.GestionEstructuraServiceImpl;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/**
 * Controlador REST para la consulta y el alta de Competencias (CU 12 y CU 13)
 * y Factores (CU 16 y CU 17), proveyendo además los endpoints consumidos por
 * los combos en cascada del módulo de Preguntas.
 */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Tag(
        name = "Competencias y Factores",
        description = "Catálogo estructural de competencias (CU 12/13) y factores ordenados (CU 16/17)"
)
public class CompetenciaFactorRestController {

    private final GestionEstructuraServiceImpl gestionEstructuraService;

    /**
     * Lista las competencias activas filtrando opcionalmente por nombre con criterio
     * "contiene" (CU 12).
     *
     * @param nombre texto parcial para filtrar por nombre (opcional).
     * @return respuesta HTTP 200 con las competencias activas.
     */
    @Operation(
            summary = "Listar competencias activas",
            description = "Retorna las competencias activas filtrando opcionalmente por nombre ('contiene')."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Listado de competencias obtenido correctamente")
    })
    @GetMapping("/competencias")
    public ResponseEntity<List<CompetenciaDTO>> listarCompetencias(
            @Parameter(description = "Texto parcial para filtrar por nombre de competencia")
            @RequestParam(required = false) String nombre) {
        return ResponseEntity.ok(gestionEstructuraService.listarCompetencias(nombre));
    }

    /**
     * Da de alta una nueva competencia en el catálogo validando unicidad de código
     * y nombre (CU 13).
     *
     * @param request datos de la nueva competencia.
     * @return respuesta HTTP 201 con la competencia creada.
     */
    @Operation(
            summary = "Dar de alta una competencia",
            description = "Crea una nueva competencia validando unicidad de código y nombre (CU 13)."
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "201",
                    description = "Competencia creada exitosamente",
                    content = @Content(schema = @Schema(implementation = CompetenciaDTO.class))
            ),
            @ApiResponse(
                    responseCode = "400",
                    description = "Datos obligatorios faltantes o código/nombre duplicado",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "409",
                    description = "Conflicto de integridad con una competencia existente en base de datos",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            )
    })
    @PostMapping("/competencias")
    public ResponseEntity<CompetenciaDTO> darDeAltaCompetencia(
            @Valid @RequestBody CrearCompetenciaRequestDTO request) {
        CompetenciaDTO creada = gestionEstructuraService.darDeAltaCompetencia(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(creada);
    }

    /**
     * Lista los factores activos pertenecientes a una competencia específica,
     * ordenados por {@code nroOrden} ascendente.
     *
     * @param codigo código único de la competencia.
     * @return respuesta HTTP 200 con los factores de la competencia.
     */
    @Operation(
            summary = "Listar factores de una competencia",
            description = "Retorna los factores activos de la competencia indicada ordenados por nroOrden ascendente."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Factores obtenidos correctamente"),
            @ApiResponse(
                    responseCode = "404",
                    description = "Competencia no encontrada o inactiva",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            )
    })
    @GetMapping("/competencias/{codigo}/factores")
    public ResponseEntity<List<FactorDTO>> listarFactoresPorCompetencia(
            @Parameter(description = "Código único de la competencia", example = "COMP-01")
            @PathVariable String codigo) {
        return ResponseEntity.ok(gestionEstructuraService.listarFactoresPorCompetencia(codigo));
    }

    /**
     * Busca factores activos filtrando opcionalmente por nombre de competencia y
     * nombre de factor (CU 16).
     *
     * @param nombreCompetencia texto parcial de nombre de competencia (opcional).
     * @param nombreFactor      texto parcial de nombre de factor (opcional).
     * @return respuesta HTTP 200 con la lista de factores coincidentes ordenados por nombre.
     */
    @Operation(
            summary = "Buscar factores activos",
            description = "Lista factores activos filtrando opcionalmente por nombre de competencia y nombre de factor (CU 16)."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Listado de factores obtenido correctamente")
    })
    @GetMapping("/factores")
    public ResponseEntity<List<FactorDTO>> buscarFactores(
            @Parameter(description = "Texto parcial de nombre de competencia")
            @RequestParam(required = false) String nombreCompetencia,
            @Parameter(description = "Texto parcial de nombre de factor")
            @RequestParam(required = false) String nombreFactor) {
        return ResponseEntity.ok(gestionEstructuraService.buscarFactores(nombreCompetencia, nombreFactor));
    }

    /**
     * Da de alta un nuevo factor dentro de una competencia validando unicidad de
     * código/nombre y que el número de orden sea consecutivo dentro de la competencia (CU 17).
     *
     * @param request datos del nuevo factor.
     * @return respuesta HTTP 201 con el factor creado.
     */
    @Operation(
            summary = "Dar de alta un factor",
            description = "Crea un nuevo factor validando unicidad y que nroOrden sea único y consecutivo dentro de la competencia (CU 17)."
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "201",
                    description = "Factor creado exitosamente",
                    content = @Content(schema = @Schema(implementation = FactorDTO.class))
            ),
            @ApiResponse(
                    responseCode = "400",
                    description = "Datos faltantes, duplicados o número de orden duplicado/no consecutivo",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "La competencia asociada no existe o está inactiva",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "409",
                    description = "Conflicto de integridad con un factor existente en base de datos",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            )
    })
    @PostMapping("/factores")
    public ResponseEntity<FactorDTO> darDeAltaFactor(@Valid @RequestBody CrearFactorRequestDTO request) {
        FactorDTO creado = gestionEstructuraService.darDeAltaFactor(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(creado);
    }
}
