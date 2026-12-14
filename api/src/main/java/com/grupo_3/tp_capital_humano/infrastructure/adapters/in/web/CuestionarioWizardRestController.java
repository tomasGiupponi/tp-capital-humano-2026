package com.grupo_3.tp_capital_humano.infrastructure.adapters.in.web;

import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.grupo_3.tp_capital_humano.application.dto.BloqueActualResponseDTO;
import com.grupo_3.tp_capital_humano.application.dto.FinalizacionCuestionarioResponseDTO;
import com.grupo_3.tp_capital_humano.application.dto.IniciarCuestionarioRequestDTO;
import com.grupo_3.tp_capital_humano.application.dto.InicioCuestionarioResponseDTO;
import com.grupo_3.tp_capital_humano.application.dto.RespuestaBloqueResponseDTO;
import com.grupo_3.tp_capital_humano.application.dto.RespuestasBloqueDTO;
import com.grupo_3.tp_capital_humano.application.dto.ResultadoVencimientoDTO;
import com.grupo_3.tp_capital_humano.application.ports.in.GestionCuestionarios;
import com.grupo_3.tp_capital_humano.application.service.ControladorFinalizarCuestionarios;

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
 * Controlador REST que expone las operaciones interactivas para completar un cuestionario
 * de evaluación por parte del candidato (CU 26) y el cierre de cuestionarios vencidos (CU 32).
 */
@RestController
@RequestMapping("/api/cuestionarios")
@CrossOrigin(origins = "http://localhost:3000")
@RequiredArgsConstructor
@Tag(
        name = "Cuestionarios (Wizard Candidato y Vencimientos)",
        description = "Ingreso, resolución secuencial por bloques, cálculo de puntajes (CU 26) y cierre de vencidos (CU 32)"
)
public class CuestionarioWizardRestController {

    private final GestionCuestionarios gestionCuestionarios;
    private final ControladorFinalizarCuestionarios controladorFinalizarCuestionarios;

    // 1. Entrada del candidato con su clave de 8 caracteres (devuelve instrucciones y primer bloque)

