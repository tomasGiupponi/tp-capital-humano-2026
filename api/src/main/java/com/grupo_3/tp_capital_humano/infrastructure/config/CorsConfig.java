package com.grupo_3.tp_capital_humano.infrastructure.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Configuración global de CORS para permitir el consumo de la API REST desde
 * la aplicación frontend en Next.js durante el desarrollo y la ejecución local.
 */
@Configuration
public class CorsConfig implements WebMvcConfigurer {

    @Value("${app.cors.allowed-origins:http://localhost:3000,http://127.0.0.1:3000}")
    private String[] allowedOrigins;

    /**
     * Registra las reglas de acceso entre orígenes sobre todos los endpoints
     * expuestos bajo {@code /api/**}, incluyendo la exposición de la cabecera
     * {@code Content-Disposition} requerida para descargas binarias (Excel).
     *
     * @param registry registro de mapeos CORS de Spring MVC.
     */
    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins(allowedOrigins)
                .allowedMethods("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS")
                .allowedHeaders("*")
                .exposedHeaders("Content-Disposition")
                .allowCredentials(true)
                .maxAge(3600);
    }
}
