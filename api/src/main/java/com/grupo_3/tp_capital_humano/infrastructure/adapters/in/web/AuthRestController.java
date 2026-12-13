package com.grupo_3.tp_capital_humano.infrastructure.adapters.in.web;

import java.time.LocalDateTime;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.grupo_3.tp_capital_humano.application.dto.CredencialesLoginDTO;
import com.grupo_3.tp_capital_humano.application.dto.ResultadoLoginDTO;
import com.grupo_3.tp_capital_humano.application.service.ManejadorAutenticacion;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoAcceso;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/**
 * Controlador REST para la autenticación dual de usuarios Consultores (LDAP)
 * y Candidatos (documento + clave de cuestionario) correspondiente al CU 01.
 */
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(
        name = "Autenticación",
        description = "Autenticación dual de Consultores (LDAP) y Candidatos (clave de cuestionario) — CU 01"
)
public class AuthRestController {

    private static final String MENSAJE_ERROR_CONSULTOR =
            "El usuario o la contraseña no son válidos";
    private static final String MENSAJE_ERROR_CANDIDATO =
            "Los datos ingresados no son válidos o no existe un cuestionario para el Candidato";

    private final ManejadorAutenticacion manejadorAutenticacion;

    /**
     * Autentica a un Consultor o a un Candidato aplicando el Patrón Strategy
     * a través de {@link ManejadorAutenticacion}.
     *
     * @param credenciales datos de acceso con tipo de acceso y credenciales del perfil.
     * @param request      petición HTTP para construir el path en caso de error 401.
     * @return respuesta HTTP 200 con {@link ResultadoLoginDTO} si es exitoso, o HTTP 401
     *         con el mensaje exacto del CU 01 si las credenciales son inválidas.
     */
    @Operation(
            summary = "Autenticar usuario (Consultor o Candidato)",
            description = "Valida credenciales de Consultor contra LDAP o verifica documento y clave de un cuestionario ACTIVO/EN_PROCESO para Candidato."
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "200",
                    description = "Autenticación exitosa",
                    content = @Content(schema = @Schema(implementation = ResultadoLoginDTO.class))
            ),
            @ApiResponse(
                    responseCode = "400",
                    description = "Datos de solicitud faltantes o con formato inválido",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "401",
                    description = "Credenciales inválidas o inexistencia de cuestionario activo/en proceso para el candidato",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            )
    })
    @PostMapping("/login")
    public ResponseEntity<?> autenticar(
            @Valid @RequestBody CredencialesLoginDTO credenciales,
            HttpServletRequest request) {

        ResultadoLoginDTO resultado = manejadorAutenticacion.autenticar(credenciales);

        if (!resultado.isAutenticado()) {
            String mensaje = (credenciales.getTipoAcceso() == TipoAcceso.CONSULTOR)
                    ? MENSAJE_ERROR_CONSULTOR
                    : MENSAJE_ERROR_CANDIDATO;

            GlobalExceptionHandler.ErrorResponse error = new GlobalExceptionHandler.ErrorResponse(
                    LocalDateTime.now(),
                    HttpStatus.UNAUTHORIZED.value(),
                    HttpStatus.UNAUTHORIZED.getReasonPhrase(),
                    mensaje,
                    request.getRequestURI(),
                    null
            );
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(error);
        }

        return ResponseEntity.ok(resultado);
    }
}
