import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { supabase } from '../../supabaseClient';
import { FiltroPacientePipe } from '../pipes/filtroPaciente.pipe';
import { FiltroEspecialidadPipe } from '../pipes/filtroEspecialista.pipe';
import { MiPerfil } from '../mi-perfil/mi-perfil';
import { FiltroTurnoPacientePipe } from '../pipes/filtroTurnoPaciente.pipe';
import { SolicitarTurnoComponent } from '../solicitar-turno/solicitar-turno';

import { HighlightAdminDirective } from '../directives/highlight-admin.directive';
import { HighlightEspecialistaDirective } from '../directives/highlight-especialista.directive';
import { HighlightPacienteDirective } from '../directives/highlight-paciente.directive';
import Swal from 'sweetalert2';
import {
  trigger,
  state,
  style,
  transition,
  animate
} from '@angular/animations';

@Component({
  selector: 'app-turnos-component',
  standalone: true,
  imports: [
    CommonModule, FormsModule, ReactiveFormsModule,
    FiltroEspecialidadPipe, FiltroPacientePipe, FiltroTurnoPacientePipe,
    MiPerfil, SolicitarTurnoComponent , HighlightAdminDirective,
    HighlightEspecialistaDirective,
    HighlightPacienteDirective
  ],
  templateUrl: './turnos-component.html',
  styleUrls: ['./turnos-component.css'],
  animations: [
    trigger('slideFade', [
      state('in', style({ opacity: 1, transform: 'translateX(0)' })),
      transition(':enter', [
        style({ opacity: 0, transform: 'translateX(-50px)' }),
        animate('300ms ease-out')
      ]),
      transition(':leave', [
        animate('300ms ease-in', style({ opacity: 0, transform: 'translateX(50px)' }))
      ])
    ]),
    trigger('fadeZoom', [
      state('in', style({ opacity: 1, transform: 'scale(1)' })),
      transition(':enter', [
        style({ opacity: 0, transform: 'scale(0.8)' }),
        animate('400ms ease-out')
      ]),
      transition(':leave', [
        animate('400ms ease-in', style({ opacity: 0, transform: 'scale(0.8)' }))
      ])
    ])
  ]
})
export class TurnosComponent implements OnInit, OnDestroy {

  userType: string | null = null;
  mail: string | null = null;
  turnos: any[] = [];
  loading = false;
  verMisTurnos = false;
  encuestaVisible: boolean = false;
  encuestaData: any = null;
  seccionActiva: 'perfil' | 'solicitarTurno' | null = null;

  filtroEspecialidad = '';
  filtroPaciente = '';
  filtroTurnoPaciente = '';

  historiaModalVisible = false;
  selectedTurno: any = null;
  historiaForm!: FormGroup;

  listaPacientesVisible = false;
  pacientesAtendidos: string[] = [];

  historialCompletoVisible = false;
  historialCompleto: any[] = [];
  historialPacienteSeleccionado: string = '';

