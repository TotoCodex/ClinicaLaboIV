import { Component, OnInit, NgZone, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { supabase } from '../../supabaseClient';
import Swal from 'sweetalert2';

declare var grecaptcha: any;

declare global {
  interface Window {
    grecaptcha: any;
    captchaCallback: any;
    captchaRendered?: boolean;
  }
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './register.html',
  styleUrls: ['./register.css']
})
export class RegisterComponent implements OnInit, AfterViewChecked {
  registerForm!: FormGroup;

  userType: 'paciente' | 'especialista' | null = null;
  showForm = false;

  especialidades = [
    'Cardiología', 'Dermatología', 'Pediatría', 'Oftalmología', 'Traumatología'
  ];

  especialidadesSeleccionadas: string[] = [];

  obrasSociales = [
    'OSDE', 'Galeno', 'Swiss Medical', 'Medifé', 'Omint', 'Medicus',
    'Hospital Italiano', 'Sancor Salud', 'Federada Salud', 'IOMA', 'PAMI'
  ];

  loading = false;

  recaptchaSiteKey = '6LcKGRosAAAAAKvBcLy8aBpZc-eS6gR6iqSG_aIm';
  captchaValido = false;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private zone: NgZone
  ) {}

  ngOnInit() {
    this.buildForm();
    (window as any).captchaCallback = () => {
      this.zone.run(() => (this.captchaValido = true));
    };
  }

  ngAfterViewChecked() {
    if (this.showForm && !window.captchaRendered && document.getElementById('recaptcha-container')) {
      grecaptcha.render('recaptcha-container', {
        sitekey: this.recaptchaSiteKey,
        callback: 'captchaCallback'
      });
      window.captchaRendered = true;
    }
  }

  buildForm() {
    this.registerForm = this.fb.group({
      nombre: ['', [Validators.required, Validators.pattern(/^[A-Za-z\s]+$/)]],
      apellido: ['', [Validators.required, Validators.pattern(/^[A-Za-z\s]+$/)]],
      edad: ['', [Validators.required, Validators.pattern(/^[0-9]{1,3}$/)]],
      dni: ['', [Validators.required, Validators.pattern(/^[0-9]{1,8}$/)]],
      mail: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      obraSocial: ['', Validators.required],
      especialidadSeleccionada: [''],
      nuevaEspecialidad: [''],
      imagen1: [null, Validators.required],
      imagen2: [null, Validators.required]
    });
  }

  limitarEdad(event: any) {
    const input = event.target;
    let value = parseInt(input.value, 10);
    if (isNaN(value)) { input.value = ''; return; }
    if (value < 1) input.value = '1';
    if (value > 120) input.value = '120';
    this.registerForm.get('edad')?.setValue(parseInt(input.value, 10), { emitEvent: false });
  }

  soloNumeros(event: KeyboardEvent) {
    const char = event.key;
    if (char < '0' || char > '9') event.preventDefault();
  }

  selectUserType(type: 'paciente' | 'especialista') {
    this.userType = type;
    this.showForm = true;
    this.updateValidators(type);
  }

  private updateValidators(type: 'paciente' | 'especialista') {
    const c = this.registerForm.controls;
    if (type === 'paciente') {
      c['obraSocial'].setValidators([Validators.required]);
      c['imagen1'].setValidators([Validators.required]);
      c['imagen2'].setValidators([Validators.required]);
    } else {
      c['obraSocial'].clearValidators();
      c['imagen2'].clearValidators();
      this.especialidadesSeleccionadas = [];
    }
    Object.keys(c).forEach(key => c[key].updateValueAndValidity());
  }

  onFileSelected(event: any, field: 'imagen1' | 'imagen2') {
    const file = event.target.files[0];
    if (file) this.registerForm.patchValue({ [field]: file });
  }

  agregarEspecialidad() {
    const esp = this.registerForm.value.especialidadSeleccionada;
    if (esp && !this.especialidadesSeleccionadas.includes(esp)) {
      this.especialidadesSeleccionadas.push(esp);
    }
    this.registerForm.patchValue({ especialidadSeleccionada: '' });
  }

  eliminarEspecialidad(i: number) {
    this.especialidadesSeleccionadas.splice(i, 1);
  }

  addEspecialidad() {
    const nueva = this.registerForm.value.nuevaEspecialidad?.trim();
    if (!nueva) return;
    if (!this.especialidades.includes(nueva)) this.especialidades.push(nueva);
    if (!this.especialidadesSeleccionadas.includes(nueva)) this.especialidadesSeleccionadas.push(nueva);
    this.registerForm.patchValue({ nuevaEspecialidad: '' });
  }

  async uploadImage(file: File, folder: string): Promise<string | null> {
    const fileName = `${Date.now()}_${file.name}`;
    const path = `${folder}/${fileName}`;
    const { error } = await supabase.storage.from('imagenes').upload(path, file);
    if (error) return null;
    const { data } = supabase.storage.from('imagenes').getPublicUrl(path);
    return data.publicUrl;
  }

  async onSubmit() {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      await Swal.fire('⚠ Debe completar todos los campos correctamente.');
      return;
    }

    const captchaResponse = grecaptcha.getResponse();
    if (!captchaResponse) {
      await Swal.fire('⚠ Debe completar el reCAPTCHA.');
      return;
    }

    this.loading = true;
    const f = this.registerForm.value;

    try {
      if (this.userType === 'paciente') {
        const img1 = await this.uploadImage(f.imagen1, 'pacientes');
        const img2 = await this.uploadImage(f.imagen2, 'pacientes');
        await supabase.from('pacientes').insert([{
          nombre: f.nombre,
          apellido: f.apellido,
          edad: f.edad,
          dni: f.dni,
          mail: f.mail,
          password: f.password,
          obra_social: f.obraSocial,
          imagen1: img1,
          imagen2: img2
        }]);
      } else {
        const img1 = await this.uploadImage(f.imagen1, 'especialistas');
        await supabase.from('especialistas').insert([{
          nombre: f.nombre,
          apellido: f.apellido,
          edad: f.edad,
          dni: f.dni,
          mail: f.mail,
          password: f.password,
          especialidad: this.especialidadesSeleccionadas,
          imagen1: img1
        }]);
      }

      await Swal.fire('✅ Registro completado con éxito');
      this.router.navigate(['/']);
    } catch (err) {
      console.error(err);
      await Swal.fire('❌ Error al registrar');
    }
    this.loading = false;
  }

  onVolverInicio() {
    this.router.navigate(['/']);
  }
}
