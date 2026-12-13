package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.external;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.text.Normalizer;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

import org.apache.poi.hssf.usermodel.HSSFWorkbook;
import org.apache.poi.ss.usermodel.BorderStyle;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.FillPatternType;
import org.apache.poi.ss.usermodel.Font;
import org.apache.poi.ss.usermodel.HorizontalAlignment;
import org.apache.poi.ss.usermodel.IndexedColors;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.springframework.stereotype.Component;

import com.grupo_3.tp_capital_humano.application.dto.ArchivoExportadoDTO;
import com.grupo_3.tp_capital_humano.application.ports.out.integration.ExportacionClavesCandidatos;
import com.grupo_3.tp_capital_humano.domain.model.entities.Candidato;
import com.grupo_3.tp_capital_humano.domain.model.entities.Cuestionario;
import com.grupo_3.tp_capital_humano.domain.model.entities.Puesto;

/**
 * Adaptador de integración externa que implementa el patrón Adapter para
 * exportar las claves de candidatos en formato Microsoft Excel (.xls) mediante
 * Apache POI (CU 25 — Pasos 14 a 18).
 */
@Component
public class AdaptadorExportacionClavesExcel implements ExportacionClavesCandidatos {

    private static final String EXCEL_CONTENT_TYPE = "application/vnd.ms-excel";
    private static final DateTimeFormatter FORMATO_FECHA_ARCHIVO = DateTimeFormatter.ofPattern("yyyy-MM-dd-HH-mm");
    private static final String[] ENCABEZADOS = {
            "Apellido", "Nombre", "Tipo Doc", "Nro Doc", "Clave"
    };

