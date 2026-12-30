import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ActiveLanguage } from '@core/i18n/services/active-language';
import { AccountStatus, CurrentAccount } from './current-account';
import { LanguageChoice } from './language-choice';

describe('LanguageChoice', () => {
  const status = signal<AccountStatus>('ready');
  const change = vi.fn<() => Promise<void>>();
  const saveLanguage = vi.fn();
  let choice: LanguageChoice;

  beforeEach(() => {
    status.set('ready');
    change.mockReset().mockResolvedValue();
    saveLanguage.mockReset().mockReturnValue(of(undefined));
    TestBed.configureTestingModule({
      providers: [
        { provide: ActiveLanguage, useValue: { current: signal('fr'), change } },
        { provide: CurrentAccount, useValue: { status, saveLanguage } },
      ],
    });
    choice = TestBed.inject(LanguageChoice);
  });

  it('should save the language in the account', async () => {
    await choice.choose('en');
    expect(saveLanguage).toHaveBeenCalledWith('en');
    expect(choice.problem()).toBeNull();
  });

  it('should save nothing when nobody is logged in', async () => {
    status.set('anonymous');
    await choice.choose('en');
    expect(change).toHaveBeenCalledWith('en');
    expect(saveLanguage).not.toHaveBeenCalled();
  });

  it('should not save a language that could not be shown', async () => {
    change.mockRejectedValue(new Error('hors ligne'));
    await choice.choose('en');
    expect(choice.problem()).toBe('language.changeFailed');
    expect(saveLanguage).not.toHaveBeenCalled();
  });

  it('should say when the account does not keep the language, then forget it', async () => {
    saveLanguage.mockReturnValueOnce(throwError(() => new Error('hors ligne')));
    await choice.choose('en');
    expect(choice.problem()).toBe('language.saveFailed');
    await choice.choose('fr');
    expect(choice.problem()).toBeNull();
  });
});
