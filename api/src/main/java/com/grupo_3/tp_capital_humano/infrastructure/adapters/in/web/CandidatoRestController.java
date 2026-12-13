package com.grupo_3.tp_capital_humano.infrastructure.adapters.in.web;

import java.io.IOException;
import java.util.List;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.grupo_3.tp_capital_humano.application.dto.CandidatoDTO;
import com.grupo_3.tp_capital_humano.application.dto.RegistroImportacionDTO;
import com.grupo_3.tp_capital_humano.application.service.GestionCandidatosServiceImpl;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

/**
 * Controlador REST para la importación masiva de candidatos desde archivos CSV
 * y la consulta de candidatos activos con filtros (CU 06).
 */
@RestController
@RequestMapping("/api/candidatos")
@RequiredArgsConstructor
@Tag(
        name = "Candidatos",
        description = "Importación masiva de candidatos desde CSV y listado con filtros (CU 06)"
)
public class CandidatoRestController {

    private final GestionCandidatosServiceImpl gestionCandidatosService;

    /**
     * Importa un archivo CSV delimitado por punto y coma ({@code ;}) con candidatos,
     * realizando altas nuevas, actualizaciones de existentes y bajas lógicas cuando
     * la columna {@code Eliminado} es {@code True}.
     *
     * @param archivo archivo {@code .csv} subido en la petición multipart.
     * @return respuesta HTTP 200 con {@link RegistroImportacionDTO} detallando creados, actualizados y eliminados.
     */
    @Operation(
            summary = "Importar candidatos desde CSV",
            description = "Procesa un archivo CSV delimitado por ';' con 11 columnas (encabezado + filas), aplicando altas, actualizaciones y bajas lógicas."
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "200",
                    description = "Importación completada con éxito",
                    content = @Content(schema = @Schema(implementation = RegistroImportacionDTO.class))
            ),
            @ApiResponse(
                    responseCode = "400",
                    description = "Archivo faltante, vacío o con filas mal formadas",
                    content = @Content(schema = @Schema(implementation = GlobalExceptionHandler.ErrorResponse.class))
            )
    })
    @PostMapping(value = "/importar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<RegistroImportacionDTO> importarCandidatos(
            @Parameter(description = "Archivo CSV delimitado por ';' con las 11 columnas especificadas en CU 06")
            @RequestParam("archivo") MultipartFile archivo) {

        if (archivo == null || archivo.isEmpty()) {
            throw new IllegalArgumentException("Debe seleccionar un archivo CSV con contenido para importar.");
        }

        String nombreArchivo = archivo.getOriginalFilename();
        if (nombreArchivo != null && !nombreArchivo.isBlank()
                && !nombreArchivo.toLowerCase().endsWith(".csv")) {
            throw new IllegalArgumentException("El archivo seleccionado debe tener extensión .csv.");
        }

        try {
            RegistroImportacionDTO resultado = gestionCandidatosService.importarDesdeStream(archivo.getInputStream());
            return ResponseEntity.ok(resultado);
        } catch (IOException e) {
            throw new IllegalArgumentException("No se pudo leer el archivo CSV enviado: " + e.getMessage(), e);
        }
    }

    /**
     * Lista los candidatos activos aplicando filtros opcionales por apellido, nombre
     * y/o número de candidato.
     *
     * @param apellido     texto parcial de apellido (opcional).
     * @param nombre       texto parcial de nombre (opcional).
     * @param nroCandidato número identificador exacto del candidato (opcional).
     * @return respuesta HTTP 200 con el listado de candidatos activos.
     */
    @Operation(
            summary = "Listar candidatos activos",
            description = "Obtiene los candidatos no eliminados filtrando opcionalmente por apellido, nombre y número de candidato."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Listado de candidatos obtenido correctamente")
    })
    @GetMapping
    public ResponseEntity<List<CandidatoDTO>> listarCandidatos(
            @Parameter(description = "Texto parcial para filtrar por apellido")
            @RequestParam(required = false) String apellido,
            @Parameter(description = "Texto parcial para filtrar por nombre")
            @RequestParam(required = false) String nombre,
            @Parameter(description = "Número exacto de candidato")
            @RequestParam(required = false) Integer nroCandidato) {
        return ResponseEntity.ok(gestionCandidatosService.buscarCandidatos(apellido, nombre, nroCandidato));
    }
}
