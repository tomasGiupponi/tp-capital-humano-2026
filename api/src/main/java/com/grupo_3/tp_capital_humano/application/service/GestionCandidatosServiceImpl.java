package com.grupo_3.tp_capital_humano.application.service;

import java.io.InputStream;
import java.util.Comparator;
import java.util.List;
import java.util.function.Function;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.grupo_3.tp_capital_humano.application.dto.CandidatoDTO;
import com.grupo_3.tp_capital_humano.application.dto.RegistroImportacionDTO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.CandidatoDAO;
import com.grupo_3.tp_capital_humano.domain.model.entities.Candidato;
import com.grupo_3.tp_capital_humano.infrastructure.adapters.out.external.AdaptadorImportacionCSV;

import lombok.RequiredArgsConstructor;

/**
 * Servicio de aplicación para la consulta e importación masiva de candidatos
 * desde archivos CSV (CU 06), manteniendo desacoplada la capa web del acceso a datos.
 */
@Service
@RequiredArgsConstructor
public class GestionCandidatosServiceImpl {

    private static final Function<Candidato, CandidatoDTO> A_CANDIDATO_DTO = candidato -> CandidatoDTO.builder()
            .nroCandidato(candidato.getNroCandidato())
            .apellido(candidato.getApellido())
            .nombre(candidato.getNombre())
            .tipoDocumento(candidato.getTipoDocumento())
            .nroDocumento(candidato.getNroDocumento())
            .fechaNacimiento(candidato.getFechaNacimiento())
            .genero(candidato.getGenero())
            .nacionalidad(candidato.getNacionalidad())
            .email(candidato.getEmail())
            .escolaridad(candidato.getEscolaridad())
            .eliminado(candidato.isEliminado())
            .build();

    private final CandidatoDAO candidatoDAO;
    private final AdaptadorImportacionCSV adaptadorImportacionCSV;

    /**
     * Ejecuta la importación masiva de candidatos a partir del contenido de un
     * archivo CSV subido por el consultor.
     *
     * @param inputStream flujo de bytes del archivo CSV.
     * @return resumen con las cantidades de candidatos creados, actualizados y eliminados.
     */
    @Transactional
    public RegistroImportacionDTO importarDesdeStream(InputStream inputStream) {
        return adaptadorImportacionCSV.importarCandidatos(inputStream);
    }

    /**
     * Busca candidatos activos aplicando filtros opcionales por apellido, nombre
     * (criterio "contiene") y número exacto de candidato, ordenados por número ascendente.
     *
     * @param apellido     texto parcial para filtrar por apellido (opcional).
     * @param nombre       texto parcial para filtrar por nombre (opcional).
     * @param nroCandidato número identificador exacto de candidato (opcional).
     * @return lista de candidatos activos que cumplen los criterios.
     */
    @Transactional(readOnly = true)
    public List<CandidatoDTO> buscarCandidatos(String apellido, String nombre, Integer nroCandidato) {
        String apellidoFiltro = normalizarFiltro(apellido);
        String nombreFiltro = normalizarFiltro(nombre);

        return candidatoDAO.buscarPorFiltros(apellidoFiltro, nombreFiltro, nroCandidato).stream()
                .sorted(Comparator.comparing(Candidato::getNroCandidato))
                .map(A_CANDIDATO_DTO)
                .toList();
    }

    private String normalizarFiltro(String valor) {
        return (valor == null || valor.isBlank()) ? null : valor.trim();
    }
}
