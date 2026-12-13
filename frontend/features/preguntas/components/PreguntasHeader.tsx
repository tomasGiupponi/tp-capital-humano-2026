import React from "react";
import { PageHeader } from "@/components/ui/PageHeader";

interface PreguntasHeaderProps {
    titulo: string;
    subtitulo?: string;
    acciones?: React.ReactNode;
}

export function PreguntasHeader({
    titulo,
    subtitulo,
    acciones,
}: PreguntasHeaderProps) {
    return (
        <div className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
            <PageHeader
                titulo={titulo}
                subtitulo={subtitulo}
                acciones={acciones}
            />
        </div>
    );
}
