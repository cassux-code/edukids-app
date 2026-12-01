
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {

  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;

  beforeEach(async () => {

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;

    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('debe crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('debe iniciar en el acceso para padres', () => {
    expect(component.modoAcceso()).toBe('padre');
  });

  it('debe permitir cambiar al acceso de maestros', () => {
    component.cambiarModo('maestro');

    expect(component.modoAcceso()).toBe('maestro');
  });

  it('debe limpiar las credenciales al cambiar de rol', () => {
    component.correoInput = 'padre@edukids.com';
    component.passwordInput = '123456';

    component.cambiarModo('maestro');

    expect(component.correoInput).toBe('');
    expect(component.passwordInput).toBe('');
  });

  it('debe mostrar y ocultar la contraseña', () => {
    expect(component.mostrarPassword()).toBe(false);

    component.alternarPassword();
    expect(component.mostrarPassword()).toBe(true);

    component.alternarPassword();
    expect(component.mostrarPassword()).toBe(false);
  });

  it('debe limitar el PIN a cuatro emojis', () => {
    component.cambiarModo('alumno');

    component.seleccionarImagen('⭐');
    component.seleccionarImagen('🐱');
    component.seleccionarImagen('🌈');
    component.seleccionarImagen('⚽');
    component.seleccionarImagen('🚀');

    expect(component.pinVisual().length).toBe(4);
  });

  it('debe permitir reiniciar el PIN', () => {
    component.seleccionarImagen('⭐');
    component.reiniciarPin();

    expect(component.pinVisual()).toEqual([]);
  });

});