  constructor(private router: Router, private route: ActivatedRoute, private fb: FormBuilder) {}

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      this.userType = params['userType'] || null;
      this.mail = params['mail'] || null;
    });

    this.historiaForm = this.fb.group({
      altura: [''],
      peso: [''],
      temperatura: [''],
      presion: [''],
      dato1_clave: [''],
      dato1_valor: [''],
      dato2_clave: [''],
      dato2_valor: [''],
      dato3_clave: [''],
      dato3_valor: ['']
    });
  }

  ngOnDestroy() {}

  solicitarTurno() {
    this.seccionActiva = 'solicitarTurno';
    this.router.navigate(['/solicitar-turno'], { queryParams: { userType: this.userType, mail: this.mail } });
  }

  irMiPerfil() {
    this.seccionActiva = 'perfil';
    this.router.navigate(['/mi-perfil'], { queryParams: { userType: this.userType, mail: this.mail } });
  }

  async verEncuesta(turno: any) {
    try {
      const { data, error } = await supabase
        .from('turnos')
        .select('encuesta')
        .eq('id', turno.id)
        .single();

      if (error) throw error;

      this.encuestaData = data?.encuesta || "No hay encuesta cargada.";
      this.encuestaVisible = true;

    } catch (err: any) {
      console.error("Error al traer encuesta:", err.message);
      Swal.fire("Error al traer encuesta: " + err.message);
    }
  }

  async mostrarMisTurnos() {
    this.verMisTurnos = true;
    this.loading = true;

    let query = supabase.from('turnos').select('*');
    if (this.userType === 'paciente') query = query.eq('paciente', this.mail);
    else if (this.userType === 'especialista') query = query.eq('especialista', this.mail);

    const { data, error } = await query;
    if (error) Swal.fire('Error al cargar turnos', error.message, 'error');
    else this.turnos = data || [];

    this.loading = false;
  }

  // ============================ ACCIONES CON SWEETALERT ============================

  async cancelarTurno(turno: any) {
    const { value: motivo } = await Swal.fire({
      title: 'Cancelar turno',
      input: 'text',
      inputLabel: 'Motivo de cancelación',
      inputPlaceholder: 'Ingrese motivo',
      showCancelButton: true
    });
    if (!motivo) return;

    await supabase.from('turnos').update({ estado: 'cancelado', comentario_cancelacion: motivo }).eq('id', turno.id);
    turno.estado = 'cancelado';
    Swal.fire('Turno cancelado', 'El turno ha sido cancelado correctamente', 'success');
  }

  async completarEncuesta(turno: any) {
    const { value: comentario } = await Swal.fire({
      title: 'Completar encuesta',
      input: 'textarea',
      inputLabel: 'Ingrese su reseña',
      showCancelButton: true
    });
    if (!comentario) return;

    await supabase.from('turnos').update({ encuesta: comentario }).eq('id', turno.id);
    turno.encuesta = comentario;
    Swal.fire('Encuesta completada', 'Su reseña fue guardada', 'success');
  }

  async calificarAtencion(turno: any) {
    const { value: calificacion } = await Swal.fire({
      title: 'Calificar atención',
      input: 'text',
      inputLabel: 'Califique la atención del especialista',
      showCancelButton: true
    });
    if (!calificacion) return;

    await supabase.from('turnos').update({ calificacion }).eq('id', turno.id);
    turno.calificacion = calificacion;
    Swal.fire('Calificación guardada', 'Su calificación fue registrada', 'success');
  }

  async logout() {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      localStorage.removeItem("user_email");
      localStorage.removeItem("user_id");
      localStorage.removeItem("user_tipo");

      window.location.href = "/login";
    } catch (err: any) {
      Swal.fire('Error', 'No se pudo cerrar sesión: ' + err.message, 'error');
    }
  }

  async verReview(turno: any) {
    Swal.fire('Reseña', turno.resena || 'No hay reseña', 'info');
  }

  async aceptarTurno(turno: any) {
    await supabase.from('turnos').update({ estado: 'aceptado' }).eq('id', turno.id);
    turno.estado = 'aceptado';
    Swal.fire('Turno aceptado', '', 'success');
  }

  async rechazarTurno(turno: any) {
    const { value: motivo } = await Swal.fire({
      title: 'Rechazar turno',
      input: 'text',
      inputLabel: 'Motivo del rechazo',
      showCancelButton: true
    });
    if (!motivo) return;

    await supabase.from('turnos').update({ estado: 'rechazado', comentario_rechazo: motivo }).eq('id', turno.id);
    turno.estado = 'rechazado';
    Swal.fire('Turno rechazado', '', 'success');
  }

  async cancelarTurnoEspecialista(turno: any) {
    const { value: motivo } = await Swal.fire({
      title: 'Cancelar turno',
      input: 'text',
      inputLabel: 'Motivo de cancelación del turno',
      showCancelButton: true
    });
    if (!motivo) return;

    await supabase.from('turnos').update({ estado: 'cancelado', comentario_cancelacion: motivo }).eq('id', turno.id);
    turno.estado = 'cancelado';
    Swal.fire('Turno cancelado', '', 'success');
  }

  async finalizarTurno(turno: any) {
  const { value: reseña } = await Swal.fire({
    title: 'Finalizar turno',
    input: 'textarea',
    inputLabel: 'Diagnóstico / reseña final',
    showCancelButton: true
  });
  if (!reseña) return;

  // 1️⃣ Actualizar turno
  const { error: updateError } = await supabase
    .from('turnos')
    .update({ estado: 'realizado', resena: reseña })
    .eq('id', turno.id);

  if (updateError) {
    Swal.fire('Error', 'No se pudo finalizar el turno', 'error');
    return;
  }

  // Actualizamos el objeto local para UI
  turno.estado = 'realizado';
  turno.resena = reseña;

  // 2️⃣ Insertar o actualizar la tabla turnos_finalizados_por_medico
  const { data: existing, error: selectError } = await supabase
    .from('turnos_finalizados_por_medico')
    .select('*')
    .eq('medico', turno.medico)
    .single(); // solo un registro por médico

  if (selectError && selectError.code !== 'PGRST116') { // PGRST116 = no encontrado
    console.error('Error consultando turnos finalizados por médico', selectError);
  }

  if (existing) {
    // Si ya existe, incrementamos la cantidad
    await supabase
      .from('turnos_finalizados_por_medico')
      .update({ cantidad: existing.cantidad + 1, fecha_calculo: new Date() })
      .eq('medico', turno.medico);
  } else {
    // Si no existe, insertamos
    await supabase
      .from('turnos_finalizados_por_medico')
      .insert({ medico: turno.medico, cantidad: 1, fecha_calculo: new Date() });
  }

  Swal.fire('Turno finalizado', 'Reseña guardada y registro actualizado', 'success');
}


  // ============================ HISTORIA CLÍNICA ============================

  async abrirHistoriaClinica(turno: any) {
    this.selectedTurno = turno;

    const { data } = await supabase
      .from('historia_clinica')
      .select('*')
      .eq('mail_paciente', turno.paciente)
      .single();

    if (data) this.historiaForm.patchValue(data);
    else this.historiaForm.reset();

    this.historiaModalVisible = true;
  }

  async guardarHistoriaClinica() {
    if (!this.selectedTurno) return;
    const valores = this.historiaForm.value;
    const mailPaciente = this.selectedTurno.paciente;

    const { data: historiaExistente, error: errorExistente } = await supabase
      .from('historia_clinica')
      .select('*')
      .eq('mail_paciente', mailPaciente)
      .single();

    if (errorExistente && errorExistente.code !== 'PGRST116') {
      Swal.fire('Error', 'Error verificando historia clínica', 'error');
      return;
    }

    if (historiaExistente) {
      const { error: updateError } = await supabase
        .from('historia_clinica')
        .update({ ...valores, updated_at: new Date() })
        .eq('mail_paciente', mailPaciente);

      if (updateError) {
        Swal.fire('Error', 'Error actualizando historia clínica', 'error');
        return;
      }

    } else {
      const { error: insertError } = await supabase
        .from('historia_clinica')
        .insert({ turno_id: this.selectedTurno.id, mail_paciente: mailPaciente, ...valores });

      if (insertError) {
        Swal.fire('Error', 'Error guardando historia clínica', 'error');
        return;
      }
    }

    const texto = Object.entries(valores).map(([k, v]) => `${k}: ${v}`).join(', ');
    await supabase.from('historial_clinico_historico').insert({ mail_paciente: mailPaciente, datos: texto });

    Swal.fire('¡Éxito!', 'Historia clínica guardada con éxito', 'success');
    this.historiaModalVisible = false;
  }

  async abrirListaPacientes() {
    const { data } = await supabase
      .from('turnos')
      .select('paciente')
      .eq('especialista', this.mail)
      .eq('estado', 'realizado');

    this.pacientesAtendidos = [...new Set(data?.map(t => t.paciente))];
    this.listaPacientesVisible = true;
  }

  async abrirHistorialCompleto(mail: string) {
    this.historialPacienteSeleccionado = mail;

    const { data } = await supabase
      .from('historial_clinico_historico')
      .select('*')
      .eq('mail_paciente', mail);

    this.historialCompleto = data || [];
    this.historialCompletoVisible = true;
  }
}
