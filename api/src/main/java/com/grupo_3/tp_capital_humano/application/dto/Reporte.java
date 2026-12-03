package com.grupo_3.tp_capital_humano.application.dto;

import java.time.LocalDateTime;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public abstract class Reporte {
    private LocalDateTime fechaEmision;
}
