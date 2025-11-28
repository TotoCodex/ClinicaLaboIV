import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'filtroPaciente',
  standalone: true,
})
export class FiltroPacientePipe implements PipeTransform {
  transform(turnos: any[], texto: string): any[] {
    if (!texto) return turnos;
    return turnos.filter(t =>
      t.paciente.toLowerCase().includes(texto.toLowerCase())
    );
  }
}
