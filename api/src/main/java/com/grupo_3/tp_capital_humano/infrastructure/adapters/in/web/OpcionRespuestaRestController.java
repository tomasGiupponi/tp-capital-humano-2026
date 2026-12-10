package com.grupo_3.tp_capital_humano.infrastructure.adapters.in.web;

import com.grupo_3.tp_capital_humano.application.dto.CrearOpcionRespuestaRequestDTO;
import com.grupo_3.tp_capital_humano.application.dto.OpcionRespuestaResponseDTO;
import com.grupo_3.tp_capital_humano.application.service.GestionOpcionesServiceImpl;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Controlador REST para la gestión y alta de opciones de respuesta
 * (CU 24 y CU 29).
 */
@RestController
@RequestMapping("/api/opciones-respuesta")
@RequiredArgsConstructor
@Tag(name = "Opciones de Respuesta", description = "Gestión y alta de opciones de respuesta (CU 24 y CU 29)")
public class OpcionRespuestaRestController {

    private final GestionOpcionesServiceImpl gestionOpcionesService;

    /**
     * Busca las opciones de respuesta activas filtrando por nombre con criterio
     * "contiene" (sin distinguir mayúsculas o minúsculas).
     *
     * @param nombre texto parcial para filtrar por nombre. Si se omite o es vacío,
     *               retorna todas las opciones activas.
     * @return respuesta HTTP 200 con la lista de opciones de respuesta encontradas.
     */
    @Operation(
            summary = "Buscar opciones de respuesta",
            description = "Lista opciones activas filtrando por nombre con criterio 'contiene'. Si nombre se omite o es vacío, retorna todas."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Listado de opciones de respuesta obtenido correctamente")
    })
    @GetMapping
    public ResponseEntity<List<OpcionRespuestaResponseDTO>> buscarOpciones(
            @Parameter(description = "Texto parcial para filtrar por nombre (criterio 'contiene')")
            @RequestParam(required = false) String nombre) {
        List<OpcionRespuestaResponseDTO> opciones = gestionOpcionesService.buscarOpciones(nombre);
        return ResponseEntity.ok(opciones);
    }

    /**
     * Da de alta opciones de respuesta junto con sus valores
     * ordenados.
     *
     * @param requestDTO datos de la nueva opción de respuesta y su lista de valores.
     * @return respuesta HTTP 201 con la opción de respuesta creada.
     */
    @Operation(
            summary = "Dar de alta una opción de respuesta",
            description = "Registra una nueva escala validando unicidad de nombre/código, orden consecutivo 1..N y descripciones únicas."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Opción de respuesta creada exitosamente"),
            @ApiResponse(
                    responseCode = "400",
                    description = "Datos inválidos, nombre/código duplicado u orden/descripciones incorrectas",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            )
    })
    @PostMapping
    public ResponseEntity<OpcionRespuestaResponseDTO> darDeAltaOpcion(
            @Valid @RequestBody CrearOpcionRespuestaRequestDTO requestDTO) {
        OpcionRespuestaResponseDTO creada = gestionOpcionesService.darDeAltaOpcion(requestDTO);
        return ResponseEntity.status(HttpStatus.CREATED).body(creada);
    }
}
