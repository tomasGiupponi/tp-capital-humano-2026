package com.grupo_3.tp_capital_humano.domain.model.entities;

import java.util.Objects;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.MapsId;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Representa la ponderación mínima requerida de una competencia para un determinado puesto.
 */
@Entity
@Table(name = "puesto_competencia")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PonderacionPuesto {
    @EmbeddedId
    @Builder.Default
    private PonderacionPuestoId id = new PonderacionPuestoId();

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("codigoPuesto")
    @JoinColumn(name = "codigo_puesto", nullable = false)
    private Puesto puesto;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("codigoCompetencia")
    @JoinColumn(name = "codigo_competencia", nullable = false)
    private Competencia competencia;

    @Column(name = "ponderacion_minima", nullable = false)
    private double ponderacionMinima;

    public double getPonderacion() {
        return this.ponderacionMinima;
    }

    /**
     * Coloca el valor recibido como parámetro a la ponderación mínima del puesto.
     * 
     * @param valor parámetro con valor númerico que debe estar comprendido entre 0
     *              y 10.
     */
    public void setPonderacion(double valor) {
        if (valor < 0.0 || valor > 10.0) {
            throw new IllegalArgumentException("La ponderacion mínima del puesto debe estar comprendida entre 0 y 10.");
        }

        this.ponderacionMinima = valor;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o)
            return true;
        if (!(o instanceof PonderacionPuesto that))
            return false;
        String thisPuesto = this.puesto != null ? this.puesto.getCodigo()
                : (this.id != null ? this.id.getCodigoPuesto() : null);
        String thisComp = this.competencia != null ? this.competencia.getCodigo()
                : (this.id != null ? this.id.getCodigoCompetencia() : null);
        String thatPuesto = that.puesto != null ? that.puesto.getCodigo()
                : (that.id != null ? that.id.getCodigoPuesto() : null);
        String thatComp = that.competencia != null ? that.competencia.getCodigo()
                : (that.id != null ? that.id.getCodigoCompetencia() : null);
        return thisPuesto != null && thisComp != null
                && Objects.equals(thisPuesto, thatPuesto)
                && Objects.equals(thisComp, thatComp);
    }

    @Override
    public int hashCode() {
        return getClass().hashCode();
    }
}
