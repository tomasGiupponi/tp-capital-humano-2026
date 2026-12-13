package com.grupo_3.tp_capital_humano.infrastructure.adapters.in.web;

import java.util.List;
import java.util.UUID;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.grupo_3.tp_capital_humano.application.dto.ArchivoExportadoDTO;
import com.grupo_3.tp_capital_humano.application.dto.CandidatoResumenDTO;
import com.grupo_3.tp_capital_humano.application.dto.EvaluacionCreadaResponseDTO;
import com.grupo_3.tp_capital_humano.application.dto.GenerarEvaluacionRequestDTO;
import com.grupo_3.tp_capital_humano.application.dto.PuestoEvaluacionDTO;
import com.grupo_3.tp_capital_humano.application.dto.ValidarCandidatosRequestDTO;
import com.grupo_3.tp_capital_humano.application.service.EvaluacionCandidatosServiceImpl;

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
 * Controlador REST para el caso de uso Evaluar Candidatos (CU 25).
 * Expone los endpoints de búsqueda y validación de candidatos, selección y
 * validación de puestos evaluables, y generación de evaluaciones con sus claves.
 */
@RestController
@RequestMapping("/api/evaluaciones")
@CrossOrigin(origins = "http://localhost:3000", exposedHeaders = HttpHeaders.CONTENT_DISPOSITION)
@RequiredArgsConstructor
@Tag(name = "Evaluaciones", description = "Proceso de evaluación de candidatos y generación de cuestionarios (CU 25)")
public class EvaluacionRestController {

    private final EvaluacionCandidatosServiceImpl evaluacionService;

