import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { TaskService } from './task.service';

describe('TaskService', () => {
  let service: TaskService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [TaskService, provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(TaskService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('unwraps the tasks envelope', () => {
    const tasks = [
      {
        id: 1,
        title: 'Task',
        description: '',
        status: 'todo' as const,
        dueDate: '2026-03-15',
        createdAt: '',
        updatedAt: '',
      },
    ];

    service.list().subscribe((result) => expect(result).toEqual(tasks));
    httpMock.expectOne('/api/tasks').flush({ tasks });
  });

  it('passes filters as query parameters and omits empty ones', () => {
    service.list({ date: '2026-03-15', search: '' }).subscribe();

    const req = httpMock.expectOne((r) => r.url === '/api/tasks');
    expect(req.request.params.get('date')).toBe('2026-03-15');
    expect(req.request.params.has('search')).toBeFalse();
    req.flush({ tasks: [] });
  });

  it('sends a PATCH with only the changed fields', () => {
    service.update(7, { status: 'completed' }).subscribe();

    const req = httpMock.expectOne('/api/tasks/7');
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ status: 'completed' });
    req.flush({ task: {} });
  });
});
