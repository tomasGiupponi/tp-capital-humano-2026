package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.external;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.grupo_3.tp_capital_humano.application.dto.RegistroImportacionDTO;
import com.grupo_3.tp_capital_humano.application.ports.out.integration.ImportacionCandidatos;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.CandidatoDAO;
import com.grupo_3.tp_capital_humano.domain.model.entities.Candidato;
import com.grupo_3.tp_capital_humano.domain.model.enums.Genero;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoDocumento;

import lombok.RequiredArgsConstructor;

/**
 * Adaptador de integración externa encargado de parsear archivos CSV delimitados
 * por punto y coma ({@code ;}) provenientes del sistema de gestión de Candidatos
 * y CV y persistir altas, actualizaciones y bajas lógicas vía {@link CandidatoDAO}
 * (Patrón Adapter — CU 06).
 *
 * <p>Orden oficial de columnas según especificación DDS (CU 006):
 * {@code Nro candidato;Apellido;Nombre;Nro documento;Tipo documento;Fecha de nacimiento;Género;Nacionalidad;Email;Escolaridad;Eliminado}.
 */
@Component
@RequiredArgsConstructor
public class AdaptadorImportacionCSV implements ImportacionCandidatos {

    private static final String DELIMITADOR = ";";
    private static final int CANTIDAD_COLUMNAS_ESPERADAS = 11;

    private final CandidatoDAO candidatoDAO;

    /**
     * Importa candidatos leyendo el archivo CSV desde una ruta del sistema de archivos,
     * cumpliendo el contrato del puerto {@link ImportacionCandidatos} del diagrama DDS.
     *
     * @param rutaArchivo ruta absoluta o relativa al archivo CSV.
     * @return resumen con las cantidades de candidatos creados, actualizados y eliminados.
     * @throws IllegalArgumentException si la ruta es inválida, el archivo no existe o el CSV está mal formado.
     */
    @Override
    @Transactional
    public RegistroImportacionDTO importarCandidatos(String rutaArchivo) {
        if (rutaArchivo == null || rutaArchivo.isBlank()) {
            throw new IllegalArgumentException("La ruta del archivo CSV es obligatoria.");
        }

        Path path = Path.of(rutaArchivo.trim());
        if (!Files.exists(path) || !Files.isRegularFile(path)) {
            throw new IllegalArgumentException("No se encontró el archivo CSV en la ruta indicada: " + rutaArchivo);
        }

        try (InputStream inputStream = Files.newInputStream(path)) {
            return importarCandidatos(inputStream);
        } catch (IOException e) {
            throw new IllegalArgumentException("No se pudo leer el archivo CSV: " + e.getMessage(), e);
        }
    }

    /**
     * Sobrecarga para importar candidatos directamente desde un flujo {@link InputStream}
     * (por ejemplo, un archivo subido mediante {@code multipart/form-data} desde el frontend).
     *
     * @param inputStream flujo de bytes del archivo CSV en codificación UTF-8.
     * @return resumen con las cantidades de candidatos creados, actualizados y eliminados.
     * @throws IllegalArgumentException si el flujo es nulo, está vacío o contiene filas mal formadas.
     */
    @Transactional
    public RegistroImportacionDTO importarCandidatos(InputStream inputStream) {
        if (inputStream == null) {
            throw new IllegalArgumentException("El flujo del archivo CSV es obligatorio.");
        }

        List<String> lineas = leerLineas(inputStream);
        if (lineas.isEmpty()) {
            throw new IllegalArgumentException("El archivo CSV está vacío.");
        }

        String encabezado = limpiarBom(lineas.get(0));
        validarEncabezado(encabezado);

        List<FilaNumerada> filasDatos = extraerFilasDatos(lineas);
        if (filasDatos.isEmpty()) {
            throw new IllegalArgumentException(
                    "El archivo CSV solo contiene la fila de encabezados y no incluye candidatos para importar.");
        }

        Set<Integer> nrosVistos = new HashSet<>();
        List<Candidato> candidatosParseados = filasDatos.stream()
                .map(fila -> parsearFila(fila.numeroLinea(), fila.contenido()))
                .peek(candidato -> {
                    if (!nrosVistos.add(candidato.getNroCandidato())) {
                        throw new IllegalArgumentException(
                                "El archivo CSV contiene el número de candidato duplicado: "
                                        + candidato.getNroCandidato());
                    }
                })
                .toList();

        // Clasifica cada registro mediante Streams/partición según exista previamente y su marca Eliminado
        Map<OperacionImportacion, List<Candidato>> particion = candidatosParseados.stream()
                .map(this::resolverOperacion)
                .collect(Collectors.groupingBy(
                        ResultadoFila::operacion,
                        Collectors.mapping(ResultadoFila::candidato, Collectors.toList())
                ));

        List<Candidato> aPersistir = new ArrayList<>();
        particion.values().forEach(aPersistir::addAll);
        candidatoDAO.importarMasivo(aPersistir);

        int creados = particion.getOrDefault(OperacionImportacion.CREADO, List.of()).size();
        int actualizados = particion.getOrDefault(OperacionImportacion.ACTUALIZADO, List.of()).size();
        int eliminados = particion.getOrDefault(OperacionImportacion.ELIMINADO, List.of()).size();

        return RegistroImportacionDTO.builder()
                .creados(creados)
                .actualizados(actualizados)
                .eliminados(eliminados)
                .build();
    }

