import { TestBed } from '@angular/core/testing';
import { WorldMap, worldShare } from './world-map';

const COUNTRIES = [
  { n: 'Groot', d: 'M0,0L500,0L500,484Z', a: 950 },
  { n: 'Klein', d: 'M600,100L610,100L610,110Z', a: 50 },
];

describe('worldShare', () => {
  it('computes the share of land area', () => {
    expect(worldShare(COUNTRIES, ['Groot'])).toBe('95%');
    expect(worldShare(COUNTRIES, ['Klein'])).toBe('5,0%');
    expect(worldShare(COUNTRIES, [])).toBe('0,0%');
    expect(worldShare([], ['Groot'])).toBe('–');
  });
});

describe('WorldMap', () => {
  it('marks selected countries', async () => {
    const fixture = TestBed.createComponent(WorldMap);
    fixture.componentRef.setInput('countries', COUNTRIES);
    fixture.componentRef.setInput('selected', ['Klein']);
    await fixture.whenStable();
    const paths = (fixture.nativeElement as HTMLElement).querySelectorAll('path');
    expect(paths.length).toBe(2);
    expect(paths[0].classList.contains('sel')).toBe(false);
    expect(paths[1].classList.contains('sel')).toBe(true);
  });
});
