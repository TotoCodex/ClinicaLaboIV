import { Component , OnInit} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { supabase } from '../../supabaseClient';
import Swal from 'sweetalert2';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { provideAnimations } from '@angular/platform-browser/animations';


@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './login.html',
  styleUrls: ['./login.css'],
  animations: [
    trigger('slideFadeUp', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(50px)' }),
        animate('400ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ]),
      transition(':leave', [
        animate('300ms ease-in', style({ opacity: 0, transform: 'translateY(50px)' }))
      ])
    ])
  ],
  providers: [provideAnimations()] // <--- Aquí va
})
export class LoginComponent implements OnInit {
  loginForm: FormGroup;
  userType: 'paciente' | 'especialista' = 'paciente';
  loading = false;
  showForm = false; // <-- FLAG PARA CONTROLAR EL FORM

  constructor(private fb: FormBuilder, public router: Router) {
    this.loginForm = this.fb.group({
      mail: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  ngOnInit() {
    // Mostrar form con animación después de 300ms
    setTimeout(() => {
      this.showForm = true;
    }, 300);
  }
  changeUserType(type: 'paciente' | 'especialista') {
    this.userType = type;
    this.loginForm.reset();
  }

  async onSubmit(mail?: string, password?: string) {
    if (!mail || !password) {
      if (this.loginForm.invalid) {
        this.loginForm.markAllAsTouched();
        await Swal.fire('⚠️ Complete todos los campos.');
        return;
      }
      mail = this.loginForm.value.mail;
      password = this.loginForm.value.password;
    }

    this.loading = true;
    const table = this.userType === 'paciente' ? 'pacientes' : 'especialistas';

    // --- LOGIN ADMIN ---
    if (mail === 'admin' && password === 'admin') {
      localStorage.setItem('userType', 'admin');
      localStorage.setItem('userId', '0');

      await Swal.fire('✅ Bienvenido Admin!');
      this.router.navigate(['/inhouse-admin'], { queryParams: { userType: 'admin' } });
      await this.registrarLog(0, 'admin', 'admin');
      this.loading = false;
      return;
    }

    
    // --- LOGIN ESPECIALISTA ---
    if (this.userType === 'especialista') {
      try {
        const { data, error } = await supabase
          .from(table)
          .select('id, nombre, apellido, mail, password, aprobado')
          .eq('mail', mail)
          .eq('password', password)
          .single();

        if (error || !data) {
          await Swal.fire('Usuario o contraseña incorrectos.');
          this.loading = false;
          return;
        }

        if (!data.aprobado) {
          await Swal.fire('Cuenta aún no aprobada.');
          this.loading = false;
          return;
        }

        localStorage.setItem('userType', this.userType);
        localStorage.setItem('userId', data.id);

        await Swal.fire(`Bienvenido, ${data.nombre}`);

        this.router.navigate(['/turnos'], {
          queryParams: { userType: this.userType, mail: data.mail }
        });

        await this.registrarLog(data.id, this.userType, data.mail);
      } catch (err) {
        console.error(err);
        await Swal.fire('Error al ingresar');
      } finally {
        this.loading = false;
      }
    }

    // --- LOGIN PACIENTE ---
    else {
      try {
        const { data, error } = await supabase
          .from(table)
          .select('id, nombre, apellido, mail, password, verificado')
          .eq('mail', mail)
          .eq('password', password)
          .single();

        if (error || !data) {
          await Swal.fire('Usuario o contraseña incorrectos.');
          this.loading = false;
          return;
        }

        if (!data.verificado) {
          await Swal.fire('Cuenta aún no verificada.');
          this.loading = false;
          return;
        }

        localStorage.setItem('userType', this.userType);
        localStorage.setItem('userId', data.id);

        await Swal.fire(`Bienvenido, ${data.nombre}`);

        this.router.navigate(['/turnos'], {
          queryParams: { userType: this.userType, mail: data.mail }
        });

        await this.registrarLog(data.id, this.userType, data.mail);
      } catch (err) {
        console.error(err);
        await Swal.fire('Error al ingresar');
      } finally {
        this.loading = false;
      }
    }
  }

  async registrarLog(userId: number | null, userType: string, mail: string) {
    try {
      const { error } = await supabase
        .from('login_logs')
        .insert([{ user_id: userId, user_type: userType, mail }]);
      if (error) throw error;
      console.log('Log de login registrado correctamente');
    } catch (err) {
      console.error('Error al registrar log de login', err);
    }
  }

  loginAsAdmin() {
    this.loginForm.patchValue({ mail: 'admin', password: 'admin' });
    this.onSubmit('admin', 'admin');
  }

  loginAsEspecialista() {
    this.loginForm.patchValue({ mail: 'pep1to@hotmail.com', password: 'pepe12345' });
    this.onSubmit('pep1to@hotmail.com', 'pepe12345');
  }

  loginAsEspecialista1() {
    this.loginForm.patchValue({ mail: 'mariajosefa@hotmail.com', password: 'maria12345' });
    this.onSubmit('mariajosefa@hotmail.com', 'maria12345');
  }

  loginAsUser() {
    this.userType = 'paciente';
    this.loginForm.patchValue({ mail: 'zucu@hotmail.com', password: 'zucu12345' });
    this.onSubmit('zucu@hotmail.com', 'zucu12345');
  }

  loginAsUser1() {
    this.userType = 'paciente';
    this.loginForm.patchValue({ mail: 'pedroni@hotmail.com', password: 'pedroni12345' });
    this.onSubmit('pedroni@hotmail.com', 'pedroni12345');
  }

  loginAsUser2() {
    this.userType = 'paciente';
    this.loginForm.patchValue({ mail: 'rkotzen@hotmail.com', password: 'rkotzen12345' });
    this.onSubmit('rkotzen@hotmail.com', 'rkotzen12345');
  }

  onVolverInicio() {
    this.router.navigate(['/']);
  }
}
