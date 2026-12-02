import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ArteSonidoComponent } from './arte-sonido.component';

describe('ArteSonidoComponent', () => {
  it('should create', async () => {
    await TestBed.configureTestingModule({
      imports: [ArteSonidoComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    const fixture = TestBed.createComponent(ArteSonidoComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });
});
