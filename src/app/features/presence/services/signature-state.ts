import { StatusLook } from '@shared/models/status-look';
import { OwnSignature } from '../models/own-presence';

/** Où en est une signature, pour l'étudiant qui la regarde. */
export type SignatureState = 'signed' | 'open' | 'missed' | 'later' | 'notEnrolled';

export const SIGNATURE_LOOKS: Readonly<Record<SignatureState, StatusLook>> = {
  signed: { key: 'presence.signature.signed', tone: 'success', icon: 'check-circle' },
  open: { key: 'presence.signature.open', tone: 'warning', icon: 'clock' },
  missed: { key: 'presence.signature.missed', tone: 'danger', icon: 'x' },
  later: { key: 'presence.signature.later', tone: 'inactive', icon: 'minus' },
  notEnrolled: { key: 'presence.signature.notEnrolled', tone: 'inactive', icon: 'info' },
};

/** @param isOpen vrai si on peut encore la signer maintenant */
export function signatureStateOf(signature: OwnSignature, isOpen: boolean): SignatureState {
  if (signature.status === 'PRESENT') {
    return 'signed';
  }
  if (isOpen) {
    return 'open';
  }
  if (!signature.opened) {
    return 'later';
  }
  // Ouverte mais sans statut : l'étudiant est arrivé dans la classe après. Il n'a rien manqué.
  return signature.status === null ? 'notEnrolled' : 'missed';
}
