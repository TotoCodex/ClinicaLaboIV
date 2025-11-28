import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { supabase } from '../../supabaseClient';
import { Location } from '@angular/common';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-solicitar-turno',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './solicitar-turno.html',
  styleUrls: ['./solicitar-turno.css']
})
export class SolicitarTurnoComponent implements OnInit {

  // ------ Datos del usuario ------
  userType!: string;
  mail!: string;
  paciente!: string;

  // ------ Listas ------
  especialidades: string[] = [];
  especialistas: any[] = [];
  fechas: string[] = [];
  horariosDisponibles: string[] = [];

  // ------ Selecciones ------
  selectedEspecialidad = '';
  selectedEspecialista: any = null;
  selectedFecha = '';
  selectedHora = '';

  // ------ Fallback de imágenes ------
  imagenesNoDisponibles: { [key: string]: boolean } = {};
  imagenesEspecialistasNoDisponibles: { [key: string]: boolean } = {};

  constructor(private route: ActivatedRoute, private router: Router, private location: Location) {}

  async ngOnInit() {
    this.route.queryParams.subscribe(params => {
      this.userType = params['userType'];
      this.mail = params['mail'];

      if (this.userType === 'paciente') {
        this.paciente = this.mail;
      }
    });

    await this.cargarEspecialidades();
  }

  // ==========================================================
  // CARGAR ESPECIALIDADES
  // ==========================================================
  async cargarEspecialidades() {
    const { data, error } = await supabase.from('especialistas').select('especialidad');

    if (error) {
      console.error('Error cargando especialidades:', error);
      Swal.fire('Error', 'No se pudieron cargar las especialidades', 'error');
      return;
    }

    const lista: string[] = [];
    for (const row of data ?? []) {
      const esp = row.especialidad;
      if (!esp) continue;
      if (typeof esp === 'string') lista.push(...esp.split(',').map(x => x.trim()));
      else if (Array.isArray(esp)) lista.push(...esp.map(x => x.trim()));
    }
    this.especialidades = [...new Set(lista)];
  }

  // ==========================================================
  // IMÁGENES DE ESPECIALIDADES
  // ==========================================================
  getImagen(esp: string): string {
    let nombreArchivo = esp.toLowerCase()
                            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                            .replace(/\s+/g, '-');
    return `assets/${nombreArchivo}.png`;
  }

  onErrorImagen(esp: string) {
    this.imagenesNoDisponibles[esp] = true;
  }

  onErrorImagenEspecialista(id: string) {
    this.imagenesEspecialistasNoDisponibles[id] = true;
  }

  // ==========================================================
  // SELECCIONAR ESPECIALIDAD
  // ==========================================================
  seleccionarEspecialidad(esp: string) {
    this.selectedEspecialidad = esp;
    this.selectedEspecialista = null;
    this.selectedFecha = '';
    this.selectedHora = '';
    this.horariosDisponibles = [];
    this.cargarEspecialistas();
  }

  // ==========================================================
  // CARGAR ESPECIALISTAS POR ESPECIALIDAD
  // ==========================================================
  async cargarEspecialistas() {
    this.especialistas = [];
    this.fechas = [];
    this.horariosDisponibles = [];
    this.imagenesEspecialistasNoDisponibles = {};
    if (!this.selectedEspecialidad) return;

    const { data, error } = await supabase
      .from('especialistas')
      .select('*')
      .contains('especialidad', [this.selectedEspecialidad]);

    if (error) {
      console.error('Error cargando especialistas:', error);
      Swal.fire('Error', 'No se pudieron cargar los especialistas', 'error');
      return;
    }

    this.especialistas = (data ?? []).map((esp: any) => {
      let espArr: string[] = [];
      if (typeof esp.especialidad === 'string') espArr = esp.especialidad.split(',').map((x: string) => x.trim());
      else if (Array.isArray(esp.especialidad)) espArr = esp.especialidad.map((x: string) => x.trim());
      return { ...esp, especialidad: espArr };
    });
  }

  // ==========================================================
  // SELECCIONAR ESPECIALISTA
  // ==========================================================
  seleccionarEspecialista(e: any) {
    this.selectedEspecialista = e;
    this.fechas = [];
    this.horariosDisponibles = [];
    this.selectedFecha = '';
    this.selectedHora = '';
    this.cargarFechasDisponibles();
  }

  // ==========================================================
  // CARGAR FECHAS DISPONIBLES
  // ==========================================================
  async cargarFechasDisponibles() {
    if (!this.selectedEspecialista) return;

    const hoy = new Date();
    const hasta = new Date();
    hasta.setDate(hoy.getDate() + 14);

    const desdeStr = hoy.toISOString().split('T')[0];
    const hastaStr = hasta.toISOString().split('T')[0];

    const { data, error } = await supabase
      .from('especialista_agenda')
      .select('fecha')
      .eq('especialista_id', this.selectedEspecialista.id)
      .eq('especialidad', this.selectedEspecialidad)
      .eq('estado', 'libre')
      .gte('fecha', desdeStr)
      .lte('fecha', hastaStr)
      .order('fecha', { ascending: true });

    if (error) {
      console.error('Error cargando fechas:', error);
      Swal.fire('Error', 'No se pudieron cargar las fechas disponibles', 'error');
      return;
    }

    this.fechas = Array.from(new Set((data ?? []).map((r: any) => r.fecha.split('T')[0])));
  }