    /**
     * Construye un libro Excel (.xls) con Apache POI conteniendo los datos
     * identificatorios y la clave de acceso de cada candidato evaluado.
     *
     * @param cuestionarios lista de cuestionarios generados para la evaluación.
     * @param puesto        puesto evaluado, utilizado para componer el nombre del archivo.
     * @return DTO con el nombre {@code aaaa-mm-dd-hh-mm-NombrePuesto.xls}, content-type y bytes.
     * @throws IllegalArgumentException si la lista de cuestionarios está vacía o es nula.
     * @throws IllegalStateException    si ocurre un error de escritura al serializar el archivo.
     */
    @Override
    public ArchivoExportadoDTO exportarClavesCandidatos(List<Cuestionario> cuestionarios, Puesto puesto) {
        if (cuestionarios == null || cuestionarios.isEmpty()) {
            throw new IllegalArgumentException(
                    "No hay cuestionarios disponibles para exportar las claves a Excel.");
        }

        List<Cuestionario> ordenados = cuestionarios.stream()
                .filter(Objects::nonNull)
                .filter(c -> c.getCandidato() != null)
                .sorted(Comparator
                        .comparing((Cuestionario c) -> c.getCandidato().getApellido(),
                                Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER))
                        .thenComparing(c -> c.getCandidato().getNombre(),
                                Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER)))
                .toList();

        if (ordenados.isEmpty()) {
            throw new IllegalArgumentException(
                    "Los cuestionarios de la evaluación no poseen candidatos asociados para exportar.");
        }

        byte[] bytes = generarWorkbookBytes(ordenados);
        String nombreArchivo = construirNombreArchivo(puesto, LocalDateTime.now());

        return ArchivoExportadoDTO.builder()
                .nombreArchivo(nombreArchivo)
                .contentType(EXCEL_CONTENT_TYPE)
                .contenido(bytes)
                .build();
    }

    /**
     * Genera el nombre de archivo según el formato del CU 25:
     * {@code aaaa-mm-dd-hh-mm-NombreFuncion.xls}.
     *
     * @param puesto    puesto evaluado.
     * @param fechaHora instante de generación.
     * @return nombre de archivo sanitizado con extensión {@code .xls}.
     */
    public String construirNombreArchivo(Puesto puesto, LocalDateTime fechaHora) {
        String prefijoFecha = (fechaHora != null ? fechaHora : LocalDateTime.now()).format(FORMATO_FECHA_ARCHIVO);
        String nombrePuesto = (puesto != null && puesto.getNombre() != null && !puesto.getNombre().isBlank())
                ? puesto.getNombre()
                : "Evaluacion";

        String normalizado = Normalizer.normalize(nombrePuesto.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "")
                .replaceAll("[^a-zA-Z0-9\\s_-]", "")
                .trim()
                .replaceAll("\\s+", "_");

        if (normalizado.isEmpty()) {
            normalizado = "Evaluacion";
        }

        return prefijoFecha + "-" + normalizado + ".xls";
    }

    private byte[] generarWorkbookBytes(List<Cuestionario> cuestionarios) {
        try (HSSFWorkbook workbook = new HSSFWorkbook();
             ByteArrayOutputStream outputStream = new ByteArrayOutputStream()) {

            Sheet sheet = workbook.createSheet("Claves Candidatos");

            CellStyle estiloEncabezado = crearEstiloEncabezado(workbook);
            CellStyle estiloDatos = crearEstiloDatos(workbook);
            CellStyle estiloClave = crearEstiloClave(workbook);

            Row filaHeader = sheet.createRow(0);
            for (int col = 0; col < ENCABEZADOS.length; col++) {
                Cell cell = filaHeader.createCell(col);
                cell.setCellValue(ENCABEZADOS[col]);
                cell.setCellStyle(estiloEncabezado);
            }

            int filaIndex = 1;
            for (Cuestionario cuestionario : cuestionarios) {
                Candidato candidato = cuestionario.getCandidato();
                Row fila = sheet.createRow(filaIndex++);

                crearCelda(fila, 0, valorSeguro(candidato.getApellido()), estiloDatos);
                crearCelda(fila, 1, valorSeguro(candidato.getNombre()), estiloDatos);
                crearCelda(fila, 2,
                        candidato.getTipoDocumento() != null ? candidato.getTipoDocumento().name() : "",
                        estiloDatos);
                crearCelda(fila, 3, valorSeguro(candidato.getNroDocumento()), estiloDatos);
                crearCelda(fila, 4, valorSeguro(cuestionario.getClave()), estiloClave);
            }

            for (int col = 0; col < ENCABEZADOS.length; col++) {
                sheet.autoSizeColumn(col);
                int anchoActual = sheet.getColumnWidth(col);
                sheet.setColumnWidth(col, Math.min(anchoActual + 600, 15000));
            }

            workbook.write(outputStream);
            return outputStream.toByteArray();
        } catch (IOException ex) {
            throw new IllegalStateException("No se pudo generar el archivo Excel de claves de candidatos.", ex);
        }
    }

    private void crearCelda(Row fila, int columna, String valor, CellStyle estilo) {
        Cell cell = fila.createCell(columna);
        cell.setCellValue(valor);
        cell.setCellStyle(estilo);
    }

    private CellStyle crearEstiloEncabezado(HSSFWorkbook workbook) {
        Font font = workbook.createFont();
        font.setBold(true);
        font.setColor(IndexedColors.WHITE.getIndex());
        font.setFontHeightInPoints((short) 11);

        CellStyle style = workbook.createCellStyle();
        style.setFont(font);
        style.setFillForegroundColor(IndexedColors.DARK_BLUE.getIndex());
        style.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        style.setAlignment(HorizontalAlignment.CENTER);
        aplicarBordesFinos(style);
        return style;
    }

    private CellStyle crearEstiloDatos(HSSFWorkbook workbook) {
        CellStyle style = workbook.createCellStyle();
        aplicarBordesFinos(style);
        return style;
    }

    private CellStyle crearEstiloClave(HSSFWorkbook workbook) {
        Font font = workbook.createFont();
        font.setBold(true);
        font.setFontName("Courier New");

        CellStyle style = workbook.createCellStyle();
        style.setFont(font);
        style.setAlignment(HorizontalAlignment.CENTER);
        aplicarBordesFinos(style);
        return style;
    }

    private void aplicarBordesFinos(CellStyle style) {
        style.setBorderTop(BorderStyle.THIN);
        style.setBorderBottom(BorderStyle.THIN);
        style.setBorderLeft(BorderStyle.THIN);
        style.setBorderRight(BorderStyle.THIN);
    }

    private String valorSeguro(String valor) {
        return valor != null ? valor : "";
    }
}
