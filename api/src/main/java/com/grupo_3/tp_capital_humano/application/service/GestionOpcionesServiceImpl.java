package com.grupo_3.tp_capital_humano.application.service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Predicate;
import java.util.stream.IntStream;

import org.springframework.stereotype.Service;

import com.grupo_3.tp_capital_humano.application.dto.CrearOpcionRespuestaRequestDTO;
import com.grupo_3.tp_capital_humano.application.dto.OpcionRespuestaResponseDTO;
import com.grupo_3.tp_capital_humano.application.dto.ValorOpcionDTO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.PreguntaDAO;
import com.grupo_3.tp_capital_humano.domain.model.entities.OpcionDeRespuesta;
import com.grupo_3.tp_capital_humano.domain.model.entities.ValorOpcion;

import org.springframework.transaction.annotation.Transactional;
import lombok.RequiredArgsConstructor;

/**
 * Servicio de aplicación encargado de la gestión y alta de opciones
 * de respuesta y sus valores asociados (CU 24 y CU 29).
 */
@Service
@RequiredArgsConstructor
public class GestionOpcionesServiceImpl {

    private final PreguntaDAO preguntaDAO;

    /**
     * Busca opciones de respuesta activas cuyo nombre contenga el criterio indicado
     * (sin distinguir mayúsculas o minúsculas). Si el criterio es nulo o vacío,
     * retorna todas las opciones activas ordenadas alfabéticamente.
     *
     * @param nombre texto para filtrar por nombre, o null para listar todas.
     * @return lista de opciones de respuesta con sus valores activos ordenados por
     *         orden.
     */
    @Transactional(readOnly = true)
    public List<OpcionRespuestaResponseDTO> buscarOpciones(String nombre) {
        String filtro = (nombre == null) ? "" : nombre.trim();

        List<OpcionDeRespuesta> opcionesDeRespuestas = preguntaDAO.buscarOpcionesDeRespuesta(filtro);

        if (opcionesDeRespuestas == null) {
            return List.of();
        }

        return opcionesDeRespuestas.stream()
                .filter(Objects::nonNull)
                .map(this::mapearAResponse)
                .sorted(Comparator.comparing(
                        OpcionRespuestaResponseDTO::getNombre,
                        Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER)))
                .toList();
    }

    /**
     * Da de alta nuevas opciones de respuesta validando la unicidad de
     * nombre
     * y código, descripciones sin duplicados y orden consecutivo
     * 1..N.
     *
     * @param requestDTO datos de la nueva opción de respuesta y su lista de
     *                   valores.
     * @return representación de la opción de respuesta creada.
     * @throws IllegalArgumentException si faltan datos obligatorios, existe un
     *                                  duplicado
     *                                  o los valores incumplen las reglas de
     *                                  negocio.
     */
    @Transactional
    public OpcionRespuestaResponseDTO darDeAltaOpcion(CrearOpcionRespuestaRequestDTO requestDTO) {
        if (requestDTO == null || requestDTO.getNombre() == null || requestDTO.getNombre().isBlank()) {
            throw new IllegalArgumentException("El nombre de la opción de respuesta es obligatorio.");
        }

        String nombreNormalizado = requestDTO.getNombre().trim();
        String descripcionNormalizada = (requestDTO.getDescripcion() != null && !requestDTO.getDescripcion().isBlank())
                ? requestDTO.getDescripcion().trim()
                : null;
        List<OpcionDeRespuesta> opcionesDeRespuesta = preguntaDAO.buscarOpcionesDeRespuesta("");
        if (opcionesDeRespuesta == null) {
            opcionesDeRespuesta = List.of();
        }

        Predicate<OpcionDeRespuesta> mismoNombre = o -> o.getNombre() != null
                && o.getNombre().trim().equalsIgnoreCase(nombreNormalizado);

        if (opcionesDeRespuesta.stream().filter(Objects::nonNull).anyMatch(mismoNombre)) {
            throw new IllegalArgumentException("Ya existe una opción de respuesta con el nombre: " + nombreNormalizado);
        }

        String codigoNormalizado = resolverCodigoUnico(requestDTO.getCodigo(), opcionesDeRespuesta);

        List<ValorOpcionDTO> valoresValidados = validarValores(requestDTO.getValores());

        OpcionDeRespuesta opcionDeRespuesta = OpcionDeRespuesta.builder()
                .codigo(codigoNormalizado)
                .nombre(nombreNormalizado)
                .descripcion(descripcionNormalizada)
                .activa(true)
                .valores(new ArrayList<>())
                .build();

        valoresValidados.stream()
                .map(valor -> ValorOpcion.builder()
                        .orden(valor.getOrden())
                        .descripcion(valor.getDescripcion().trim())
                        .activo(true)
                        .opcionDeRespuesta(opcionDeRespuesta)
                        .build())
                .forEach(opcionDeRespuesta.getValores()::add);

        preguntaDAO.guardarOpcionDeRespuesta(opcionDeRespuesta);
        return mapearAResponse(opcionDeRespuesta);
    }

    private OpcionRespuestaResponseDTO mapearAResponse(OpcionDeRespuesta opcionDeRespuesta) {
        List<ValorOpcion> valoresOpciones = opcionDeRespuesta.getValores();

        return OpcionRespuestaResponseDTO.builder()
                .codigo(opcionDeRespuesta.getCodigo())
                .nombre(opcionDeRespuesta.getNombre())
                .descripcion(opcionDeRespuesta.getDescripcion())
                .activa(opcionDeRespuesta.isActiva())
                .valores(mapearADTO(valoresOpciones))
                .build();
    }

    private List<ValorOpcionDTO> mapearADTO(List<ValorOpcion> valorOpciones) {
        if (valorOpciones == null) {
            return List.of();
        }

        return valorOpciones.stream()
                .filter(Objects::nonNull)
                .filter(ValorOpcion::isActivo)
                .sorted(Comparator.comparingInt(ValorOpcion::getOrden))
                .map(valor -> ValorOpcionDTO.builder()
                        .id(valor.getId())
                        .orden(valor.getOrden())
                        .descripcion(valor.getDescripcion()).build())
                .toList();
    }

    private String resolverCodigoUnico(String codigo, List<OpcionDeRespuesta> opcionesDeRespuesta) {
        if (codigo != null && !codigo.isBlank()) {
            String codigoNormalizado = codigo.trim().toUpperCase();
            Predicate<OpcionDeRespuesta> mismoCodigo = o -> o.getCodigo() != null
                    && o.getCodigo().trim().equalsIgnoreCase(codigoNormalizado);

            if (opcionesDeRespuesta.stream().filter(Objects::nonNull).anyMatch(mismoCodigo)) {
                throw new IllegalArgumentException(
                        "Ya existe una opción de respuesta con el código: " + codigoNormalizado);
            }

            return codigoNormalizado;
        }

        String codigoGenerado;
        boolean existe;
        do {
            String candidato = "OPC-" + UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase();
            existe = opcionesDeRespuesta.stream()
                    .filter(Objects::nonNull)
                    .anyMatch(o -> o.getCodigo() != null && o.getCodigo().trim().equalsIgnoreCase(candidato));
            codigoGenerado = candidato;
        } while (existe);

        return codigoGenerado;
    }

    private List<ValorOpcionDTO> validarValores(List<ValorOpcionDTO> valorOpcionDTOs) {
        if (valorOpcionDTOs == null || valorOpcionDTOs.isEmpty()) {
            throw new IllegalArgumentException("Debe cargar al menos una opción de valor.");
        }

        Predicate<ValorOpcionDTO> valorValido = v -> v != null
                && v.getOrden() != null
                && v.getOrden() >= 1
                && v.getDescripcion() != null
                && !v.getDescripcion().isBlank();

        if (!valorOpcionDTOs.stream().allMatch(valorValido)) {
            throw new IllegalArgumentException(
                    "Todos los valores deben tener un orden mayor a 0 y una descripción obligatoria.");
        }

        long descripcionesUnicas = valorOpcionDTOs.stream()
                .map(v -> v.getDescripcion().trim().toLowerCase())
                .distinct()
                .count();

        if (descripcionesUnicas != valorOpcionDTOs.size()) {
            throw new IllegalArgumentException(
                    "No pueden existir descripciones duplicadas dentro de la misma opción de respuesta.");
        }

        List<ValorOpcionDTO> ordenados = valorOpcionDTOs.stream()
                .sorted(Comparator.comparingInt(ValorOpcionDTO::getOrden))
                .map(v -> ValorOpcionDTO.builder()
                        .id(v.getId())
                        .orden(v.getOrden())
                        .descripcion(v.getDescripcion().trim())
                        .build())
                .toList();

        boolean ordenConsecutivo = IntStream.range(0, ordenados.size())
                .allMatch(i -> ordenados.get(i).getOrden() == i + 1);

        if (!ordenConsecutivo) {
            throw new IllegalArgumentException(
                    "El orden de los valores debe ser estrictamente consecutivo comenzando en 1 (1..N).");
        }

        return ordenados;
    }
}
