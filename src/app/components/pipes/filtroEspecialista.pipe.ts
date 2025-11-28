import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'filtroEspecialidad',
  standalone: true,
})
export class FiltroEspecialidadPipe implements PipeTransform {
  transform(turnos: any[], texto: string): any[] {
    if (!texto) return turnos;
    return turnos.filter(t =>
      t.especialidad.toLowerCase().includes(texto.toLowerCase())
    );
  }
}
