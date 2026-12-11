package com.grupo_3.tp_capital_humano.application.dto;

import java.util.ArrayList;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO genérico para respuestas paginadas de la API REST.
 *
 * @param <T> tipo de los elementos contenidos en la página.
 */
@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class PaginaDTO<T> {

    /** Elementos correspondientes a la página solicitada. */
    @Builder.Default
    private List<T> contenido = new ArrayList<>();

    /** Número de página actual (base 0). */
    private int pagina;

    /** Cantidad máxima de elementos por página. */
    private int tamanio;

    /** Cantidad total de elementos sin paginar. */
    private long totalElementos;

    /** Cantidad total de páginas disponibles. */
    private int totalPaginas;

    /**
     * Construye una página a partir de una lista completa de elementos en memoria.
     *
     * @param <T>       tipo de los elementos de la lista.
     * @param elementos lista completa de resultados (si es nula se trata como vacía).
     * @param pagina    número de página solicitada (base 0; valores negativos se normalizan a 0).
     * @param tamanio   cantidad de elementos por página (valores menores o iguales a 0 usan 10).
     * @return instancia de {@link PaginaDTO} con la porción correspondiente y metadatos de paginación.
     */
    public static <T> PaginaDTO<T> paginar(List<T> elementos, int pagina, int tamanio) {
        List<T> origen = (elementos == null) ? List.of() : elementos;
        int paginaNormalizada = Math.max(0, pagina);
        int tamanioNormalizado = (tamanio <= 0) ? 10 : tamanio;

        long totalElementos = origen.size();
        int totalPaginas = (totalElementos == 0)
                ? 0
                : (int) Math.ceil((double) totalElementos / tamanioNormalizado);

        long offset = (long) paginaNormalizada * tamanioNormalizado;
        int desde = (int) Math.min(offset, origen.size());
        int hasta = (int) Math.min((long) desde + tamanioNormalizado, origen.size());

        List<T> contenidoPagina = new ArrayList<>(origen.subList(desde, hasta));

        return PaginaDTO.<T>builder()
                .contenido(contenidoPagina)
                .pagina(paginaNormalizada)
                .tamanio(tamanioNormalizado)
                .totalElementos(totalElementos)
                .totalPaginas(totalPaginas)
                .build();
    }
}
