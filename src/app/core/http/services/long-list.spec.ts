import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { longList } from './long-list';
import { readItem, readNumber } from './response-reader';

describe('longList', () => {
  it('should read every page, and give nothing before the last one', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const server = TestBed.inject(HttpTestingController);
    const settle = () => new Promise((resolve) => setTimeout(resolve));
    const list = TestBed.runInInjectionContext(() =>
      longList(
        () => true,
        '/api/nationalities',
        (value) => readNumber(readItem(value), 'id'),
      ),
    );
    const items = Array.from({ length: 190 }, (_one, id) => ({ id }));
    TestBed.tick();
    server
      .expectOne('/api/nationalities?page=0&size=100')
      .flush({ items: items.slice(0, 100), total: 190 });
    await settle();
    TestBed.tick();
    expect(list.items()).toBeNull();
    server
      .expectOne('/api/nationalities?page=1&size=100')
      .flush({ items: items.slice(100), total: 190 });
    await settle();
    TestBed.tick();
    expect(list.items()).toHaveLength(190);
    server.verify();
  });
});
