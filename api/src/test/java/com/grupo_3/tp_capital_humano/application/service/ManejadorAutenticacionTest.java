package com.grupo_3.tp_capital_humano.application.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.grupo_3.tp_capital_humano.application.dto.CredencialesLoginDTO;
import com.grupo_3.tp_capital_humano.application.dto.ResultadoLoginDTO;
import com.grupo_3.tp_capital_humano.application.ports.in.EstrategiaAutenticacion;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.EvaluacionDAO;
import com.grupo_3.tp_capital_humano.domain.model.entities.Candidato;
import com.grupo_3.tp_capital_humano.domain.model.entities.Consultor;
import com.grupo_3.tp_capital_humano.domain.model.entities.Cuestionario;
import com.grupo_3.tp_capital_humano.domain.model.enums.NombreEstadoCuestionario;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoAcceso;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoDocumento;
import com.grupo_3.tp_capital_humano.infrastructure.adapters.out.external.AdaptadorLDAP;
import com.grupo_3.tp_capital_humano.infrastructure.adapters.out.external.AutenticacionCandidatoClave;
import com.grupo_3.tp_capital_humano.infrastructure.adapters.out.external.AutenticacionConsultorLDAP;
import com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories.ConsultorJpaRepository;

/**
 * Suite de pruebas unitarias con JUnit 5 y Mockito para el flujo completo de
 * autenticación dual (CU 01): {@link ManejadorAutenticacion},
 * {@link AutenticacionConsultorLDAP}, {@link AdaptadorLDAP} y
 * {@link AutenticacionCandidatoClave}.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("CU 01 - Autenticación Dual (Strategy + Adapter LDAP) - Tests Unitarios")
class ManejadorAutenticacionTest {

    @Mock
    private ConsultorJpaRepository consultorRepository;

    @Mock
    private EvaluacionDAO evaluacionDAO;

    private AdaptadorLDAP adaptadorLDAP;
    private AutenticacionConsultorLDAP estrategiaConsultor;
    private AutenticacionCandidatoClave estrategiaCandidato;
    private ManejadorAutenticacion manejador;

    @BeforeEach
    void setUp() {
        adaptadorLDAP = new AdaptadorLDAP(consultorRepository);
        estrategiaConsultor = new AutenticacionConsultorLDAP(adaptadorLDAP);
        estrategiaCandidato = new AutenticacionCandidatoClave(evaluacionDAO);
        manejador = new ManejadorAutenticacion(estrategiaConsultor, estrategiaCandidato);
    }

    @Nested
    @DisplayName("Autenticación de Consultor vía LDAP")
    class ConsultorLDAPTests {

        @Test
        @DisplayName("Autentica correctamente a un consultor registrado comparando usuario en mayúsculas")
        void autenticarConsultorValido() {
            UUID consultorId = UUID.randomUUID();
            Consultor consultor = Consultor.builder()
                    .id(consultorId)
                    .nombreUsuario("admin")
                    .password("admin123")
                    .build();

            when(consultorRepository.findByNombreUsuarioIgnoreCase("ADMIN"))
                    .thenReturn(Optional.of(consultor));

            CredencialesLoginDTO credenciales = CredencialesLoginDTO.builder()
                    .tipoAcceso(TipoAcceso.CONSULTOR)
                    .usuario("  admin ")
                    .password("admin123")
                    .build();

            ResultadoLoginDTO resultado = manejador.autenticar(credenciales);

            assertThat(resultado.isAutenticado()).isTrue();
            assertThat(resultado.getTipoAcceso()).isEqualTo(TipoAcceso.CONSULTOR);
            assertThat(resultado.getConsultorId()).isEqualTo(consultorId);
            assertThat(resultado.getNombreUsuario()).isEqualTo("ADMIN");
        }

        @Test
        @DisplayName("Rechaza consultor con contraseña errónea, usuario inexistente o longitudes fuera de límite")
        void rechazarConsultorInvalido() {
            Consultor consultor = Consultor.builder()
                    .id(UUID.randomUUID())
                    .nombreUsuario("admin")
                    .password("admin123")
                    .build();

            when(consultorRepository.findByNombreUsuarioIgnoreCase("ADMIN"))
                    .thenReturn(Optional.of(consultor));

            ResultadoLoginDTO passErronea = manejador.autenticar(CredencialesLoginDTO.builder()
                    .tipoAcceso(TipoAcceso.CONSULTOR)
                    .usuario("ADMIN")
                    .password("incorrecta")
                    .build());
            assertThat(passErronea.isAutenticado()).isFalse();

            ResultadoLoginDTO muyLargo = manejador.autenticar(CredencialesLoginDTO.builder()
                    .tipoAcceso(TipoAcceso.CONSULTOR)
                    .usuario("USUARIO_DEMASIADO_LARGO")
                    .password("admin123")
                    .build());
            assertThat(muyLargo.isAutenticado()).isFalse();

            assertThat(estrategiaConsultor.autenticar(null).isAutenticado()).isFalse();
            assertThat(estrategiaConsultor.autenticar(CredencialesLoginDTO.builder()
                    .tipoAcceso(TipoAcceso.CONSULTOR).usuario(null).password("1234").build()).isAutenticado()).isFalse();
            assertThat(adaptadorLDAP.validarCredenciales(null, "1234")).isFalse();
            assertThat(adaptadorLDAP.validarCredenciales("ADMIN", null)).isFalse();
            assertThat(adaptadorLDAP.validarCredenciales("   ", "1234")).isFalse();
            assertThat(adaptadorLDAP.validarCredenciales("ADMIN", "   ")).isFalse();
            assertThat(adaptadorLDAP.validarCredenciales("ADMIN", "123456789012345678901")).isFalse();
        }
    }

    @Nested
    @DisplayName("Autenticación de Candidato vía clave y documento")
    class CandidatoClaveTests {

        @Test
        @DisplayName("Autentica candidato con cuestionario ACTIVO o EN_PROCESO y documento coincidente")
        void autenticarCandidatoValido() {
            UUID cuestionarioId = UUID.randomUUID();
            Candidato candidato = Candidato.builder()
                    .nroCandidato(1006)
                    .tipoDocumento(TipoDocumento.DNI)
                    .nroDocumento("44555666")
                    .eliminado(false)
                    .build();
            Cuestionario cuestionario = Cuestionario.builder()
                    .id(cuestionarioId)
                    .clave("ACTIVO01")
                    .nombreEstado(NombreEstadoCuestionario.ACTIVO)
                    .candidato(candidato)
                    .build();

            when(evaluacionDAO.obtenerCuestionarioPorClave("ACTIVO01"))
                    .thenReturn(Optional.of(cuestionario));

            ResultadoLoginDTO resultado = manejador.autenticar(CredencialesLoginDTO.builder()
                    .tipoAcceso(TipoAcceso.CANDIDATO)
                    .tipoDocumento(TipoDocumento.DNI)
                    .nroDocumento("44555666")
                    .clave("activo01")
                    .build());

            assertThat(resultado.isAutenticado()).isTrue();
            assertThat(resultado.getTipoAcceso()).isEqualTo(TipoAcceso.CANDIDATO);
            assertThat(resultado.getCuestionarioId()).isEqualTo(cuestionarioId);
            assertThat(resultado.getClaveCuestionario()).isEqualTo("ACTIVO01");

            Cuestionario enProceso = Cuestionario.builder()
                    .id(UUID.randomUUID())
                    .clave("PROCES01")
                    .nombreEstado(NombreEstadoCuestionario.EN_PROCESO)
                    .candidato(candidato)
                    .build();
            when(evaluacionDAO.obtenerCuestionarioPorClave("PROCES01")).thenReturn(Optional.of(enProceso));

            ResultadoLoginDTO resProceso = manejador.autenticar(CredencialesLoginDTO.builder()
                    .tipoAcceso(TipoAcceso.CANDIDATO)
                    .tipoDocumento(TipoDocumento.DNI)
                    .nroDocumento("44555666")
                    .clave("PROCES01")
                    .build());
            assertThat(resProceso.isAutenticado()).isTrue();
        }

        @Test
        @DisplayName("Rechaza candidato si cuestionario está COMPLETO, documento no coincide o faltan datos")
        void rechazarCandidatoInvalido() {
            Candidato candidato = Candidato.builder()
                    .nroCandidato(1001)
                    .tipoDocumento(TipoDocumento.DNI)
                    .nroDocumento("44761951")
                    .eliminado(false)
                    .build();
            Cuestionario completo = Cuestionario.builder()
                    .id(UUID.randomUUID())
                    .clave("COMPLE01")
                    .nombreEstado(NombreEstadoCuestionario.COMPLETO)
                    .candidato(candidato)
                    .build();
            Cuestionario activo = Cuestionario.builder()
                    .id(UUID.randomUUID())
                    .clave("ACTIVO01")
                    .nombreEstado(NombreEstadoCuestionario.ACTIVO)
                    .candidato(candidato)
                    .build();

            when(evaluacionDAO.obtenerCuestionarioPorClave("COMPLE01")).thenReturn(Optional.of(completo));
            when(evaluacionDAO.obtenerCuestionarioPorClave("ACTIVO01")).thenReturn(Optional.of(activo));

            ResultadoLoginDTO estadoCompleto = manejador.autenticar(CredencialesLoginDTO.builder()
                    .tipoAcceso(TipoAcceso.CANDIDATO)
                    .tipoDocumento(TipoDocumento.DNI)
                    .nroDocumento("44761951")
                    .clave("COMPLE01")
                    .build());
            assertThat(estadoCompleto.isAutenticado()).isFalse();

            ResultadoLoginDTO docErroneo = manejador.autenticar(CredencialesLoginDTO.builder()
                    .tipoAcceso(TipoAcceso.CANDIDATO)
                    .tipoDocumento(TipoDocumento.DNI)
                    .nroDocumento("99999999")
                    .clave("ACTIVO01")
                    .build());
            assertThat(docErroneo.isAutenticado()).isFalse();

            ResultadoLoginDTO datosIncompletos = estrategiaCandidato.autenticar(CredencialesLoginDTO.builder()
                    .tipoAcceso(TipoAcceso.CANDIDATO)
                    .tipoDocumento(null)
                    .nroDocumento("")
                    .clave("")
                    .build());
            assertThat(datosIncompletos.isAutenticado()).isFalse();

            assertThat(estrategiaCandidato.autenticar(null).isAutenticado()).isFalse();
            assertThat(estrategiaCandidato.autenticar(CredencialesLoginDTO.builder()
                    .tipoAcceso(TipoAcceso.CANDIDATO).tipoDocumento(TipoDocumento.DNI)
                    .nroDocumento(null).clave("ACTIVO01").build()).isAutenticado()).isFalse();
            assertThat(estrategiaCandidato.autenticar(CredencialesLoginDTO.builder()
                    .tipoAcceso(TipoAcceso.CANDIDATO).tipoDocumento(TipoDocumento.DNI)
                    .nroDocumento("   ").clave("ACTIVO01").build()).isAutenticado()).isFalse();
            assertThat(estrategiaCandidato.autenticar(CredencialesLoginDTO.builder()
                    .tipoAcceso(TipoAcceso.CANDIDATO).tipoDocumento(TipoDocumento.DNI)
                    .nroDocumento("44761951").clave(null).build()).isAutenticado()).isFalse();
            assertThat(estrategiaCandidato.autenticar(CredencialesLoginDTO.builder()
                    .tipoAcceso(TipoAcceso.CANDIDATO).tipoDocumento(TipoDocumento.DNI)
                    .nroDocumento("44761951").clave("   ").build()).isAutenticado()).isFalse();

            Cuestionario sinCandidato = Cuestionario.builder()
                    .id(UUID.randomUUID())
                    .clave("SINCAN01")
                    .nombreEstado(NombreEstadoCuestionario.ACTIVO)
                    .candidato(null)
                    .build();
            when(evaluacionDAO.obtenerCuestionarioPorClave("SINCAN01")).thenReturn(Optional.of(sinCandidato));
            assertThat(estrategiaCandidato.autenticar(CredencialesLoginDTO.builder()
                    .tipoAcceso(TipoAcceso.CANDIDATO).tipoDocumento(TipoDocumento.DNI)
                    .nroDocumento("44761951").clave("SINCAN01").build()).isAutenticado()).isFalse();
        }
    }

    @Nested
    @DisplayName("Comportamiento del contexto ManejadorAutenticacion")
    class ContextoStrategyTests {

        @Test
        @DisplayName("Permite seleccionar estrategia manualmente y la limpia al finalizar")
        void seleccionarEstrategiaManualmente() {
            EstrategiaAutenticacion estrategiaCustom = mock(EstrategiaAutenticacion.class);
            CredencialesLoginDTO creds = CredencialesLoginDTO.builder()
                    .tipoAcceso(TipoAcceso.CONSULTOR)
                    .usuario("CUSTOM")
                    .build();
            ResultadoLoginDTO esperado = ResultadoLoginDTO.builder().autenticado(true).build();

            when(estrategiaCustom.autenticar(creds)).thenReturn(esperado);

            manejador.seleccionarEstrategia(estrategiaCustom);
            ResultadoLoginDTO obtenido = manejador.autenticar(creds);

            assertThat(obtenido).isSameAs(esperado);
            verify(estrategiaCustom).autenticar(creds);

            manejador.seleccionarEstrategia(null);
            assertThatThrownBy(() -> manejador.autenticar(null))
                    .isInstanceOf(IllegalArgumentException.class);
            assertThatThrownBy(() -> manejador.autenticar(new CredencialesLoginDTO()))
                    .isInstanceOf(IllegalArgumentException.class);
        }
    }
}
