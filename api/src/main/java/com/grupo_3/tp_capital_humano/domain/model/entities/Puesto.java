package com.grupo_3.tp_capital_humano.domain.model.entities;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

import com.grupo_3.tp_capital_humano.domain.patterns.audit.RegistroAuditoria;
import com.grupo_3.tp_capital_humano.domain.patterns.audit.SujetoAuditable;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Representa un puesto laboral dentro de una empresa que requiere un perfil de
 * competencias.
 */
@Entity
@Table(name = "puesto")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class Puesto extends SujetoAuditable {
    @Id
    @Column(name = "codigo", length = 20, nullable = false, updatable = false)
    private String codigo;

    @Column(name = "nombre", length = 100, nullable = false)
    private String nombre;

    @Column(name = "descripcion", columnDefinition = "TEXT")
    private String descripcion;

    @Column(name = "empresa", length = 100, nullable = false)
    private String empresa;

    @Builder.Default
    @Column(name = "activo", nullable = false)
    private boolean activo = true;

    @OneToMany(mappedBy = "puesto", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<PonderacionPuesto> ponderaciones = new ArrayList<>();

    /**
     * Devuelve las competencias asociadas al puesto a partir de sus ponderaciones.
     *
     * @return lista de competencias requeridas por el puesto.
     */
    public List<Competencia> getCompetencias() {
        if (this.ponderaciones == null) {
            return List.of();
        }
        return this.ponderaciones.stream()
                .map(PonderacionPuesto::getCompetencia)
                .filter(Objects::nonNull)
                .toList();
    }

    @Override
    protected String obtenerNombreEntidad() {
        return "PUESTO";
    }

    @Override
    protected String obtenerIdEntidad() {
        return this.codigo;
    }

    /**
     * Coloca el campo activo en false, registra este cambio en RegistroAuditoria
     * asignando el usuario que hizo el cambio y notifica a los observadores.
     * 
     * @param usuario nombre de usuario que generó la acción.
     */
    @Override
    public void darDeBaja(String usuario) {
        if (this.activo) {
            this.activo = false;
            RegistroAuditoria reg = construirRegistro(usuario, "BAJA_LOGICA");
            notificarObservadores(reg);
        }
    }

    /**
     * Sobrecarga que permite dar de baja pasando la instancia del consultor.
     * 
     * @param consultor consultor que generó la acción.
     */
    public void darDeBaja(Consultor consultor) {
        darDeBaja(consultor != null ? consultor.getNombreUsuario() : null);
    }

    /**
     * transforma codigo, nombre y empresa al formato correspondiente.
     * - codigo queda todo junto y en mayúsculas.
     * - nombre queda todo junto.
     * - empresa queda todo junto.
     */
    @PrePersist
    @PreUpdate
    private void normalizar() {
        if (this.codigo != null) {
            this.codigo = this.codigo.trim().toUpperCase();
        }
        if (this.nombre != null) {
            this.nombre = this.nombre.trim();
        }
        if (this.empresa != null) {
            this.empresa = this.empresa.trim();
        }
    }

    @Override
    public boolean equals(Object o) {
        if (this == o)
            return true;
        if (!(o instanceof Puesto that))
            return false;
        return codigo != null && Objects.equals(codigo, that.codigo);
    }

    @Override
    public int hashCode() {
        return getClass().hashCode();
    }
}