  // ==========================================================
  // SELECCIONAR FECHA
  // ==========================================================
  async seleccionarFecha(fecha: string) {
    this.selectedFecha = fecha.split('T')[0];
    this.selectedHora = '';
    this.horariosDisponibles = [];
    if (!this.selectedFecha) return;
    await this.fetchHorariosPorEspecialista();
  }

  // ==========================================================
  // CARGAR HORARIOS POR FECHA
  // ==========================================================
  private async fetchHorariosPorEspecialista() {
    const fechaNorm = this.selectedFecha.split('T')[0];

    const { data, error } = await supabase
      .from('especialista_agenda')
      .select('hora')
      .eq('especialista_id', this.selectedEspecialista.id)
      .eq('especialidad', this.selectedEspecialidad)
      .eq('fecha', fechaNorm)
      .eq('estado', 'libre')
      .order('hora', { ascending: true });

    if (error) {
      console.error('Error cargando horarios:', error);
      Swal.fire('Error', 'No se pudieron cargar los horarios', 'error');
      return;
    }

    this.horariosDisponibles = (data ?? []).map((h: any) => h.hora);
  }

  // ==========================================================
  // SELECCIONAR HORA
  // ==========================================================
  seleccionarHora(hora: string) {
    this.selectedHora = hora;
  }

  // ==========================================================
  // CONFIRMAR TURNO
  // ==========================================================
  async confirmarTurno() {
  if (!this.selectedEspecialidad || !this.selectedEspecialista || !this.selectedFecha || !this.selectedHora) {
    Swal.fire('Error', 'Complete todos los campos', 'warning');
    return;
  }

  if (this.userType === 'admin' && (!this.paciente || this.paciente.trim() === '')) {
    Swal.fire('Error', 'Debe ingresar el mail del paciente', 'warning');
    return;
  }

  // Inserto en turnos
  const { error: insertError } = await supabase.from('turnos').insert({
    especialidad: this.selectedEspecialidad,
    especialista: this.selectedEspecialista.mail,
    fecha: this.selectedFecha,
    hora: this.selectedHora,
    paciente: this.paciente,
    estado: 'pendiente'
  });

  if (insertError) {
    console.error('Error insertando turno:', insertError);
    Swal.fire('Error', 'No se pudo solicitar el turno', 'error');
    return;
  }

  // Actualizo agenda
  const { error: updateError } = await supabase
    .from('especialista_agenda')
    .update({ estado: 'ocupado', paciente: this.paciente })
    .eq('especialista_id', this.selectedEspecialista.id)
    .eq('fecha', this.selectedFecha)
    .eq('hora', this.selectedHora);

  if (updateError) console.error('Error actualizando agenda:', updateError);

  // Inserto en turnos_por_dia
  const { error: insertDiaError } = await supabase.from('turnos_por_dia').insert({
    fecha: this.selectedFecha,
    especialidad: this.selectedEspecialidad,
    paciente: this.paciente,
    fecha_actualizacion: new Date().toISOString()
  });

  if (insertDiaError) console.error('Error insertando en turnos_por_dia:', insertDiaError);

  // ===========================
  // INSERT / UPDATE en turnos_por_especialidad
  // ===========================
  try {
    const { data: existing, error: selectError } = await supabase
      .from('turnos_por_especialidad')
      .select('*')
      .eq('fecha', this.selectedFecha)
      .eq('especialidad', this.selectedEspecialidad)
      .single();

    if (selectError && selectError.code !== 'PGRST116') throw selectError; // PGRST116 = no row found

    if (existing) {
      // Actualizo cantidad
      const { error: updateEspError } = await supabase
        .from('turnos_por_especialidad')
        .update({ cantidad: existing.cantidad + 1 })
        .eq('id', existing.id);
      if (updateEspError) console.error('Error actualizando turnos_por_especialidad:', updateEspError);
    } else {
      // Inserto nuevo registro
      const { error: insertEspError } = await supabase
        .from('turnos_por_especialidad')
        .insert({
          fecha: this.selectedFecha,
          especialidad: this.selectedEspecialidad,
          cantidad: 1
        });
      if (insertEspError) console.error('Error insertando turnos_por_especialidad:', insertEspError);
    }
  } catch (err) {
    console.error('Error gestionando turnos_por_especialidad:', err);
  }

  await Swal.fire('Éxito', 'Turno solicitado correctamente', 'success');
  await this.fetchHorariosPorEspecialista();
}


  
  // ==========================================================
  // VOLVER AL COMPONENTE TURNOS
  // ==========================================================
  volverATurnos() {
    this.location.back();
  }
}
