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

import com.grupo_3.tp_capital_humano.application.dto.CrearPuestoRequestDTO;
import com.grupo_3.tp_capital_humano.application.dto.PuestoDTO;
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
 * Controlador REST para la consulta y el alta de puestos o funciones junto con
 * sus competencias y ponderaciones mínimas (CU 08 y CU 09).
 */
@RestController
@RequestMapping("/api/puestos")
@RequiredArgsConstructor
@Tag(
        name = "Puestos",
        description = "Consulta y alta de puestos o funciones con competencias y ponderaciones mínimas (CU 08 y CU 09)"
)
public class PuestoRestController {

    private final GestionEstructuraServiceImpl gestionEstructuraService;

    /**
     * Lista los puestos activos aplicando filtros opcionales por código, nombre
     * y empresa con criterio "contiene" (CU 08).
     *
     * @param codigo  texto parcial de código de puesto (opcional).
     * @param nombre  texto parcial de nombre de puesto (opcional).
     * @param empresa texto parcial de empresa (opcional).
     * @return respuesta HTTP 200 con la lista de puestos activos.
     */
    @Operation(
            summary = "Listar puestos activos",
            description = "Obtiene los puestos activos filtrando opcionalmente por código, nombre o empresa con criterio 'contiene'."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Listado de puestos obtenido correctamente")
    })
    @GetMapping
    public ResponseEntity<List<PuestoDTO>> listarPuestos(
            @Parameter(description = "Texto parcial para filtrar por código de puesto")
            @RequestParam(required = false) String codigo,
            @Parameter(description = "Texto parcial para filtrar por nombre de puesto")
            @RequestParam(required = false) String nombre,
            @Parameter(description = "Texto parcial para filtrar por empresa")
            @RequestParam(required = false) String empresa) {
        return ResponseEntity.ok(gestionEstructuraService.listarPuestos(codigo, nombre, empresa));
    }

    /**
     * Obtiene el detalle de un puesto activo con sus competencias requeridas y
     * ponderaciones mínimas.
     *
     * @param codigo código único del puesto.
     * @return respuesta HTTP 200 con el detalle del puesto.
     */
    @Operation(
            summary = "Obtener puesto por código",
            description = "Retorna un puesto activo junto con sus competencias y ponderaciones mínimas."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Puesto encontrado correctamente"),
            @ApiResponse(
                    responseCode = "404",
                    description = "No existe un puesto activo con el código indicado",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            )
    })
    @GetMapping("/{codigo}")
    public ResponseEntity<PuestoDTO> obtenerPuesto(
            @Parameter(description = "Código único del puesto", example = "PUE-DEV-JR")
            @PathVariable String codigo) {
        return ResponseEntity.ok(gestionEstructuraService.obtenerPuestoPorCodigo(codigo));
    }

    /**
     * Da de alta un nuevo puesto con asignación de múltiples competencias únicas
     * y ponderaciones mínimas en el rango {@code 0..10} (CU 09).
     *
     * @param request datos del puesto y sus competencias requeridas.
     * @return respuesta HTTP 201 con el puesto creado.
     */
    @Operation(
            summary = "Dar de alta un puesto",
            description = "Crea un nuevo puesto validando unicidad de código/nombre, competencias únicas y ponderaciones mínimas en rango 0..10."
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "201",
                    description = "Puesto creado exitosamente",
                    content = @Content(schema = @Schema(implementation = PuestoDTO.class))
            ),
            @ApiResponse(
                    responseCode = "400",
                    description = "Datos faltantes, duplicados o ponderación fuera del rango 0..10",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "Alguna de las competencias asignadas no existe o está inactiva",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "409",
                    description = "Conflicto de integridad con un puesto existente en base de datos",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            )
    })
    @PostMapping
    public ResponseEntity<PuestoDTO> darDeAltaPuesto(@Valid @RequestBody CrearPuestoRequestDTO request) {
        PuestoDTO creado = gestionEstructuraService.darDeAltaPuesto(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(creado);
    }
}
