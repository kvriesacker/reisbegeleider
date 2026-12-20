import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { avatarColor, initials } from '@reisbegeleider/shared';

@Component({
  selector: 'app-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="av" [style.background]="color()" [style.width.px]="size()" [style.height.px]="size()">{{ text() }}</span>`,
  styles: `:host{display:contents}`,
})
export class Avatar {
  readonly id = input.required<number>();
  readonly name = input.required<string>();
  readonly size = input(38);
  protected readonly color = computed(() => avatarColor(this.id()));
  protected readonly text = computed(() => initials(this.name()));
}