    private List<String> leerLineas(InputStream inputStream) {
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(inputStream, StandardCharsets.UTF_8))) {
            return reader.lines().toList();
        } catch (IOException e) {
            throw new IllegalArgumentException("Error al leer el contenido del archivo CSV: " + e.getMessage(), e);
        }
    }

    private String limpiarBom(String linea) {
        if (linea != null && linea.startsWith("\uFEFF")) {
            return linea.substring(1);
        }
        return linea == null ? "" : linea;
    }

    private void validarEncabezado(String encabezado) {
        String[] columnas = encabezado.split(DELIMITADOR, -1);
        if (columnas.length != CANTIDAD_COLUMNAS_ESPERADAS) {
            throw new IllegalArgumentException(
                    "Encabezado CSV inválido: se esperaban " + CANTIDAD_COLUMNAS_ESPERADAS
                            + " columnas separadas por ';' y se encontraron " + columnas.length + ".");
        }
    }

    private List<FilaNumerada> extraerFilasDatos(List<String> lineas) {
        List<FilaNumerada> resultado = new ArrayList<>();
        for (int i = 1; i < lineas.size(); i++) {
            String contenido = lineas.get(i);
            if (contenido != null && !contenido.isBlank()) {
                resultado.add(new FilaNumerada(i + 1, contenido));
            }
        }
        return resultado;
    }

    private Candidato parsearFila(int numeroLinea, String linea) {
        String[] campos = linea.split(DELIMITADOR, -1);
        if (campos.length != CANTIDAD_COLUMNAS_ESPERADAS) {
            throw new IllegalArgumentException(
                    "Error en línea " + numeroLinea + ": se esperaban " + CANTIDAD_COLUMNAS_ESPERADAS
                            + " columnas separadas por ';' y se encontraron " + campos.length + ".");
        }

        Integer nroCandidato = parsearNroCandidato(campos[0], numeroLinea);
        String apellido = exigirCampo(campos[1], "Apellido", numeroLinea, 100);
        String nombre = exigirCampo(campos[2], "Nombre", numeroLinea, 100);
        String nroDocumento = exigirCampo(campos[3], "Nro documento", numeroLinea, 20);
        TipoDocumento tipoDocumento = parsearTipoDocumento(campos[4], numeroLinea);
        LocalDate fechaNacimiento = parsearFechaNacimiento(campos[5], numeroLinea);
        Genero genero = parsearGenero(campos[6], numeroLinea);
        String nacionalidad = exigirCampo(campos[7], "Nacionalidad", numeroLinea, 50);
        String email = exigirCampo(campos[8], "Email", numeroLinea, 150);
        String escolaridad = exigirCampo(campos[9], "Escolaridad", numeroLinea, 100);
        boolean eliminado = parsearEliminado(campos[10], numeroLinea);

        return Candidato.builder()
                .nroCandidato(nroCandidato)
                .apellido(apellido)
                .nombre(nombre)
                .nroDocumento(nroDocumento)
                .tipoDocumento(tipoDocumento)
                .fechaNacimiento(fechaNacimiento)
                .genero(genero)
                .nacionalidad(nacionalidad)
                .email(email)
                .escolaridad(escolaridad)
                .eliminado(eliminado)
                .build();
    }

    private ResultadoFila resolverOperacion(Candidato entrante) {
        Optional<Candidato> existenteOpt = candidatoDAO.buscarPorNroCandidato(entrante.getNroCandidato());

        if (entrante.isEliminado()) {
            Candidato baja = existenteOpt
                    .map(existente -> actualizarEntidad(existente, entrante, true))
                    .orElse(entrante);
            return new ResultadoFila(OperacionImportacion.ELIMINADO, baja);
        }

        return existenteOpt
                .map(existente -> new ResultadoFila(
                        OperacionImportacion.ACTUALIZADO,
                        actualizarEntidad(existente, entrante, false)))
                .orElseGet(() -> new ResultadoFila(OperacionImportacion.CREADO, entrante));
    }

    private Candidato actualizarEntidad(Candidato destino, Candidato origen, boolean eliminado) {
        destino.setApellido(origen.getApellido());
        destino.setNombre(origen.getNombre());
        destino.setTipoDocumento(origen.getTipoDocumento());
        destino.setNroDocumento(origen.getNroDocumento());
        destino.setFechaNacimiento(origen.getFechaNacimiento());
        destino.setGenero(origen.getGenero());
        destino.setNacionalidad(origen.getNacionalidad());
        destino.setEmail(origen.getEmail());
        destino.setEscolaridad(origen.getEscolaridad());
        destino.setEliminado(eliminado);
        return destino;
    }

    private Integer parsearNroCandidato(String valor, int numeroLinea) {
        String limpio = valor == null ? "" : valor.trim();
        try {
            int nro = Integer.parseInt(limpio);
            if (nro <= 0) {
                throw new IllegalArgumentException(
                        "Error en línea " + numeroLinea + ": 'Nro candidato' debe ser un entero positivo.");
            }
            return nro;
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException(
                    "Error en línea " + numeroLinea + ": 'Nro candidato' inválido ('" + limpio + "').");
        }
    }

    private String exigirCampo(String valor, String nombreCampo, int numeroLinea, int longitudMax) {
        String limpio = valor == null ? "" : valor.trim();
        if (limpio.isEmpty()) {
            throw new IllegalArgumentException(
                    "Error en línea " + numeroLinea + ": el campo '" + nombreCampo + "' es obligatorio.");
        }
        if (limpio.length() > longitudMax) {
            throw new IllegalArgumentException(
                    "Error en línea " + numeroLinea + ": el campo '" + nombreCampo
                            + "' supera los " + longitudMax + " caracteres.");
        }
        return limpio;
    }

    private TipoDocumento parsearTipoDocumento(String valor, int numeroLinea) {
        String limpio = valor == null ? "" : valor.trim().toUpperCase(Locale.ROOT);
        try {
            return TipoDocumento.valueOf(limpio);
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException(
                    "Error en línea " + numeroLinea + ": 'Tipo documento' inválido ('" + valor
                            + "'). Valores permitidos: DNI, LE, LC, PP.");
        }
    }

    private LocalDate parsearFechaNacimiento(String valor, int numeroLinea) {
        String limpio = valor == null ? "" : valor.trim();
        try {
            return LocalDate.parse(limpio);
        } catch (DateTimeParseException e) {
            throw new IllegalArgumentException(
                    "Error en línea " + numeroLinea + ": 'Fecha de nacimiento' inválida ('" + limpio
                            + "'). Formato esperado: aaaa-mm-dd.");
        }
    }

    private Genero parsearGenero(String valor, int numeroLinea) {
        String limpio = valor == null ? "" : valor.trim().toUpperCase(Locale.ROOT);
        try {
            return Genero.valueOf(limpio);
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException(
                    "Error en línea " + numeroLinea + ": 'Género' inválido ('" + valor
                            + "'). Valores permitidos: H, M.");
        }
    }

    private boolean parsearEliminado(String valor, int numeroLinea) {
        String limpio = valor == null ? "" : valor.trim().toLowerCase(Locale.ROOT);
        if ("true".equals(limpio)) {
            return true;
        }
        if ("false".equals(limpio)) {
            return false;
        }
        throw new IllegalArgumentException(
                "Error en línea " + numeroLinea + ": 'Eliminado' inválido ('" + valor
                        + "'). Valores permitidos: True o False.");
    }

    private enum OperacionImportacion {
        CREADO,
        ACTUALIZADO,
        ELIMINADO
    }

    private record FilaNumerada(int numeroLinea, String contenido) {
    }

    private record ResultadoFila(OperacionImportacion operacion, Candidato candidato) {
    }
}
