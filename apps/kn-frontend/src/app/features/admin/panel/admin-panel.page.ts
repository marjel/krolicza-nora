import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { RouterLink } from '@angular/router';
import {
  ACCESS_LEVEL_PRESETS,
  AccessPreset,
  ELEVATED_SCOPES,
  STANDARD_USER_SCOPES,
  UserScope,
} from '@krolicza-nora/auth';

import { AuthStore } from '../../../core/auth.store';
import {
  AdminApiService,
  AdminArticleComment,
  AdminUserRecord,
  CmsAuditLogEntry,
  ContentSystemHealthSummary,
  IdentityHealthSummary,
} from '../admin/admin-api.service';

type AdminTab = 'users' | 'comments' | 'health' | 'audit';
type UserFilter = 'all' | 'admins' | 'staff' | 'users' | 'inactive';
type CommentFilter = 'all' | 'visible' | 'hidden';

const ELEVATED_SCOPE_SET = new Set<string>(ELEVATED_SCOPES.map((item) => item.scope));

@Component({
  selector: 'app-admin-panel-page',
  imports: [
    FormsModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    RouterLink,
  ],
  templateUrl: './admin-panel.page.html',
  styleUrl: './admin-panel.page.css',
})
export class AdminPanelPage implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly auth = inject(AuthStore);

  protected readonly activeTab = signal<AdminTab>('users');
  protected readonly presets = ACCESS_LEVEL_PRESETS;
  protected readonly elevatedScopes = ELEVATED_SCOPES;
  protected readonly currentUserId = computed(() => this.auth.user()?.id ?? '');

  // Users state
  protected readonly users = signal<AdminUserRecord[]>([]);
  protected readonly usersLoading = signal(false);
  protected readonly usersError = signal<string | null>(null);
  protected readonly userActionNotice = signal<string | null>(null);
  protected readonly userActionError = signal<string | null>(null);
  protected readonly busyUserId = signal<string | null>(null);
  protected readonly userSearch = signal('');
  protected readonly userFilter = signal<UserFilter>('all');

  // Comments moderation state
  protected readonly comments = signal<AdminArticleComment[]>([]);
  protected readonly commentsLoading = signal(false);
  protected readonly commentsError = signal<string | null>(null);
  protected readonly commentFilter = signal<CommentFilter>('all');
  protected readonly busyCommentId = signal<number | null>(null);

  // Edit user panel state
  protected readonly editingUser = signal<AdminUserRecord | null>(null);
  protected readonly editRole = signal<'admin' | 'user'>('user');
  protected readonly editIsActive = signal(true);
  protected readonly editScopes = signal<Set<string>>(new Set());
  protected readonly savingUser = signal(false);
  protected readonly saveMessage = signal<string | null>(null);
  protected readonly saveError = signal<string | null>(null);

  // Health state
  protected readonly healthLoading = signal(false);
  protected readonly contentHealth = signal<ContentSystemHealthSummary | null>(null);
  protected readonly identityHealth = signal<IdentityHealthSummary | null>(null);
  protected readonly healthError = signal<string | null>(null);
  protected readonly fbSyncing = signal(false);
  protected readonly fbSavingSettings = signal(false);
  protected readonly fbSyncNote = signal<string | null>(null);
  protected readonly fbAutoPublish = signal(false);
  protected readonly fbSyncSince = signal('');

  // Audit logs state
  protected readonly auditLogs = signal<CmsAuditLogEntry[]>([]);
  protected readonly auditLoading = signal(false);
  protected readonly auditFilter = signal('all');
  protected readonly auditError = signal<string | null>(null);

  protected readonly userCounts = computed(() => {
    const list = this.users();
    const admins = list.filter((u) => u.role === 'admin').length;
    const staff = list.filter((u) => u.role !== 'admin' && this.hasElevatedScope(u)).length;
    const inactive = list.filter((u) => !u.isActive).length;
    return { total: list.length, admins, staff, inactive };
  });

  protected readonly filteredUsers = computed(() => {
    const query = this.userSearch().trim().toLowerCase();
    const filter = this.userFilter();

    return this.users().filter((u) => {
      if (filter === 'admins' && u.role !== 'admin') return false;
      if (filter === 'staff' && (u.role === 'admin' || !this.hasElevatedScope(u))) return false;
      if (filter === 'users' && (u.role === 'admin' || this.hasElevatedScope(u))) return false;
      if (filter === 'inactive' && u.isActive) return false;

      if (query) {
        return (
          u.username.toLowerCase().includes(query) ||
          u.email.toLowerCase().includes(query)
        );
      }
      return true;
    });
  });

  protected readonly isEditingSelf = computed(() => {
    const target = this.editingUser();
    return Boolean(target && target.id === this.currentUserId());
  });

  protected readonly filteredComments = computed(() => {
    const filter = this.commentFilter();
    return this.comments().filter((c) => {
      if (filter === 'visible') return !c.isHidden;
      if (filter === 'hidden') return Boolean(c.isHidden);
      return true;
    });
  });

  ngOnInit(): void {
    this.loadUsers();
    this.loadComments();
    this.loadHealth();
    this.loadAuditLogs();
  }

  protected setTab(tab: AdminTab): void {
    this.activeTab.set(tab);
    if (tab === 'comments' && !this.comments().length) this.loadComments();
    if (tab === 'health' && !this.contentHealth()) this.loadHealth();
    if (tab === 'audit' && !this.auditLogs().length) this.loadAuditLogs();
  }

  protected loadUsers(): void {
    this.usersLoading.set(true);
    this.usersError.set(null);
    this.adminApi.listUsers().subscribe({
      next: (list) => {
        this.users.set(list);
        this.usersLoading.set(false);
      },
      error: (err) => {
        this.usersLoading.set(false);
        this.usersError.set(err?.error?.message || 'Nie udało się pobrać listy użytkowników.');
      },
    });
  }

  protected openEditUser(user: AdminUserRecord): void {
    this.editingUser.set(user);
    this.editRole.set(user.role);
    this.editIsActive.set(user.isActive);
    this.editScopes.set(new Set(user.scopes));
    this.saveMessage.set(null);
    this.saveError.set(null);
  }

  protected confirmUserEmail(user: AdminUserRecord): void {
    if (this.busyUserId()) return;
    this.busyUserId.set(user.id);
    this.userActionNotice.set(null);
    this.userActionError.set(null);

    this.adminApi.confirmUserEmail(user.id).subscribe({
      next: (updated) => {
        this.busyUserId.set(null);
        this.users.update((list) => list.map((u) => (u.id === updated.id ? updated : u)));
        this.userActionNotice.set(`Ręcznie potwierdzono adres e-mail użytkownika ${updated.username}.`);
        setTimeout(() => this.loadAuditLogs(), 400);
      },
      error: (err) => {
        this.busyUserId.set(null);
        this.userActionError.set(err?.error?.message || 'Nie udało się potwierdzić adresu e-mail.');
      },
    });
  }

  protected resendUserConfirmation(user: AdminUserRecord): void {
    if (this.busyUserId()) return;
    this.busyUserId.set(user.id);
    this.userActionNotice.set(null);
    this.userActionError.set(null);

    this.adminApi.resendUserConfirmation(user.id).subscribe({
      next: (res) => {
        this.busyUserId.set(null);
        this.userActionNotice.set(res.message || `Wysłano ponownie link potwierdzający na ${user.email}.`);
        setTimeout(() => this.loadAuditLogs(), 400);
      },
      error: (err) => {
        this.busyUserId.set(null);
        this.userActionError.set(err?.error?.message || 'Nie udało się wysłać wiadomości potwierdzającej.');
      },
    });
  }

  protected loadComments(): void {
    this.commentsLoading.set(true);
    this.commentsError.set(null);
    this.adminApi.getSnapshot().subscribe({
      next: (snapshot) => {
        this.comments.set(snapshot.articleComments ?? []);
        this.commentsLoading.set(false);
      },
      error: () => {
        this.commentsLoading.set(false);
        this.commentsError.set('Nie udało się pobrać listy komentarzy.');
      },
    });
  }

  protected toggleCommentVisibility(comment: AdminArticleComment): void {
    if (this.busyCommentId()) return;
    const nextHidden = !comment.isHidden;
    this.busyCommentId.set(comment.id);
    this.adminApi.setArticleCommentVisibility(comment.id, nextHidden).subscribe({
      next: () => {
        this.busyCommentId.set(null);
        this.comments.update((list) =>
          list.map((c) => (c.id === comment.id ? { ...c, isHidden: nextHidden } : c)),
        );
        this.loadAuditLogs();
      },
      error: () => {
        this.busyCommentId.set(null);
        this.commentsError.set('Nie udało się zmienić widoczności komentarza.');
      },
    });
  }

  protected deleteComment(comment: AdminArticleComment): void {
    if (this.busyCommentId()) return;
    this.busyCommentId.set(comment.id);
    this.adminApi.deleteArticleComment(comment.id).subscribe({
      next: () => {
        this.busyCommentId.set(null);
        this.comments.update((list) => list.filter((c) => c.id !== comment.id));
        this.loadAuditLogs();
      },
      error: () => {
        this.busyCommentId.set(null);
        this.commentsError.set('Nie udało się usunąć komentarza.');
      },
    });
  }

  protected closeEditUser(): void {
    this.editingUser.set(null);
    this.saveMessage.set(null);
    this.saveError.set(null);
  }

  protected applyPreset(preset: AccessPreset): void {
    if (this.isEditingSelf() && preset.role !== 'admin') return;
    this.editRole.set(preset.role);
    // Preserve any existing social:* scopes when switching presets
    const preservedSocial = [...this.editScopes()].filter((s) => s.startsWith('social:'));
    this.editScopes.set(new Set([...preset.scopes, ...preservedSocial]));
  }

  protected isPresetActive(preset: AccessPreset): boolean {
    if (preset.role === 'admin') {
      return this.editRole() === 'admin';
    }
    if (this.editRole() === 'admin') return false;
    const currentElevated = [...this.editScopes()].filter((s) => ELEVATED_SCOPE_SET.has(s)).sort();
    const presetElevated = preset.scopes.filter((s) => ELEVATED_SCOPE_SET.has(s)).sort();
    return (
      currentElevated.length === presetElevated.length &&
      currentElevated.every((s, idx) => s === presetElevated[idx])
    );
  }

  protected hasEditScope(scope: UserScope): boolean {
    return this.editRole() === 'admin' || this.editScopes().has(scope);
  }

  protected toggleEditScope(scope: UserScope, checked: boolean): void {
    if (this.editRole() === 'admin') return;
    const next = new Set(this.editScopes());
    for (const standard of STANDARD_USER_SCOPES) {
      next.add(standard);
    }
    if (checked) {
      next.add(scope);
    } else {
      next.delete(scope);
    }
    this.editScopes.set(next);
  }

  protected saveUserAccess(): void {
    const target = this.editingUser();
    if (!target || this.savingUser()) return;

    this.savingUser.set(true);
    this.saveMessage.set(null);
    this.saveError.set(null);

    const role = this.editRole();
    const isActive = this.editIsActive();
    const scopes = [...this.editScopes()];

    this.adminApi.updateUserAccess(target.id, { role, scopes, isActive }).subscribe({
      next: (updated) => {
        this.savingUser.set(false);
        this.users.update((list) => list.map((u) => (u.id === updated.id ? updated : u)));
        this.editingUser.set(updated);
        this.saveMessage.set(`Zapisano uprawnienia użytkownika ${updated.username}.`);
        setTimeout(() => this.loadAuditLogs(), 400);
      },
      error: (err) => {
        this.savingUser.set(false);
        this.saveError.set(err?.error?.message || 'Nie udało się zapisać zmian.');
      },
    });
  }

  protected loadHealth(): void {
    this.healthLoading.set(true);
    this.healthError.set(null);

    this.adminApi.getContentSystemHealth().subscribe({
      next: (data) => {
        this.contentHealth.set(data);
        this.fbAutoPublish.set(Boolean(data.facebookSync?.autoPublish));
        this.fbSyncSince.set(data.facebookSync?.syncSince ?? '');
        this.healthLoading.set(false);
      },
      error: () => {
        this.healthLoading.set(false);
        this.healthError.set('Nie udało się pobrać statusu content-api.');
      },
    });

    this.adminApi.getIdentityHealth().subscribe({
      next: (data) => this.identityHealth.set(data),
      error: () => this.identityHealth.set({ service: 'identity-api', status: 'error', database: 'error' }),
    });
  }

  protected saveFacebookSettings(): void {
    if (this.fbSavingSettings()) return;
    this.fbSavingSettings.set(true);
    this.fbSyncNote.set(null);

    this.adminApi
      .updateFacebookSyncSettings({
        autoPublish: this.fbAutoPublish(),
        syncSince: this.fbSyncSince().trim() || null,
      })
      .subscribe({
        next: (updated) => {
          this.fbSavingSettings.set(false);
          this.contentHealth.update((h) => (h ? { ...h, facebookSync: updated } : h));
          this.fbAutoPublish.set(updated.autoPublish);
          this.fbSyncSince.set(updated.syncSince ?? '');
          this.fbSyncNote.set('Zapisano ustawienia synchronizacji Facebooka.');
          this.loadAuditLogs();
        },
        error: () => {
          this.fbSavingSettings.set(false);
          this.fbSyncNote.set('Nie udało się zapisać ustawień synchronizacji.');
        },
      });
  }

  protected triggerFacebookSync(): void {
    if (this.fbSyncing()) return;
    this.fbSyncing.set(true);
    this.fbSyncNote.set(null);

    this.adminApi.syncFacebookPosts().subscribe({
      next: (res) => {
        this.fbSyncing.set(false);
        if (res.error) {
          this.fbSyncNote.set(res.error);
        } else if (res.imported > 0) {
          this.fbSyncNote.set(`Zaimportowano ${res.imported} nowych szkiców z Facebooka.`);
        } else {
          this.fbSyncNote.set('Brak nowych postów do zaimportowania.');
        }
        this.loadHealth();
        this.loadAuditLogs();
      },
      error: () => {
        this.fbSyncing.set(false);
        this.fbSyncNote.set('Nie udało się uruchomić synchronizacji z Facebookiem.');
      },
    });
  }

  protected loadAuditLogs(): void {
    this.auditLoading.set(true);
    this.auditError.set(null);
    this.adminApi.listAuditLogs(this.auditFilter()).subscribe({
      next: (entries) => {
        this.auditLogs.set(entries);
        this.auditLoading.set(false);
      },
      error: () => {
        this.auditLoading.set(false);
        this.auditError.set('Nie udało się pobrać dziennika zdarzeń.');
      },
    });
  }

  protected setAuditFilter(entityType: string): void {
    this.auditFilter.set(entityType);
    this.loadAuditLogs();
  }

  protected hasElevatedScope(user: AdminUserRecord): boolean {
    return user.scopes.some((scope) => ELEVATED_SCOPE_SET.has(scope));
  }

  protected elevatedScopesFor(user: AdminUserRecord): string[] {
    return user.scopes.filter((scope) => ELEVATED_SCOPE_SET.has(scope));
  }

  protected detectPresetLabel(user: AdminUserRecord): string {
    if (user.role === 'admin') return 'Administrator';
    const userElevated = this.elevatedScopesFor(user).sort();
    if (userElevated.length === 0) return 'Użytkownik';

    for (const preset of this.presets) {
      if (preset.role === 'admin') continue;
      const presetElevated = preset.scopes.filter((s) => ELEVATED_SCOPE_SET.has(s)).sort();
      if (
        presetElevated.length === userElevated.length &&
        presetElevated.every((s, idx) => s === userElevated[idx])
      ) {
        return preset.label;
      }
    }

    return 'Własne uprawnienia';
  }

  protected scopeLabel(scope: string): string {
    return ELEVATED_SCOPES.find((item) => item.scope === scope)?.label ?? scope;
  }

  protected formatUptime(seconds?: number): string {
    if (!seconds && seconds !== 0) return '—';
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    if (days > 0) return `${days}d ${hours}h ${mins}m`;
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins} min`;
  }

  protected formatDateTime(value: string | null | undefined): string {
    if (!value) return '—';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '—';
    return new Intl.DateTimeFormat('pl-PL', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(d);
  }
}