    /**
     * Previsualiza un cuestionario y sus instrucciones validando vigencia, accesos y estado
     * sin iniciar todavía el reloj ni consumir un acceso.
     *
     * @param request DTO con la clave única del cuestionario.
     * @return respuesta HTTP 200 con instrucciones, tiempo disponible y progreso previo.
     */
    @Operation(
            summary = "Previsualizar cuestionario antes de aceptar instrucciones",
            description = "Valida estado, vigencia y límite de accesos sin iniciar el temporizador ni contabilizar un ingreso hasta que el candidato acepte comenzar."
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "200",
                    description = "Cuestionario habilitado; devuelve instrucciones y tiempo disponible sin iniciar el reloj"
            ),
            @ApiResponse(
                    responseCode = "400",
                    description = "Clave ausente o con formato inválido",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "No existe ningún cuestionario asociado a la clave ingresada",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "409",
                    description = "Cuestionario bloqueado por tiempo agotado, exceso de accesos, plazo vencido o entrega previa",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            )
    })
    @PostMapping("/previsualizar")
    public ResponseEntity<InicioCuestionarioResponseDTO> previsualizarCuestionario(
            @Valid @RequestBody IniciarCuestionarioRequestDTO request) {
        return ResponseEntity.ok(gestionCuestionarios.previsualizarCuestionario(request.getClave()));
    }

    /**
     * Inicia o retoma un cuestionario a partir de su clave única de 8 caracteres.
     * Valida estado, tiempo límite y cantidad de accesos mediante el Patrón State.
     *
     * @param request DTO con la clave única del cuestionario.
     * @return respuesta HTTP 200 con instrucciones, tiempo restante y primer bloque pendiente.
     */
    @Operation(
            summary = "Iniciar o retomar cuestionario por clave",
            description = "Evalúa polimórficamente el estado del cuestionario (ACTIVO -> EN_PROCESO) y devuelve las instrucciones, el tiempo restante y el bloque pendiente."
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "200",
                    description = "Ingreso habilitado correctamente; devuelve instrucciones, tiempo restante y bloque actual"
            ),
            @ApiResponse(
                    responseCode = "400",
                    description = "Clave ausente o con formato inválido",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "No existe ningún cuestionario asociado a la clave ingresada",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "409",
                    description = "Cuestionario bloqueado por tiempo agotado, exceso de accesos, plazo vencido o entrega previa",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            )
    })
    @PostMapping("/iniciar")
    public ResponseEntity<InicioCuestionarioResponseDTO> iniciarCuestionario(
            @Valid @RequestBody IniciarCuestionarioRequestDTO request) {
        return ResponseEntity.ok(gestionCuestionarios.iniciarYObtenerSesion(request.getClave()));
    }

    /**
     * Obtiene el bloque pendiente actual de un cuestionario en curso (sin retroceso).
     *
     * @param id identificador UUID del cuestionario.
     * @return respuesta HTTP 200 con el bloque pendiente y el tiempo restante.
     */
    // 2. Consulta del bloque actual pendiente (para retomar sin volver atrás)
    @Operation(
            summary = "Obtener bloque pendiente actual",
            description = "Recupera el siguiente bloque sin contestar de un cuestionario en proceso y su tiempo restante, bloqueando el acceso a bloques ya respondidos."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Bloque pendiente recuperado correctamente"),
            @ApiResponse(
                    responseCode = "404",
                    description = "Cuestionario o configuración no encontrados",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "409",
                    description = "El cuestionario no está en proceso o agotó su tiempo límite",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            )
    })
    @GetMapping("/{id}/bloque-actual")
    public ResponseEntity<BloqueActualResponseDTO> obtenerBloqueActual(
            @Parameter(description = "UUID del cuestionario") @PathVariable UUID id) {
        return ResponseEntity.ok(gestionCuestionarios.obtenerBloqueActual(id));
    }

    /**
     * Guarda las respuestas del bloque actual de un cuestionario.
     * Si era el último bloque pendiente, calcula puntajes y finaliza el cuestionario automáticamente.
     *
     * @param request respuestas seleccionadas para el bloque actual.
     * @return respuesta HTTP 200 con el siguiente bloque o la confirmación de cierre.
     */
    // 3. Guardado de respuestas de un bloque (si es el último, cierra el cuestionario)
    @Operation(
            summary = "Responder bloque actual del cuestionario",
            description = "Valida obligatoriedad de todas las preguntas del bloque, prohíbe retroceso, guarda las respuestas y, si es el último bloque, calcula puntajes y finaliza el cuestionario."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Bloque guardado correctamente"),
            @ApiResponse(
                    responseCode = "400",
                    description = "Faltan preguntas por responder o las opciones enviadas son inválidas",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "Cuestionario o bloque no encontrado",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "409",
                    description = "Intento de retroceso sobre bloque ya contestado, salto de bloque o tiempo expirado",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            )
    })
    @PostMapping("/bloques/responder")
    public ResponseEntity<RespuestaBloqueResponseDTO> responderBloque(
            @Valid @RequestBody RespuestasBloqueDTO request) {
        return ResponseEntity.ok(gestionCuestionarios.responderBloque(request));
    }

    /**
     * Finaliza explícitamente un cuestionario cuando todos sus bloques están respondidos,
     * calculando y persistiendo los puntajes por factor y por competencia.
     *
     * @param id identificador UUID del cuestionario.
     * @return respuesta HTTP 200 con el resumen de finalización.
     */
    // 4. Cierre manual por ID cuando ya se contestaron todos los bloques
    @Operation(
            summary = "Finalizar cuestionario y calcular puntajes",
            description = "Calcula puntajes por factor (suma / 2) y promedios por competencia, persiste resultados y cambia el estado a COMPLETO."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Cuestionario finalizado correctamente"),
            @ApiResponse(
                    responseCode = "404",
                    description = "Cuestionario no encontrado",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "409",
                    description = "Existen bloques sin contestar o el estado del cuestionario impide finalizarlo",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            )
    })
    @PostMapping("/{id}/finalizar")
    public ResponseEntity<FinalizacionCuestionarioResponseDTO> finalizarCuestionario(
            @Parameter(description = "UUID del cuestionario") @PathVariable UUID id) {
        return ResponseEntity.ok(gestionCuestionarios.finalizarCuestionarioPorId(id));
    }

    /**
     * Ejecuta el proceso de cierre de cuestionarios vencidos (CU 32), auditando inicio y fin.
     *
     * @return respuesta HTTP 200 con la cantidad de cuestionarios cerrados por estado.
     */
    // 5. Proceso de cierre automático para cuestionarios con plazo vencido (CU 32)
    @Operation(
            summary = "Finalizar cuestionarios vencidos (CU 32)",
            description = "Cierra polimórficamente cuestionarios vencidos (ACTIVO -> SIN_CONTESTAR, EN_PROCESO -> INCOMPLETO) dejando auditoría en registro_ejecucion."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Proceso de vencimientos ejecutado correctamente")
    })
    @PostMapping("/vencidos")
    public ResponseEntity<ResultadoVencimientoDTO> finalizarCuestionariosVencidos() {
        return ResponseEntity.ok(controladorFinalizarCuestionarios.ejecutarVencimiento());
    }
}
