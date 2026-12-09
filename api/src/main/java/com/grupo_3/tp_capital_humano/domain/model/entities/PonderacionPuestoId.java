package com.grupo_3.tp_capital_humano.domain.model.entities;

import java.io.Serializable;

import jakarta.persistence.Embeddable;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Clave primaria compuesta de {@link PonderacionPuesto}, mapeada a la tabla {@code puesto_competencia}.
 */
@Embeddable
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode
public class PonderacionPuestoId implements Serializable {

    private String codigoPuesto;

    private String codigoCompetencia;
}
