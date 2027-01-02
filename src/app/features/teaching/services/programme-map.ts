import { inject, Service } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { MapColumn, MapTag } from '@shared/ui/organisms/block-map/map-column';
import { titleIn } from '@shared/pipes/title-in';
import { ProgrammeClass } from '../models/programme-class';
import { ProgrammeUnit } from '../models/programme-unit';
import { CreditCount, SemesterProgramme } from './programme-reading';

/** Écrit un programme pour la carte en colonnes : ses textes, dans la langue affichée. */
@Service()
export class ProgrammeMap {
  private readonly transloco = inject(TranslocoService);

  /** @param showsOutdated signale les anciennes versions : seulement si on peut les remplacer. */
  columnsOf(
    semesters: readonly SemesterProgramme[],
    shown: ProgrammeClass | null,
    showsOutdated: boolean,
  ): readonly MapColumn[] {
    return semesters.map((part) => ({
      id: part.semester.id,
      title: part.semester.name,
      summary: this.total(part.credits),
      blocks: part.units.map((unit) => ({
        id: unit.unitId,
        title: unit.code ? `${unit.number} · ${unit.code}` : unit.number,
        size: unit.credits,
        sizeText: this.credits(unit.credits, 'teaching.credits.toComplete'),
        tags: this.tagsOf(unit, shown?.hasSpecialties ?? false, showsOutdated),
        items: unit.modules.map((module) => ({
          id: module.lineId,
          label: titleIn(module, this.transloco.activeLang()),
          note: this.credits(module.credits, 'teaching.credits.unknown'),
        })),
      })),
    }));
  }

  private tagsOf(
    unit: ProgrammeUnit,
    hasSpecialties: boolean,
    showsOutdated: boolean,
  ): readonly MapTag[] {
    const followers: MapTag = {
      icon: 'graduation-cap',
      label:
        unit.specialties.map((one) => one.name).join(', ') ||
        this.text('teaching.programme.wholeClass'),
      warning: false,
    };
    const outdated: MapTag = {
      icon: 'clock-counter-clockwise',
      label: this.text('teaching.programme.outdated'),
      warning: true,
    };
    return [
      ...(hasSpecialties ? [followers] : []),
      ...(showsOutdated && unit.outdated ? [outdated] : []),
    ];
  }

  /** « 21 crédits, 3 UE à compléter » : un total incomplet ne se fait jamais passer pour entier. */
  private total({ known, missing }: CreditCount): string {
    return missing === 0
      ? this.text('teaching.credits.count', { count: known })
      : this.text('teaching.credits.partial', { count: known, missing });
  }

  private credits(count: number | null, unknownKey: string): string {
    return count === null ? this.text(unknownKey) : this.text('teaching.credits.count', { count });
  }

  private text(key: string, params: Record<string, number> = {}): string {
    return this.transloco.translate(key, params, this.transloco.activeLang());
  }
}
