package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.external;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.ByteArrayInputStream;
import java.time.LocalDateTime;
import java.util.List;

import org.apache.poi.hssf.usermodel.HSSFWorkbook;
import org.apache.poi.ss.usermodel.Sheet;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import com.grupo_3.tp_capital_humano.application.dto.ArchivoExportadoDTO;
import com.grupo_3.tp_capital_humano.domain.model.entities.Candidato;
import com.grupo_3.tp_capital_humano.domain.model.entities.Cuestionario;
import com.grupo_3.tp_capital_humano.domain.model.entities.Puesto;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoDocumento;

@DisplayName("CU 25 - AdaptadorExportacionClavesExcel - Tests Unitarios")
class AdaptadorExportacionClavesExcelTest {

    private final AdaptadorExportacionClavesExcel adaptador = new AdaptadorExportacionClavesExcel();

    @Test
    @DisplayName("Genera un archivo Excel .xls válido con encabezados exactos y filas ordenadas alfabéticamente")
    void exportarClavesCandidatos_generaLibroXlsValido() throws Exception {
        Puesto puesto = Puesto.builder()
                .codigo("PUE-DEV-JR")
                .nombre("Desarrollador Backend Júnior")
                .build();

        Cuestionario q2 = Cuestionario.builder()
                .clave("ZZZZ9999")
                .candidato(Candidato.builder()
                        .apellido("Blanco")
                        .nombre("Facundo")
                        .tipoDocumento(TipoDocumento.DNI)
                        .nroDocumento("44731588")
                        .build())
                .build();

        Cuestionario q1 = Cuestionario.builder()
                .clave("AAAA1111")
                .candidato(Candidato.builder()
                        .apellido("Beltrán")
                        .nombre("Bruno")
                        .tipoDocumento(TipoDocumento.DNI)
                        .nroDocumento("45487341")
                        .build())
                .build();

        ArchivoExportadoDTO archivo = adaptador.exportarClavesCandidatos(List.of(q2, q1), puesto);

        assertAll(
                () -> assertNotNull(archivo),
                () -> assertEquals("application/vnd.ms-excel", archivo.getContentType()),
                () -> assertTrue(archivo.getNombreArchivo().endsWith("-Desarrollador_Backend_Junior.xls")),
                () -> assertTrue(archivo.getContenido().length > 0)
        );

        try (HSSFWorkbook workbook = new HSSFWorkbook(new ByteArrayInputStream(archivo.getContenido()))) {
            Sheet sheet = workbook.getSheet("Claves Candidatos");
            assertNotNull(sheet);

            assertAll(
                    () -> assertEquals("Apellido", sheet.getRow(0).getCell(0).getStringCellValue()),
                    () -> assertEquals("Nombre", sheet.getRow(0).getCell(1).getStringCellValue()),
                    () -> assertEquals("Tipo Doc", sheet.getRow(0).getCell(2).getStringCellValue()),
                    () -> assertEquals("Nro Doc", sheet.getRow(0).getCell(3).getStringCellValue()),
                    () -> assertEquals("Clave", sheet.getRow(0).getCell(4).getStringCellValue()),

                    // Fila 1: Beltrán (ordenado alfabéticamente primero)
                    () -> assertEquals("Beltrán", sheet.getRow(1).getCell(0).getStringCellValue()),
                    () -> assertEquals("Bruno", sheet.getRow(1).getCell(1).getStringCellValue()),
                    () -> assertEquals("DNI", sheet.getRow(1).getCell(2).getStringCellValue()),
                    () -> assertEquals("45487341", sheet.getRow(1).getCell(3).getStringCellValue()),
                    () -> assertEquals("AAAA1111", sheet.getRow(1).getCell(4).getStringCellValue()),

                    // Fila 2: Blanco
                    () -> assertEquals("Blanco", sheet.getRow(2).getCell(0).getStringCellValue()),
                    () -> assertEquals("Facundo", sheet.getRow(2).getCell(1).getStringCellValue()),
                    () -> assertEquals("ZZZZ9999", sheet.getRow(2).getCell(4).getStringCellValue())
            );
        }
    }

    @Test
    @DisplayName("Construye nombre de archivo sanitizado con formato aaaa-mm-dd-hh-mm-NombrePuesto.xls")
    void construirNombreArchivo_sanitizaCaracteresEspecialesYFallback() {
        LocalDateTime fecha = LocalDateTime.of(2026, 12, 13, 14, 5);
        Puesto conSimbolos = Puesto.builder().nombre("Evaluación Técnica / C# & Ñandú").build();

        assertEquals("2026-12-13-14-05-Evaluacion_Tecnica_C_Nandu.xls",
                adaptador.construirNombreArchivo(conSimbolos, fecha));
        assertEquals("2026-12-13-14-05-Evaluacion.xls",
                adaptador.construirNombreArchivo(null, fecha));
        assertEquals("2026-12-13-14-05-Evaluacion.xls",
                adaptador.construirNombreArchivo(Puesto.builder().nombre("!!!").build(), fecha));
    }

    @Test
    @DisplayName("Rechaza listas vacías, nulas o cuestionarios sin candidato asociado")
    void exportarClavesCandidatos_entradasInvalidas_lanzaExcepcion() {
        Puesto puesto = Puesto.builder().nombre("Backend").build();

        assertThrows(IllegalArgumentException.class, () -> adaptador.exportarClavesCandidatos(null, puesto));
        assertThrows(IllegalArgumentException.class, () -> adaptador.exportarClavesCandidatos(List.of(), puesto));
        assertThrows(IllegalArgumentException.class, () -> adaptador.exportarClavesCandidatos(
                List.of(Cuestionario.builder().clave("ABCD1234").candidato(null).build()), puesto));
    }
}
