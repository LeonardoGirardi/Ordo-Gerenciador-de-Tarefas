import { TestBed } from '@angular/core/testing';
import { Router, UrlTree, type ActivatedRouteSnapshot, type RouterStateSnapshot } from '@angular/router';
import { provideRouter } from '@angular/router';
import { authGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';

describe('authGuard', () => {
  let authenticated: boolean;

  beforeEach(() => {
    authenticated = false;

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: { isAuthenticated: () => authenticated },
        },
      ],
    });
  });

  function run(url = '/kanban') {
    return TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
    );
  }

  it('allows an authenticated user through', () => {
    authenticated = true;
    expect(run()).toBe(true);
  });

  it('redirects an anonymous visitor to login', () => {
    expect(run()).toBeInstanceOf(UrlTree);
  });

  it('keeps the attempted url so login can return to it', () => {
    const result = run('/kanban?date=2026-03-15') as UrlTree;
    const router = TestBed.inject(Router);

    expect(router.serializeUrl(result)).toContain('returnUrl');
  });
});
