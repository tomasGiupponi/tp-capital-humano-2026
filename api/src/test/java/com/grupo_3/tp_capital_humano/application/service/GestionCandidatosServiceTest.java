package com.grupo_3.tp_capital_humano.application.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.grupo_3.tp_capital_humano.application.dto.CandidatoDTO;
import com.grupo_3.tp_capital_humano.application.dto.RegistroImportacionDTO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.CandidatoDAO;
import com.grupo_3.tp_capital_humano.domain.model.entities.Candidato;
import com.grupo_3.tp_capital_humano.domain.model.enums.Genero;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoDocumento;
import com.grupo_3.tp_capital_humano.infrastructure.adapters.out.external.AdaptadorImportacionCSV;

/**
 * Suite de pruebas unitarias para {@link GestionCandidatosServiceImpl} (CU 06).
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("CU 06 - GestionCandidatosServiceImpl - Tests Unitarios")
class GestionCandidatosServiceTest {

    @Mock
    private CandidatoDAO candidatoDAO;

    @Mock
    private AdaptadorImportacionCSV adaptadorImportacionCSV;

    @InjectMocks
    private GestionCandidatosServiceImpl service;

    @Test
    @DisplayName("Delega la importación desde stream en AdaptadorImportacionCSV")
    void importarDesdeStreamDelegaEnAdaptador() {
        InputStream stream = new ByteArrayInputStream("contenido".getBytes(StandardCharsets.UTF_8));
        RegistroImportacionDTO esperado = RegistroImportacionDTO.builder()
                .creados(2).actualizados(1).eliminados(1).build();

        when(adaptadorImportacionCSV.importarCandidatos(stream)).thenReturn(esperado);

        RegistroImportacionDTO resultado = service.importarDesdeStream(stream);

        assertThat(resultado).isSameAs(esperado);
        verify(adaptadorImportacionCSV).importarCandidatos(stream);
    }

    @Test
    @DisplayName("Busca candidatos normalizando filtros vacíos y ordenando por nroCandidato ascendente")
    void buscarCandidatosNormalizaFiltrosYOrdena() {
        Candidato c2 = Candidato.builder()
                .nroCandidato(1002).apellido("Beltrán").nombre("Bruno")
                .tipoDocumento(TipoDocumento.DNI).nroDocumento("45487341")
                .fechaNacimiento(LocalDate.of(2004, 4, 16)).genero(Genero.H)
                .nacionalidad("Argentina").email("b@mail.com").escolaridad("Univ").eliminado(false).build();
        Candidato c1 = Candidato.builder()
                .nroCandidato(1001).apellido("Gervasio").nombre("Lucas")
                .tipoDocumento(TipoDocumento.DNI).nroDocumento("44761951")
                .fechaNacimiento(LocalDate.of(2003, 3, 1)).genero(Genero.H)
                .nacionalidad("Argentina").email("l@mail.com").escolaridad("Univ").eliminado(false).build();

        when(candidatoDAO.buscarPorFiltros("Bel", null, null)).thenReturn(List.of(c2, c1));

        List<CandidatoDTO> resultado = service.buscarCandidatos(" Bel ", "   ", null);

        assertThat(resultado).extracting(CandidatoDTO::getNroCandidato)
                .containsExactly(1001, 1002);
        assertThat(resultado.get(1).getApellido()).isEqualTo("Beltrán");

        when(candidatoDAO.buscarPorFiltros(null, "Lucas", 1001)).thenReturn(List.of(c1));
        assertThat(service.buscarCandidatos(null, "Lucas", 1001)).hasSize(1);
    }
}
