import { Component, OnInit ,ViewChild, ElementRef} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { supabase } from '../../supabaseClient';
import * as XLSX from 'xlsx';
import Swal from 'sweetalert2';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Chart, ArcElement, Tooltip, Legend , Title} from 'chart.js';
import { SolicitarTurnoComponent } from '../solicitar-turno/solicitar-turno';
import { TurnosComponent } from '../turnos-component/turnos-component';


Chart.register(ArcElement, Tooltip, Legend, Title);


@Component({
  selector: 'app-inhouse-admin',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],       // <-- agregado],
  templateUrl: './inhouse-admin-component.html',
  styleUrls: ['./inhouse-admin-component.css'],
})
export class InhouseAdminComponent implements OnInit {

  seccionActiva: 'usuarios' | 'turnos' | 'turnosAdmin' | 'informes' = 'usuarios';
  activeTab: 'generar' | 'lista' = 'generar';
  @ViewChild('turnosCanvas') turnosCanvas!: ElementRef<HTMLCanvasElement>;

  turnosPorDiaChart: Chart | null = null;
  createUserForm!: FormGroup;
  usuarios: any[] = [];
  loading = false;


  userTypes = ['administrador', 'paciente', 'especialista'];
  especialidades = ['Cardiología','Dermatología','Pediatría','Oftalmología','Traumatología'];
  obrasSociales = ['OSDE', 'Galeno', 'Swiss Medical', 'Medifé', 'Omint', 'Medicus', 'Hospital Italiano', 'Sancor Salud', 'Federada Salud', 'IOMA', 'PAMI'];

  historial: any[] = [];
  mostrarPopupHistorial = false;
  pacienteSeleccionadoMail: string | null = null;

  constructor(private fb: FormBuilder, private router: Router) {}

  ngOnInit() {
    this.createUserForm = this.fb.group({
      userType: ['paciente', Validators.required],
      nombre: ['', Validators.required],
      apellido: ['', Validators.required],
      edad: ['', [Validators.required, Validators.min(1), Validators.max(120)]],
      dni: ['', [Validators.required, Validators.pattern(/^[0-9]+$/)]],
      mail: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      obraSocial: ['', Validators.required],
      imagen1: [null, Validators.required],
      imagen2: [null],
      especialidadesSeleccionadas: [[]],
      nuevaEspecialidad: ['']
    });

    this.fetchUsers();
  }

  toggleSeccion(sec: 'usuarios' | 'turnos' | 'turnosAdmin' | 'informes') {
    this.seccionActiva = sec;
  }

  toggleTab(tab: 'generar' | 'lista') {
    this.activeTab = tab;
  }

  get userTypeControl(): FormControl {
    return this.createUserForm.get('userType') as FormControl;
  }

  get userType(): string {
    return this.createUserForm.get('userType')?.value;
  }

  onFileSelected(event: any, field: 'imagen1' | 'imagen2') {
    const file = event.target.files[0];
    if (file) this.createUserForm.patchValue({ [field]: file });
  }

  async generarPdfTurnosPorDia(): Promise<void> {
   try {
    const { data, error } = await supabase
      .from('turnos')
      .select('fecha')
      .order('fecha', { ascending: true });

    if (error) throw error;
    if (!data || data.length === 0) {
      await Swal.fire('No hay datos de turnos por día');
      return;
    }

    // Contar turnos por fecha
    const cantidadesPorFecha: { [fecha: string]: number } = {};
    data.forEach((turno: any) => {
      const fecha = turno.fecha.split('T')[0];
      cantidadesPorFecha[fecha] = (cantidadesPorFecha[fecha] || 0) + 1;
    });

    // Preparar datos para la tabla
    const rows = Object.keys(cantidadesPorFecha).map(fecha => [
      fecha,
      cantidadesPorFecha[fecha]
    ]);

    // Crear PDF
    const doc = new jsPDF();
    doc.text('Turnos por Día', 10, 10);

    autoTable(doc, {
      head: [['Fecha', 'Cantidad de Turnos']],
      body: rows,
      startY: 20
    });

    doc.save('Turnos_por_Dia.pdf');

  } catch (err: any) {
    console.error(err);
    await Swal.fire('Error generando PDF: ' + err.message);
  }
}

