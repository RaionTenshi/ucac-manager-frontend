import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Auth } from '../../../core/auth/auth';
import { Permission } from '../../../core/auth/permission';
import { Layout } from '../../util/layout';

interface MenuChild {
  label: string;
  route: string;
  permission: Permission;
}

interface MenuItem {
  label: string;
  icon: string;
  route?: string;
  permission?: Permission;
  children?: MenuChild[];
}

const read = (module: string): Permission => ({ module, action: 'read' });

@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-sidebar',
  styleUrl: './sidebar.scss',
  templateUrl: './sidebar.html',
})
export class Sidebar {
  layout = inject(Layout);
  auth = inject(Auth);

  menu: MenuItem[] = [
    {
      label: 'Tableau de bord',
      icon: 'grid_view',
      route: '/dashboard',
      permission: read('dashboard'),
    },
    {
      label: 'Notes',
      icon: 'menu_book',
      children: [
        { label: 'CCTL', route: '/notes/cctl', permission: read('notes') },
        { label: 'Général', route: '/notes/general', permission: read('notes') },
        { label: 'Magistral', route: '/notes/magistral', permission: read('notes') },
        { label: 'Projet', route: '/notes/project', permission: read('notes') },
      ],
    },
    { label: 'Équipement', icon: 'work', route: '/equipment', permission: read('equipment') },
    {
      label: 'Présence',
      icon: 'event_available',
      route: '/attendance',
      permission: read('attendance'),
    },
    { label: 'Documents', icon: 'description', route: '/documents', permission: read('documents') },
    {
      label: 'Progression',
      icon: 'moving',
      route: '/progression',
      permission: read('progression'),
    },
    {
      label: 'Années',
      icon: 'calendar_month',
      route: '/annees',
      permission: read('annees'),
    },
    {
      label: 'Administration',
      icon: 'admin_panel_settings',
      children: [
        { label: 'Utilisateurs', route: '/admin/users', permission: read('utilisateurs') },
        { label: 'Rôles', route: '/admin/roles', permission: read('roles') },
      ],
    },
  ];

  visibleMenu = computed(() =>
    this.menu.flatMap((item) => {
      if (item.children) {
        const children = item.children.filter((child) => this.can(child.permission));
        return children.length ? [{ ...item, children }] : [];
      }

      return this.can(item.permission) ? [item] : [];
    }),
  );

  openGroup = signal<string | null>('Tableau de bord');

  toggle(label: string) {
    if (!this.layout.sidebarOpen()) {
      this.layout.sidebarOpen.set(true);
      this.openGroup.set(label);
      return;
    }
    this.openGroup.update((current) => (current === label ? null : label));
  }

  private can(permission?: Permission) {
    return !permission || this.auth.can(permission.module, permission.action);
  }
}
