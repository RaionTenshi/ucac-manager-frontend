import { PermissionAction } from '../../core/auth/permission';

export type ModeAttribution = 'profil' | 'manuel';

export interface Role {
  id: number;
  code: string;
  libelle: string;
  modeAttribution: ModeAttribution;
  systeme: boolean;
  description: string;
  permissions: string[];
}

export interface ModuleOption {
  id: string;
  label: string;
}

export interface ActionOption {
  id: PermissionAction;
  label: string;
}