  addEspecialidad() {
    const nueva = this.createUserForm.value.nuevaEspecialidad?.trim();
    const seleccionadas = this.createUserForm.value.especialidadesSeleccionadas || [];
    if (nueva && !this.especialidades.includes(nueva)) this.especialidades.push(nueva);
    if (nueva && !seleccionadas.includes(nueva)) seleccionadas.push(nueva);
    this.createUserForm.patchValue({ especialidadesSeleccionadas: seleccionadas, nuevaEspecialidad: '' });
  }

  toggleEspecialidadSeleccionada(esp: string) {
    const seleccionadas = this.createUserForm.value.especialidadesSeleccionadas || [];
    const index = seleccionadas.indexOf(esp);
    if (index >= 0) seleccionadas.splice(index, 1);
    else seleccionadas.push(esp);
    this.createUserForm.patchValue({ especialidadesSeleccionadas: seleccionadas });
  }

  async createUser() {
    if (this.createUserForm.invalid) {
      this.createUserForm.markAllAsTouched();
      await Swal.fire('⚠️ Complete todos los campos.');
      return;
    }

    const userType = this.userType;
    const payload: any = { ...this.createUserForm.value };
    delete payload.userType;
    delete payload.nuevaEspecialidad;

    if (userType === 'paciente') delete payload.especialidadesSeleccionadas;
    else if (userType === 'especialista') {
      delete payload.obraSocial;
      delete payload.imagen2;
      payload.especialidad = payload.especialidadesSeleccionadas;
      delete payload.especialidadesSeleccionadas;
    } else if (userType === 'administrador') {
      delete payload.especialidadesSeleccionadas;
      delete payload.obraSocial;
      delete payload.imagen2;
    }

    try {
      const { error } = await supabase.from(userType + 's').insert([payload]);
      if (error) throw error;
      await Swal.fire(`Usuario ${userType} creado correctamente!`);
      this.createUserForm.reset({ userType: 'paciente', especialidadesSeleccionadas: [] });
      this.fetchUsers();
    } catch (err: any) {
      console.error(err);
      await Swal.fire('Error al crear usuario: ' + err.message);
    }
  }

  async fetchUsers() {
    try {
      const { data: pacientes } = await supabase.from('pacientes').select('*');
      const { data: especialistas } = await supabase.from('especialistas').select('*');
      this.usuarios = [
        ...(pacientes || []).map(u => ({ ...u, tipo: 'paciente' })),
        ...(especialistas || []).map(u => ({ ...u, tipo: 'especialista' })),
      ];
    } catch (err) {
      console.error(err);
    }
  }

  async toggleAprobado(usuario: any) {
    if (usuario.tipo !== 'especialista') return;
    try {
      const { error } = await supabase.from('especialistas')
        .update({ aprobado: !usuario.aprobado })
        .eq('id', usuario.id);
      if (error) throw error;
      usuario.aprobado = !usuario.aprobado;
    } catch (err) {
      console.error(err);
      await Swal.fire('Error al cambiar estado');
    }
  }

  async verHistorialPaciente(mail: string) {
    this.pacienteSeleccionadoMail = mail;
    const { data, error } = await supabase
      .from('historial_clinico_historico')
      .select('fecha, datos')
      .eq('mail_paciente', mail)
      .order('fecha', { ascending: false });
    if (error) {
      console.error("Error cargando historial:", error);
      await Swal.fire("No se pudo cargar el historial.");
      return;
    }
    this.historial = data || [];
    this.mostrarPopupHistorial = true;
  }

  cerrarPopup() {
    this.mostrarPopupHistorial = false;
    this.historial = [];
    this.pacienteSeleccionadoMail = null;
  }

  async descargarExcel(mail: string) {
    try {
      const { data, error } = await supabase
        .from('historial_clinico_historico')
        .select('*')
        .eq('mail_paciente', mail)
        .order('fecha', { ascending: true });
      if (error) throw error;
      if (!data || data.length === 0) {
        await Swal.fire("No hay historial para descargar");
        return;
      }
      const worksheet = XLSX.utils.json_to_sheet(data);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Historial');
      XLSX.writeFile(workbook, `Historial_${mail}.xlsx`);
    } catch (err: any) {
      console.error(err);
      await Swal.fire("Error al generar Excel: " + err.message);
    }
  }

  // ========================
  // MÉTODOS INFORMES PDF
  // ========================
  private generarPDF(title: string, columns: string[], data: any[]) {
  const doc = new jsPDF();
  doc.text(title, 10, 10);

  autoTable(doc, {
    head: [columns],
    body: data.map((row: any) => columns.map(col => row[col])),
    startY: 20
  });

  doc.save(`${title}.pdf`);
}

