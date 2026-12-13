package com.grupo_3.tp_capital_humano.infrastructure.config;

import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.servers.Server;

/**
 * Configuración global de OpenAPI / Swagger para documentar y probar
 * interactivamente todos los endpoints REST del sistema desde {@code /swagger-ui.html}.
 */
@Configuration
public class OpenApiConfig {

    /**
     * Construye la especificación base OpenAPI 3 con los metadatos del sistema
     * de gestión de evaluaciones de perfiles de la consultora Capit@l Humano.
     *
     * @return instancia configurada de {@link OpenAPI}.
     */
    @Bean
    public OpenAPI capitalHumanoOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("Capit@l Humano — API REST (DESO 2026)")
                        .version("1.0.0")
                        .description("API REST del Trabajo Práctico de Desarrollo de Software 2026 (Grupo 3). "
                                + "Cubre autenticación dual (CU 01), importación de candidatos CSV (CU 06), "
                                + "gestión de puestos, competencias y factores (CU 08–09, 12–13, 16–17), "
                                + "banco de preguntas y opciones (CU 20–24, 29), evaluación de candidatos y "
                                + "exportación Excel (CU 25), wizard de cuestionario y vencimientos (CU 26, 32) "
                                + "y emisión de orden de mérito (CU 28).")
                        .contact(new Contact()
                                .name("Grupo 3 — UTN FRSF (DESO 2026)")))
                .servers(List.of(
                        new Server()
                                .url("http://localhost:8080")
                                .description("Servidor local de desarrollo")));
    }
}
