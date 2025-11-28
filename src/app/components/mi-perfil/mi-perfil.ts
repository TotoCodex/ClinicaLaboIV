import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { supabase } from '../../supabaseClient';
import jsPDF from 'jspdf';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-mi-perfil',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './mi-perfil.html',
  styleUrls: ['./mi-perfil.css']
})
export class MiPerfil implements OnInit {

  userType: string | null = null;
  mail: string | null = null;
  user: any = null;
  historial: any[] = [];
  historialCargado = false;

  especialidad: any[] = [];
  selectedEspecialidad: string = "";
  dayOfWeek: string = "";
  startTime: string = "";
  endTime: string = "";

  especialista_id: number | null = null;

  constructor(private route: ActivatedRoute) {}

  ngOnInit() {
    this.route.queryParamMap.subscribe(params => {
      this.userType = params.get('userType');
      this.mail = params.get('mail');

      console.log("📌 userType:", this.userType);
      console.log("📩 mail:", this.mail);

      if (this.userType && this.mail) {
        this.cargarPerfil();
      } else {
        console.error("❌ Falta userType o mail para cargar perfil");
        Swal.fire("Error: Falta userType o mail para cargar perfil");
      }
    });
  }

  async cargarPerfil() {
    try {
      if (this.userType === "especialista") {
        const { data, error } = await supabase
          .from("especialistas")
          .select("id, nombre, apellido, mail, imagen1, especialidad")
          .eq("mail", this.mail)
          .single();

        if (error || !data) throw error;

        this.user = data;
        this.especialista_id = data.id;

        if (Array.isArray(data.especialidad)) {
          this.especialidad = data.especialidad.map((e: string) => ({ especialidad: e }));
        } else if (typeof data.especialidad === "string") {
          this.especialidad = data.especialidad.split(",").map((e: string) => ({ especialidad: e.trim() }));
        }

      } else if (this.userType === "paciente") {
        const { data, error } = await supabase
          .from("pacientes")
          .select("nombre, apellido, mail, imagen1")
          .eq("mail", this.mail)
          .single();

        if (error || !data) throw error;

        this.user = data;

      } else {
        throw new Error("Tipo de usuario inválido");
      }
    } catch (err: any) {
      console.error(err);
      Swal.fire("Error cargando perfil: " + err.message);
    }
  }

  async traerHistorial() {
    if (!this.mail) {
      Swal.fire("No se pudo obtener el mail del paciente.");
      return;
    }

    try {
      const { data, error } = await supabase
        .from("historial_clinico_historico")
        .select("fecha, datos")
        .eq("mail_paciente", this.mail)
        .order("fecha", { ascending: false });

      if (error) throw error;

      this.historial = data || [];
      this.historialCargado = true;
      this.mostrarHistorialCompleto();
    } catch (err: any) {
      console.error(err);
      Swal.fire("Error obteniendo historial: " + err.message);
    }
  }

  mostrarHistorialCompleto() {
    if (!this.historial || this.historial.length === 0) return;

    let texto = "Historial Clínico Completo\n\n";
    for (const item of this.historial) {
      texto += `Fecha: ${item.fecha}\n${item.datos}\n-----------------------------\n`;
    }
    console.log(texto);
  }

  async guardarHorario() {
    if (!this.especialista_id) {
      Swal.fire("Error: especialista_id no definido");
      return;
    }

    if (!this.selectedEspecialidad || !this.dayOfWeek || !this.startTime || !this.endTime) {
      Swal.fire("⚠️ Complete todos los campos antes de guardar.");
      return;
    }

    try {
      const { data: existing, error: selectError } = await supabase
        .from("especialistas_disponibilidad")
        .select("id")
        .eq("especialista_id", this.especialista_id)
        .eq("day_of_week", this.dayOfWeek)
        .maybeSingle();

      if (selectError) throw selectError;

      if (existing) {
        const { error: updateError } = await supabase
          .from("especialistas_disponibilidad")
          .update({ start_time: this.startTime, end_time: this.endTime })
          .eq("id", existing.id);

        if (updateError) throw updateError;
        Swal.fire("🟦 Disponibilidad actualizada correctamente.");
      } else {
        const { data: insertData, error: insertError } = await supabase
          .from("especialistas_disponibilidad")
          .insert({
            especialista_id: this.especialista_id,
            day_of_week: this.dayOfWeek,
            start_time: this.startTime,
            end_time: this.endTime
          })
          .select()
          .single();

        if (insertError) throw insertError;
        Swal.fire("🟩 Disponibilidad guardada correctamente.");
      }

      await this.generarSlots(this.especialista_id, this.selectedEspecialidad, this.dayOfWeek, this.startTime, this.endTime);
    } catch (err: any) {
      console.error(err);
      Swal.fire("Error guardando disponibilidad: " + err.message);
    }
  }