  async descargarLogIngresos() {
  try {
    const { data, error } = await supabase.from('login_logs').select('*');
    if (error) throw error;
    if (!data || data.length === 0) return await Swal.fire('No hay registros');
    await this.generarPDF('Log de ingresos', ['mail','user_type','fecha'], data);
    return; // Asegura que esta rama también retorna
  } catch (err: any) {
    console.error(err);
    return await Swal.fire('Error generando PDF: ' + err.message);
  }
}

  async descargarTurnosPorEspecialidad(): Promise<void> {
  try {
    // Traemos todos los turnos con la especialidad
    const { data, error } = await supabase
      .from('turnos')
      .select('especialidad')
      .order('especialidad', { ascending: true });

    if (error) throw error;
    if (!data || data.length === 0) {
      await Swal.fire('No hay datos de turnos por especialidad');
      return;
    }

    // Contar cantidad de turnos por especialidad
    const cantidadesPorEspecialidad: { [especialidad: string]: number } = {};
    data.forEach((turno: any) => {
      const esp = turno.especialidad;
      cantidadesPorEspecialidad[esp] = (cantidadesPorEspecialidad[esp] || 0) + 1;
    });

    // Preparar datos para la tabla
    const rows = Object.keys(cantidadesPorEspecialidad).map(esp => [
      esp,
      cantidadesPorEspecialidad[esp]
    ]);

    // Crear PDF
    const doc = new jsPDF();
    doc.text('Turnos por Especialidad', 10, 10);

    autoTable(doc, {
      head: [['Especialidad', 'Cantidad de Turnos']],
      body: rows,
      startY: 20
    });

    doc.save('Turnos_por_Especialidad.pdf');

  } catch (err: any) {
    console.error(err);
    await Swal.fire('Error generando PDF: ' + err.message);
  }
}

  async descargarTurnosPorDia() {
    this.generarPdfTurnosPorDia();
  }

  async descargarTurnosPorMedico() {
    try {
      const { data, error } = await supabase.rpc('turnos_por_medico');
      if (error) throw error;
      this.generarPDF('Turnos por Médico', ['medico','cantidad'], data);
    } catch (err: any) {
      console.error(err);
      Swal.fire('Error generando PDF: ' + err.message);
    }
  }

 
async descargarTurnosFinalizadosPorMedico() {
  try {
    // Traemos los turnos finalizados
    const { data: turnos, error } = await supabase
      .from('turnos')
      .select('especialista')
      .eq('estado', 'realizado');

    if (error) {
      console.error('Error al obtener turnos finalizados:', error);
      return;
    }

    if (!turnos || turnos.length === 0) {
      console.warn('No hay turnos finalizados para generar el informe.');
      return;
    }

    // Contar turnos por médico en TypeScript
    const conteo: { [medico: string]: number } = {};
    turnos.forEach(t => {
      const m = t.especialista || 'Desconocido';
      conteo[m] = (conteo[m] || 0) + 1;
    });

    // Convertir a arreglo para PDF
    const rows = Object.keys(conteo).map(m => [m, conteo[m]]);

    // Generar PDF
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text('Turnos Finalizados por Médico', 14, 20);

    // Usar autoTable correctamente
    autoTable(doc, {
      head: [['Médico', 'Cantidad de Turnos Finalizados']],
      body: rows,
      startY: 30,
      theme: 'grid',
      headStyles: { fillColor: [124, 58, 237], textColor: 255 },
      styles: { fontSize: 12 }
    });

    doc.save('Turnos_Finalizados_Por_Medico.pdf');
    console.log('PDF generado correctamente.');
  } catch (err) {
    console.error('Error al generar PDF:', err);
  }
}
    ejecutarSolicitarTurno() {
    // Navega a 'solicitar-turno' pasando query params usertype=admin
    this.router.navigate(['/solicitar-turno'], { queryParams: { userType: 'admin' } });
    console.log('Navegando a Solicitar Turno con usertype=admin');
  }

  ejecutarTurnosAdmin() {
    // Navega a 'turnos' pasando query params usertype=admin
    this.router.navigate(['/turnos'], { queryParams: { userType: 'admin' } });
    console.log('Navegando a Turnos Admin con usertype=admin');
  }
}
