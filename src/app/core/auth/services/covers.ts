import { AccessTarget, Grant } from '../models/grant';

/**
 * Dit si un droit va jusqu'à un élément, avec la même règle que le backend. Ce n'est qu'un confort
 * pour montrer ou cacher un bouton : le serveur vérifie toujours.
 */
export function covers(grant: Grant, target: AccessTarget): boolean {
  switch (grant.scope) {
    case 'SCHOOL':
      return true;
    case 'DEPARTMENT':
      return grant.targetId !== null && grant.targetId === target.departmentId;
    case 'SITE':
      return grant.targetId !== null && grant.targetId === target.siteId;
    case 'PROMOTION':
      return grant.targetId !== null && grant.targetId === target.promotionId;
    default:
      // Ses données, ses enfants, sa promotion : jamais un élément choisi par son numéro.
      return false;
  }
}