    /**
     * Busca candidatos activos aplicando filtros opcionales por apellido, nombre
     * y/o número de candidato (CU 25 — Pasos 1 a 3).
     *
     * @param apellido     texto parcial para filtrar por apellido.
     * @param nombre       texto parcial para filtrar por nombre.
     * @param nroCandidato número exacto de candidato.
     * @return respuesta HTTP 200 con la lista de candidatos encontrados.
     */
    @Operation(
            summary = "Buscar candidatos activos",
            description = "Filtra candidatos no eliminados por apellido, nombre (criterio 'contiene') y/o número de candidato."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Listado de candidatos obtenido correctamente")
    })
    @GetMapping("/candidatos")
    public ResponseEntity<List<CandidatoResumenDTO>> buscarCandidatos(
            @Parameter(description = "Texto parcial para filtrar por apellido")
            @RequestParam(required = false) String apellido,
            @Parameter(description = "Texto parcial para filtrar por nombre")
            @RequestParam(required = false) String nombre,
            @Parameter(description = "Número exacto de candidato")
            @RequestParam(required = false) Integer nroCandidato) {
        return ResponseEntity.ok(evaluacionService.buscarCandidatos(apellido, nombre, nroCandidato));
    }

    /**
     * Valida que los candidatos seleccionados existan, estén activos y no posean
     * cuestionarios en estado ACTIVO o EN_PROCESO (CU 25 — Paso 6 y Flujo 6.A).
     *
     * @param requestDTO lista de números de candidatos a validar.
     * @return respuesta HTTP 200 con los candidatos habilitados.
     */
    @Operation(
            summary = "Validar candidatos seleccionados",
            description = "Verifica que ningún candidato posea un cuestionario ACTIVO o EN_PROCESO (Flujo 6.A)."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Todos los candidatos están habilitados para ser evaluados"),
            @ApiResponse(
                    responseCode = "400",
                    description = "No se envió ningún candidato válido",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "Alguno de los candidatos no existe o fue eliminado",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "409",
                    description = "Al menos un candidato ya posee un cuestionario activo o en proceso (Flujo 6.A)",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            )
    })
    @PostMapping("/validar-candidatos")
    public ResponseEntity<List<CandidatoResumenDTO>> validarCandidatos(
            @Valid @RequestBody ValidarCandidatosRequestDTO requestDTO) {
        return ResponseEntity.ok(evaluacionService.validarCandidatos(requestDTO.getNrosCandidatos()));
    }

    /**
     * Lista los puestos activos disponibles para evaluar candidatos (CU 25 — Paso 7).
     *
     * @param codigo  filtro parcial por código de puesto.
     * @param nombre  filtro parcial por nombre de puesto.
     * @param empresa filtro parcial por empresa.
     * @return respuesta HTTP 200 con los puestos encontrados.
     */
    @Operation(
            summary = "Listar puestos activos",
            description = "Obtiene los puestos activos filtrando opcionalmente por código, nombre o empresa."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Listado de puestos obtenido correctamente")
    })
    @GetMapping("/puestos")
    public ResponseEntity<List<PuestoEvaluacionDTO>> listarPuestos(
            @Parameter(description = "Texto parcial para filtrar por código de puesto")
            @RequestParam(required = false) String codigo,
            @Parameter(description = "Texto parcial para filtrar por nombre de puesto")
            @RequestParam(required = false) String nombre,
            @Parameter(description = "Texto parcial para filtrar por empresa")
            @RequestParam(required = false) String empresa) {
        return ResponseEntity.ok(evaluacionService.listarPuestos(codigo, nombre, empresa));
    }

    /**
     * Obtiene las competencias y ponderaciones mínimas de un puesto y valida que
     * todas ellas posean factores evaluables con al menos 2 preguntas activas
     * (CU 25 — Pasos 8, 9 y Flujo 9.A).
     *
     * @param codigo código identificador del puesto.
     * @return respuesta HTTP 200 con el detalle del puesto validado y sus competencias.
     */
    @Operation(
            summary = "Obtener y validar competencias de un puesto",
            description = "Verifica que cada competencia del puesto tenga factores evaluables con al menos 2 preguntas activas (Flujo 9.A)."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Puesto evaluable con sus competencias y ponderaciones"),
            @ApiResponse(
                    responseCode = "404",
                    description = "Puesto no encontrado o inactivo",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "409",
                    description = "El puesto posee competencias sin factores evaluables (< 2 preguntas activas)",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            )
    })
    @GetMapping("/puestos/{codigo}/validar")
    public ResponseEntity<PuestoEvaluacionDTO> obtenerYValidarPuesto(
            @Parameter(description = "Código único del puesto a validar", example = "PUE-DEV-JR")
            @PathVariable String codigo) {
        return ResponseEntity.ok(evaluacionService.obtenerYValidarPuesto(codigo));
    }

    /**
     * Genera y persiste una nueva evaluación junto con los cuestionarios en estado
     * ACTIVO y las claves alfanuméricas de 8 caracteres para cada candidato (CU 25 — Pasos 10 a 13).
     *
     * @param requestDTO código de puesto y números de los candidatos a evaluar.
     * @return respuesta HTTP 201 con la evaluación creada y las claves generadas.
     */
    @Operation(
            summary = "Generar evaluación y cuestionarios",
            description = "Valida candidatos y puesto, clona la plantilla maestra (Prototype) y construye un cuestionario ACTIVO con clave de 8 caracteres por candidato (Factory + Builder)."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Evaluación y cuestionarios generados exitosamente"),
            @ApiResponse(
                    responseCode = "400",
                    description = "Datos de solicitud inválidos",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "Puesto, candidato o configuración de cuestionario no encontrados",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "409",
                    description = "Conflicto de negocio: candidato con cuestionario activo o puesto sin preguntas suficientes",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            )
    })
    @PostMapping
    public ResponseEntity<EvaluacionCreadaResponseDTO> generarEvaluacion(
            @Valid @RequestBody GenerarEvaluacionRequestDTO requestDTO) {
        EvaluacionCreadaResponseDTO creada = evaluacionService.generarYGuardarEvaluacion(requestDTO);
        return ResponseEntity.status(HttpStatus.CREATED).body(creada);
    }

    /**
     * Descarga el archivo Microsoft Excel (.xls) con las claves de acceso de los
     * candidatos de una evaluación existente (CU 25 — Pasos 14 a 18).
     *
     * @param id identificador único de la evaluación.
     * @return respuesta HTTP 200 con los bytes del archivo {@code .xls} y cabecera de descarga.
     */
    @Operation(
            summary = "Exportar claves de candidatos a Excel (.xls)",
            description = "Genera y descarga un archivo Excel (.xls) con Apellido, Nombre, Tipo Doc, Nro Doc y Clave de cada candidato de la evaluación."
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "200",
                    description = "Archivo Excel (.xls) generado correctamente",
                    content = @Content(mediaType = "application/vnd.ms-excel")
            ),
            @ApiResponse(
                    responseCode = "400",
                    description = "La evaluación no posee cuestionarios para exportar",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "Evaluación no encontrada",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            )
    })
    @GetMapping(value = "/{id}/claves-excel", produces = "application/vnd.ms-excel")
    public ResponseEntity<byte[]> exportarClavesExcel(
            @Parameter(description = "UUID de la evaluación a exportar", example = "40000000-0000-0000-0000-000000000002")
            @PathVariable UUID id) {
        ArchivoExportadoDTO archivo = evaluacionService.exportarClavesExcel(id);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(archivo.getContentType()));
        headers.setContentDisposition(ContentDisposition.attachment()
                .filename(archivo.getNombreArchivo())
                .build());

        return ResponseEntity.ok()
                .headers(headers)
                .body(archivo.getContenido());
    }
}
