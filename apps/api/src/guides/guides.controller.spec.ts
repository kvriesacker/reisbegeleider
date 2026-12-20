import { BadRequestException } from '@nestjs/common';
import { toGuideUpdate } from './guides.controller.js';

describe('toGuideUpdate', () => {
  it('keeps only editable fields and trims text', () => {
    expect(toGuideUpdate({ phone: ' 0400 ', status: 'Actief', rating: 5 })).toEqual({ phone: '0400' });
  });

  it('turns empty strings into null', () => {
    expect(toGuideUpdate({ address: '  ' })).toEqual({ address: null });
  });

  it('dedupes lists', () => {
    expect(toGuideUpdate({ countries: ['Peru', 'Peru ', ''] })).toEqual({ countries: ['Peru'] });
  });

  it('parses birthDate', () => {
    expect(toGuideUpdate({ birthDate: '1991-05-14' })).toEqual({ birthDate: new Date('1991-05-14') });
  });

  it.each([
    [{ name: '' }],
    [{ email: 'geen-mail' }],
    [{ shirtSize: 'XXXL' }],
    [{ birthDate: '14/05/1991' }],
    [{ languages: 'NL' }],
  ])('rejects %j', (body) => {
    expect(() => toGuideUpdate(body)).toThrow(BadRequestException);
  });
});
