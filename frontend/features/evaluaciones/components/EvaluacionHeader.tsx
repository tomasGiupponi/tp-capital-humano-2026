import React from "react";
import { PageHeader } from "@/components/ui/PageHeader";

interface EvaluacionHeaderProps {
    titulo: string;
    subtitulo?: string;
    mostrarUsuario?: boolean;
}

export function EvaluacionHeader({
    titulo,
    subtitulo,
}: EvaluacionHeaderProps) {
    return (
        <div className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
            <PageHeader titulo={titulo} subtitulo={subtitulo} />
        </div>
    );
}
