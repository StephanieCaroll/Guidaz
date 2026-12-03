import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonContent, IonIcon, IonItem, IonInput, IonButton } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  arrowBackOutline,
  calendarOutline,
  cardOutline,
  lockClosedOutline,
  mailOutline
} from 'ionicons/icons';

import { environment } from '../../../../environments/environment';
import { ToastService } from '../../../core/services/toast.service';
import { PATTERNS, cpfValidator, maskCpf, maskData } from '../../../core/utils/masks';

const senhasIguais = (g: AbstractControl): ValidationErrors | null =>
  g.get('nova')?.value === g.get('confirmar')?.value ? null : { senhasDiferentes: true };

@Component({
  selector: 'app-esqueci-senha',
  imports: [ReactiveFormsModule, RouterLink, IonContent, IonIcon, IonItem, IonInput, IonButton],
  template: `
    <ion-content class="auth-bg ion-no-padding" [fullscreen]="true">
      <div class="header-glow">
        <img src="assets/logo.png" alt="Guidaz Logo" class="logo-img" />
      </div>

      <div class="form-container">
        <h2 class="page-title">Recuperar senha</h2>
        <p class="auth-hint">Confirme seus dados cadastrais para criar uma nova senha.</p>

        <form [formGroup]="form" (ngSubmit)="enviar()" novalidate>
          <ion-item class="custom-input" lines="none">
            <ion-icon name="mail-outline" slot="start" class="input-icon"></ion-icon>
            <ion-input type="email" formControlName="email" placeholder="E-mail da conta" autocomplete="email"></ion-input>
          </ion-item>

          <ion-item class="custom-input" lines="none">
            <ion-icon name="card-outline" slot="start" class="input-icon"></ion-icon>
            <ion-input type="text" inputmode="numeric" formControlName="cpf" placeholder="CPF" (ionInput)="mascarar($event, 'cpf')"></ion-input>
          </ion-item>

          <ion-item class="custom-input" lines="none">
            <ion-icon name="calendar-outline" slot="start" class="input-icon"></ion-icon>
            <ion-input type="text" inputmode="numeric" formControlName="nascimento" placeholder="Data de nascimento (dd/mm/aaaa)" (ionInput)="mascarar($event, 'nascimento')"></ion-input>
          </ion-item>

          <ion-item class="custom-input" lines="none">
            <ion-icon name="lock-closed-outline" slot="start" class="input-icon"></ion-icon>
            <ion-input type="password" formControlName="nova" placeholder="Nova senha (mín. 6 caracteres)" autocomplete="new-password"></ion-input>
          </ion-item>

          <ion-item class="custom-input" lines="none">
            <ion-icon name="lock-closed-outline" slot="start" class="input-icon"></ion-icon>
            <ion-input type="password" formControlName="confirmar" placeholder="Repita a nova senha" autocomplete="new-password"></ion-input>
          </ion-item>

          <ion-button expand="block" type="submit" class="main-btn" [disabled]="enviando()">
            {{ enviando() ? 'Salvando...' : 'Redefinir senha' }}
          </ion-button>
        </form>

        <p class="auth-footer">
          <a routerLink="/login">
            <ion-icon name="arrow-back-outline" style="vertical-align: middle; margin-right: 4px;"></ion-icon>
            Voltar ao login
          </a>
        </p>
      </div>
    </ion-content>
  `,
  styleUrls: ['./esqueci-senha.page.scss'],
})
export class EsqueciSenhaPage {
  private readonly fb = inject(FormBuilder);
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly enviando = signal(false);

  readonly form = this.fb.nonNullable.group(
    {
      email: ['', [Validators.required, Validators.email]],
      cpf: ['', [Validators.required, Validators.pattern(PATTERNS.cpf), cpfValidator]],
      nascimento: ['', [Validators.required, Validators.pattern(PATTERNS.data)]],
      nova: ['', [Validators.required, Validators.minLength(6)]],
      confirmar: ['', [Validators.required]],
    },
    { validators: senhasIguais },
  );

  constructor() {
    addIcons({ mailOutline, cardOutline, calendarOutline, lockClosedOutline, arrowBackOutline });
  }

  mascarar(ev: Event, campo: 'cpf' | 'nascimento'): void {
    const el = ev.target as HTMLIonInputElement;
    const bruto = String(el.value ?? '');
    const valor = campo === 'cpf' ? maskCpf(bruto) : maskData(bruto);
    if (valor !== bruto) el.value = valor;
    this.form.controls[campo].setValue(valor, { emitEvent: false });
  }

  enviar(): void {
    this.form.markAllAsTouched();
    const c = this.form.controls;
    if (c.email.invalid) return void this.toast.mostrar('Informe um e-mail válido.', 'erro');
    if (c.cpf.invalid) return void this.toast.mostrar('Informe um CPF válido.', 'erro');
    if (c.nascimento.invalid) return void this.toast.mostrar('Informe a data de nascimento (dd/mm/aaaa).', 'erro');
    if (c.nova.invalid) return void this.toast.mostrar('A nova senha deve ter ao menos 6 caracteres.', 'erro');
    if (this.form.hasError('senhasDiferentes')) return void this.toast.mostrar('As senhas não coincidem.', 'erro');
    if (this.enviando()) return;

    const { email, cpf, nascimento, nova } = this.form.getRawValue();
    this.enviando.set(true);
    this.http
      .post<void>(`${environment.apiUrl}/auth/redefinir-senha`, {
        email: email.trim().toLowerCase(),
        cpf,
        nascimento,
        novaSenha: nova,
      })
      .subscribe({
        next: () => {
          this.enviando.set(false);
          void this.toast.mostrar('Senha redefinida! Entre com a nova senha.', 'ok');
          void this.router.navigateByUrl('/login');
        },
        error: (err) => {
          this.enviando.set(false);
          const msg = typeof err?.error?.erro === 'string' ? err.error.erro : 'Não foi possível redefinir a senha.';
          void this.toast.mostrar(msg, 'erro');
        },
      });
  }
}
