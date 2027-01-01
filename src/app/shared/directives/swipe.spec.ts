import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Swipe } from './swipe';

@Component({
  imports: [Swipe],
  template: `<div appSwipe (forward)="forward()" (back)="back()"></div>`,
})
class TestHost {
  readonly forward = vi.fn();
  readonly back = vi.fn();
}

describe('Swipe', () => {
  function swipe(across: number, down: number): TestHost {
    const fixture = TestBed.createComponent(TestHost);
    TestBed.tick();
    const area = (fixture.nativeElement as HTMLElement).querySelector('div');
    const touch = (x: number, y: number) => ({ clientX: x, clientY: y });
    area?.dispatchEvent(Object.assign(new Event('touchstart'), { touches: [touch(200, 200)] }));
    area?.dispatchEvent(
      Object.assign(new Event('touchend'), { changedTouches: [touch(200 + across, 200 + down)] }),
    );
    return fixture.componentInstance;
  }

  it('should go forward to the left, and back to the right', () => {
    expect(swipe(-90, 10).forward).toHaveBeenCalledTimes(1);
    expect(swipe(90, 10).back).toHaveBeenCalledTimes(1);
  });

  it('should ignore a short move, and a page that scrolls', () => {
    for (const host of [swipe(-20, 0), swipe(-90, 200)]) {
      expect(host.forward).not.toHaveBeenCalled();
      expect(host.back).not.toHaveBeenCalled();
    }
  });
});
