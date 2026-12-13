package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.external;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.grupo_3.tp_capital_humano.application.dto.RegistroImportacionDTO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.CandidatoDAO;
import com.grupo_3.tp_capital_humano.domain.model.entities.Candidato;
import com.grupo_3.tp_capital_humano.domain.model.enums.Genero;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoDocumento;

/**
 * Suite de pruebas unitarias con JUnit 5 y Mockito para {@link AdaptadorImportacionCSV}
 * cubriendo altas, actualizaciones, bajas lógicas y validación de archivos CSV (CU 06).
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("CU 06 - AdaptadorImportacionCSV - Tests Unitarios")
class AdaptadorImportacionCSVTest {

    private static final String ENCABEZADO =
            "Nro candidato;Apellido;Nombre;Nro documento;Tipo documento;Fecha de nacimiento;Género;Nacionalidad;Email;Escolaridad;Eliminado";

    @Mock
    private CandidatoDAO candidatoDAO;

    @InjectMocks
    private AdaptadorImportacionCSV adaptador;

    private InputStream toStream(String contenido) {
        return new ByteArrayInputStream(contenido.getBytes(StandardCharsets.UTF_8));
    }

    @Nested
    @DisplayName("Importación exitosa desde InputStream y archivo en disco")
    class ImportacionExitosa {

        @Test
        @DisplayName("Procesa altas nuevas, actualizaciones y bajas lógicas retornando el conteo exacto")
        void importarMixtoRetornaConteoExacto() {
            Candidato existenteActualizar = Candidato.builder()
                    .nroCandidato(1001)
                    .apellido("Viejo")
                    .nombre("Nombre")
                    .tipoDocumento(TipoDocumento.DNI)
                    .nroDocumento("11111111")
                    .fechaNacimiento(LocalDate.of(2000, 1, 1))
                    .genero(Genero.H)
                    .nacionalidad("Argentina")
                    .email("viejo@mail.com")
                    .escolaridad("Secundario")
                    .eliminado(false)
                    .build();

            Candidato existenteBaja = Candidato.builder()
                    .nroCandidato(1002)
                    .apellido("Mendoza")
                    .nombre("Lucía")
                    .tipoDocumento(TipoDocumento.LC)
                    .nroDocumento("29888777")
                    .fechaNacimiento(LocalDate.of(1997, 1, 25))
                    .genero(Genero.M)
                    .nacionalidad("Argentina")
                    .email("lmendoza@mail.com")
                    .escolaridad("Universitario")
                    .eliminado(false)
                    .build();

            String csv = "\uFEFF" + ENCABEZADO + "\n"
                    + "2001;Peralta;Julián;44112233;DNI;2002-05-14;H;Argentina;jperalta@mail.com;Universitario;False\n"
                    + "1001;Gervasio;Lucas;44761951;dni;2003-03-01;h;Argentina;lgervasio@mail.com;Universitario;false\n"
                    + "1002;Mendoza;Lucía;29888777;LC;1997-01-25;M;Argentina;lmendoza@mail.com;Universitario;True\n"
                    + "2002;Suárez;Ana;38999111;PP;1995-08-20;m;Uruguay;asuarez@mail.com;Posgrado;TRUE\n"
                    + "\n";

            when(candidatoDAO.buscarPorNroCandidato(2001)).thenReturn(Optional.empty());
            when(candidatoDAO.buscarPorNroCandidato(1001)).thenReturn(Optional.of(existenteActualizar));
            when(candidatoDAO.buscarPorNroCandidato(1002)).thenReturn(Optional.of(existenteBaja));
            when(candidatoDAO.buscarPorNroCandidato(2002)).thenReturn(Optional.empty());

            RegistroImportacionDTO resultado = adaptador.importarCandidatos(toStream(csv));

            assertThat(resultado.getCreados()).isEqualTo(1);
            assertThat(resultado.getActualizados()).isEqualTo(1);
            assertThat(resultado.getEliminados()).isEqualTo(2);

            @SuppressWarnings("unchecked")
            ArgumentCaptor<List<Candidato>> captor = ArgumentCaptor.forClass(List.class);
            verify(candidatoDAO).importarMasivo(captor.capture());

            List<Candidato> persistidos = captor.getValue();
            assertThat(persistidos).hasSize(4);
            assertThat(existenteActualizar.getApellido()).isEqualTo("Gervasio");
            assertThat(existenteActualizar.getEmail()).isEqualTo("lgervasio@mail.com");
            assertThat(existenteActualizar.isEliminado()).isFalse();
            assertThat(existenteBaja.isEliminado()).isTrue();
        }

        @Test
        @DisplayName("Importa correctamente leyendo una ruta de archivo real vía interfaz ImportacionCandidatos")
        void importarDesdeRutaDeArchivo(@TempDir Path tempDir) throws IOException {
            Path archivo = tempDir.resolve("candidatos.csv");
            String csv = ENCABEZADO + "\n"
                    + "3001;Rossi;Martín;40123456;LE;1999-11-05;H;Argentina;mrossi@mail.com;Terciario;False\n";
            Files.writeString(archivo, csv, StandardCharsets.UTF_8);

            when(candidatoDAO.buscarPorNroCandidato(3001)).thenReturn(Optional.empty());

            RegistroImportacionDTO resultado = adaptador.importarCandidatos(archivo.toString());

            assertThat(resultado.getCreados()).isEqualTo(1);
            assertThat(resultado.getActualizados()).isEqualTo(0);
            assertThat(resultado.getEliminados()).isEqualTo(0);
            verify(candidatoDAO).importarMasivo(anyList());
        }
    }

    @Nested
    @DisplayName("Validaciones de archivo y filas mal formadas")
    class ValidacionesDeError {

        @Test
        @DisplayName("Rechaza ruta nula, vacía o archivo inexistente")
        void rechazaRutaInvalida() {
            assertThatThrownBy(() -> adaptador.importarCandidatos((String) null))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("ruta del archivo CSV");

            assertThatThrownBy(() -> adaptador.importarCandidatos("   "))
                    .isInstanceOf(IllegalArgumentException.class);

            assertThatThrownBy(() -> adaptador.importarCandidatos("no-existe-archivo-12345.csv"))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("No se encontró el archivo CSV");
        }

        @Test
        @DisplayName("Rechaza InputStream nulo, archivo vacío o solo encabezado")
        void rechazaStreamVacioOSoloEncabezado() {
            assertThatThrownBy(() -> adaptador.importarCandidatos((InputStream) null))
                    .isInstanceOf(IllegalArgumentException.class);

            assertThatThrownBy(() -> adaptador.importarCandidatos(toStream("")))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("vacío");

            assertThatThrownBy(() -> adaptador.importarCandidatos(toStream(ENCABEZADO + "\n   \n")))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("no incluye candidatos");

            verify(candidatoDAO, never()).importarMasivo(anyList());
        }

        @Test
        @DisplayName("Rechaza encabezado o fila con cantidad incorrecta de columnas")
        void rechazaCantidadColumnasInvalida() {
            assertThatThrownBy(() -> adaptador.importarCandidatos(toStream("col1;col2;col3\n1;2;3")))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("Encabezado CSV inválido");

            String csvFilaCorta = ENCABEZADO + "\n1001;Solo;Tres\n";
            assertThatThrownBy(() -> adaptador.importarCandidatos(toStream(csvFilaCorta)))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("Error en línea 2");
        }

        @Test
        @DisplayName("Rechaza nroCandidato inválido, negativo o duplicado en el mismo CSV")
        void rechazaNroCandidatoInvalidoODuplicado() {
            String csvNoNumerico = ENCABEZADO + "\n"
                    + "ABC;Peralta;Julián;44112233;DNI;2002-05-14;H;Argentina;j@mail.com;Univ;False\n";
            assertThatThrownBy(() -> adaptador.importarCandidatos(toStream(csvNoNumerico)))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("Nro candidato");

            String csvCero = ENCABEZADO + "\n"
                    + "0;Peralta;Julián;44112233;DNI;2002-05-14;H;Argentina;j@mail.com;Univ;False\n";
            assertThatThrownBy(() -> adaptador.importarCandidatos(toStream(csvCero)))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("entero positivo");

            String csvDuplicado = ENCABEZADO + "\n"
                    + "2001;Peralta;Julián;44112233;DNI;2002-05-14;H;Argentina;j@mail.com;Univ;False\n"
                    + "2001;Otro;Nombre;44112234;DNI;2002-05-14;H;Argentina;o@mail.com;Univ;False\n";
            assertThatThrownBy(() -> adaptador.importarCandidatos(toStream(csvDuplicado)))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("duplicado");
        }

        @Test
        @DisplayName("Rechaza campos obligatorios vacíos, longitud excesiva, tipoDoc, fecha, género y eliminado inválidos")
        void rechazaCamposMalFormados() {
            String csvSinApellido = ENCABEZADO + "\n"
                    + "2001;;Julián;44112233;DNI;2002-05-14;H;Argentina;j@mail.com;Univ;False\n";
            assertThatThrownBy(() -> adaptador.importarCandidatos(toStream(csvSinApellido)))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("Apellido");

            String csvDocLargo = ENCABEZADO + "\n"
                    + "2001;Peralta;Julián;123456789012345678901;DNI;2002-05-14;H;Argentina;j@mail.com;Univ;False\n";
            assertThatThrownBy(() -> adaptador.importarCandidatos(toStream(csvDocLargo)))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("supera los 20 caracteres");

            String csvTipoDocInvalido = ENCABEZADO + "\n"
                    + "2001;Peralta;Julián;44112233;CUIT;2002-05-14;H;Argentina;j@mail.com;Univ;False\n";
            assertThatThrownBy(() -> adaptador.importarCandidatos(toStream(csvTipoDocInvalido)))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("Tipo documento");

            String csvFechaInvalida = ENCABEZADO + "\n"
                    + "2001;Peralta;Julián;44112233;DNI;14/05/2002;H;Argentina;j@mail.com;Univ;False\n";
            assertThatThrownBy(() -> adaptador.importarCandidatos(toStream(csvFechaInvalida)))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("Fecha de nacimiento");

            String csvGeneroInvalido = ENCABEZADO + "\n"
                    + "2001;Peralta;Julián;44112233;DNI;2002-05-14;X;Argentina;j@mail.com;Univ;False\n";
            assertThatThrownBy(() -> adaptador.importarCandidatos(toStream(csvGeneroInvalido)))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("Género");

            String csvEliminadoInvalido = ENCABEZADO + "\n"
                    + "2001;Peralta;Julián;44112233;DNI;2002-05-14;H;Argentina;j@mail.com;Univ;SI\n";
            assertThatThrownBy(() -> adaptador.importarCandidatos(toStream(csvEliminadoInvalido)))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("Eliminado");
        }
    }
}
