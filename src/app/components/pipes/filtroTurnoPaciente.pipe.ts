import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'filtroTurnoPaciente',
  standalone: true
})
export class FiltroTurnoPacientePipe implements PipeTransform {
  transform(turnos: any[], filtroEspecialista: string = '', filtroEstado: string = '', mailPaciente: string | null = null): any[] {
    if (!turnos || !mailPaciente) return [];

    return turnos.filter(turno => {
      // Solo los turnos del paciente actual
      if (turno.paciente !== mailPaciente) return false;

      // Filtro por especialista (si existe)
      if (filtroEspecialista && !turno.especialista.toLowerCase().includes(filtroEspecialista.toLowerCase())) return false;

      // Filtro por estado (si existe)
      if (filtroEstado && turno.estado.toLowerCase() !== filtroEstado.toLowerCase()) return false;

      return true;
    });
  }
}