  async generarSlots(especialista_id: number, especialidad: string, dayOfWeek: string, startTime: string, endTime: string) {
    const normalize = (s: string) => s.trim().toLowerCase();

    const nameToIndex: Record<string, number> = {
      'domingo': 0, 'dom': 0,
      'lunes': 1, 'lun': 1,
      'martes': 2, 'mar': 2,
      'miércoles': 3, 'miercoles': 3, 'mié': 3, 'mie': 3,
      'jueves': 4, 'jue': 4,
      'viernes': 5, 'vie': 5,
      'sábado': 6, 'sabado': 6, 'sab': 6
    };

    let targetDayIndex: number | null = null;
    const dn = normalize(dayOfWeek);

    if (/^\d+$/.test(dn)) {
      const n = parseInt(dn, 10);
      targetDayIndex = (n >= 0 && n <= 6) ? n : (n >= 1 && n <= 7) ? n % 7 : null;
    } else {
      targetDayIndex = nameToIndex[dn] ?? null;
      if (targetDayIndex === null) {
        const removeAccents = (str: string) => str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        targetDayIndex = nameToIndex[removeAccents(dn)] ?? null;
      }
    }

    if (targetDayIndex === null) {
      Swal.fire("Día inválido: " + dayOfWeek);
      return;
    }

    const timeRegex = /^\d{1,2}:\d{2}$/;
    if (!timeRegex.test(startTime) || !timeRegex.test(endTime)) {
      Swal.fire("Formato de hora inválido. Use HH:MM");
      return;
    }

    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const slots: Array<{ fecha: string; hora: string; especialista_id: number; especialidad: string }> = [];

    for (let i = 0; i < 15; i++) {
      const fecha = new Date(hoy);
      fecha.setDate(hoy.getDate() + i);
      if (fecha.getDay() !== targetDayIndex) continue;
      const fechaISO = fecha.toISOString().split('T')[0];
      let current = new Date(`${fechaISO}T${startTime}:00`);
      const end = new Date(`${fechaISO}T${endTime}:00`);
      if (current >= end) continue;

      while (current < end) {
        const horaStr = current.toTimeString().slice(0, 5);
        slots.push({ especialista_id, especialidad, fecha: fechaISO, hora: horaStr });
        current = new Date(current.getTime() + 30 * 60000);
      }
    }

    if (slots.length === 0) {
      Swal.fire("No se generaron slots para esos parámetros.");
      return;
    }

    const fechasUnicas = Array.from(new Set(slots.map(s => s.fecha)));
    const { data: existentes, error: fetchError } = await supabase
      .from("especialista_agenda")
      .select("fecha,hora")
      .eq("especialista_id", especialista_id)
      .in("fecha", fechasUnicas);

    if (fetchError) {
      Swal.fire("Error verificando slots existentes.");
      return;
    }

    const existentesSet = new Set<string>();
    if (Array.isArray(existentes)) existentes.forEach((r: any) => existentesSet.add(`${r.fecha}#${r.hora}`));

    const slotsToInsert = slots.filter(s => !existentesSet.has(`${s.fecha}#${s.hora}`))
      .map(s => ({ ...s, estado: 'libre', paciente: null }));

    if (slotsToInsert.length === 0) {
      Swal.fire("Todos los slots ya existen en la agenda.");
      return;
    }

    const { error: insertError } = await supabase.from("especialista_agenda").insert(slotsToInsert);
    if (insertError) Swal.fire("Error al guardar los slots: " + insertError.message);
    else Swal.fire(`${slotsToInsert.length} slots creados por los próximos 15 días.`);
  }

  generarPDFHistorial() {
    if (!this.historial || this.historial.length === 0) {
      Swal.fire("No hay historial para generar PDF.");
      return;
    }

    const doc = new jsPDF();
    const img = new Image();
    img.src = 'assets/clinica.png';
    img.onload = () => {
      doc.addImage(img, 'PNG', 15, 10, 40, 40);
      doc.setFontSize(16);
      doc.text("Historial Clínico Completo", 105, 50, { align: 'center' });
      doc.setFontSize(12);
      let yOffset = 60;

      this.historial.forEach(item => {
        const fecha = item.fecha || "Sin fecha";
        const datos = item.datos || "Sin datos";
        doc.text(`Fecha: ${fecha}`, 10, yOffset);
        yOffset += 7;

        const splitText = doc.splitTextToSize(datos, 180);
        splitText.forEach((line: string | string[]) => {
          doc.text(line, 10, yOffset);
          yOffset += 6;
          if (yOffset > 280) {
            doc.addPage();
            yOffset = 10;
          }
        });

        yOffset += 5;
        doc.line(10, yOffset, 200, yOffset);
        yOffset += 5;
      });

      doc.save(`Historial_${this.user?.nombre || 'paciente'}.pdf`);
    };
  }

  volverAtras() {
    history.back();
  }
}
