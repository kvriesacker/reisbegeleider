import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App shell', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('shows the portal navigation and the guide picker', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/guides').flush([
      { id: 1, name: 'Lotte Vermeulen' },
      { id: 2, name: 'Bram De Smet' },
    ]);
    http.expectOne('/api/guides/1').flush({ id: 1, name: 'Lotte Vermeulen' });
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    const tabs = [...el.querySelectorAll('nav a')].map((a) => a.textContent?.trim());
    expect(tabs).toContain('Mijn reizen');
    expect(el.querySelectorAll('select option').length).toBe(2);
    expect(el.querySelector('.av')?.textContent).toBe('LV');
  });
});
