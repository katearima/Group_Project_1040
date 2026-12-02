import { randomUUID } from "node:crypto";
import { type Persistence, plain } from "../persistence.ts";

export type User = string;
export type Notification = string;
export type NotificationStatus = "UNREAD" | "READ" | "DISMISSED";

export interface NotificationRecord {
  notification: Notification;
  recipient: User;
  /** Whose activity caused it; empty for notifications saved before actors were recorded. */
  actor: User;
  message: string;
  /** A short excerpt shown under the message; empty for none. */
  preview: string;
  link: string;
  createdAt: Date;
  status: NotificationStatus;
}

export interface NotifyingDependencies {
  /** Source of fresh opaque Notification identities. */
  freshNotification?: () => Notification;
  /** Notifications to start from, in creation order. */
  initial?: Iterable<NotificationRecord>;
  /** Keeps notifications across restarts; its saved state replaces `initial`. */
  persistence?: Persistence<{ notifications: NotificationRecord[] }>;
}

export const EMPTY_MESSAGE_DETAIL = "A notification message must not be empty.";
export const READ_TARGET_NOT_FOUND_DETAIL = "No such notification.";
export const READ_TARGET_DISMISSED_DETAIL = "This notification has been dismissed.";
export const DISMISS_TARGET_NOT_FOUND_DETAIL = "No such notification.";

/** Refusal EMPTY_MESSAGE. */
export class EmptyMessage extends Error {}
/** Refusal READ_TARGET_NOT_FOUND. */
export class ReadTargetNotFound extends Error {}
/** Refusal READ_TARGET_DISMISSED. */
export class ReadTargetDismissed extends Error {}
/** Refusal DISMISS_TARGET_NOT_FOUND. */
export class DismissTargetNotFound extends Error {}

const NOTIFICATION_ID_ATTEMPTS = 32;

interface StoredNotification extends NotificationRecord {
  /** Creation position; breaks ties between equal createdAt values. */
  position: number;
}

function newestFirst(a: StoredNotification, b: StoredNotification): number {
  return b.createdAt.getTime() - a.createdAt.getTime() || b.position - a.position;
}

export class NotifyingConcept {
  #notifications = new Map<Notification, StoredNotification>();
  #nextPosition = 0;
  #freshNotification: () => Notification;

  readonly #persistence: Persistence<{ notifications: NotificationRecord[] }> | undefined;

  constructor({ freshNotification = randomUUID, initial = [], persistence }: NotifyingDependencies = {}) {
    this.#freshNotification = freshNotification;
    this.#persistence = persistence;
    for (const record of persistence?.initial?.notifications ?? initial) {
      // Records saved before actors and previews existed get empty ones.
      this.#store({ ...record, actor: record.actor ?? "", preview: record.preview ?? "", createdAt: new Date(record.createdAt.getTime()) });
    }
  }

  notify({
    recipient,
    actor,
    message,
    preview,
    link,
    createdAt,
  }: {
    recipient: User;
    actor: User;
    message: string;
    preview: string;
    link: string;
    createdAt: Date;
  }): { notification: Notification } {
    // Text containing only whitespace counts as empty (team product design).
    if (message.trim().length === 0) throw new EmptyMessage(EMPTY_MESSAGE_DETAIL);
    const notification = this.#allocate();
    this.#store({
      notification,
      recipient,
      actor,
      message,
      preview,
      link,
      createdAt: new Date(createdAt.getTime()),
      status: "UNREAD",
    });
    this.#changed();
    return { notification };
  }

  markAsRead({
    user,
    notification,
  }: {
    user: User;
    notification: Notification;
  }): { notification: Notification } {
    const found = this.#notifications.get(notification);
    if (found === undefined || found.recipient !== user) {
      throw new ReadTargetNotFound(READ_TARGET_NOT_FOUND_DETAIL);
    }
    if (found.status === "DISMISSED") throw new ReadTargetDismissed(READ_TARGET_DISMISSED_DETAIL);
    found.status = "READ";
    this.#changed();
    return { notification };
  }

  dismissNotification({
    user,
    notification,
  }: {
    user: User;
    notification: Notification;
  }): { notification: Notification } {
    const found = this.#notifications.get(notification);
    if (found === undefined || found.recipient !== user) {
      throw new DismissTargetNotFound(DISMISS_TARGET_NOT_FOUND_DETAIL);
    }
    found.status = "DISMISSED";
    this.#changed();
    return { notification };
  }

  _getNotifications({ user }: { user: User }): Array<{
    notification: Notification;
    actor: User;
    message: string;
    preview: string;
    link: string;
    createdAt: Date;
    status: NotificationStatus;
  }> {
    return this.#inbox(user, (status) => status !== "DISMISSED").map(
      ({ notification, actor, message, preview, link, createdAt, status }) => ({
        notification,
        actor,
        message,
        preview,
        link,
        createdAt: new Date(createdAt.getTime()),
        status,
      }),
    );
  }

  _getUnreadNotifications({ user }: { user: User }): Array<{
    notification: Notification;
    actor: User;
    message: string;
    preview: string;
    link: string;
    createdAt: Date;
  }> {
    return this.#inbox(user, (status) => status === "UNREAD").map(
      ({ notification, actor, message, preview, link, createdAt }) => ({
        notification,
        actor,
        message,
        preview,
        link,
        createdAt: new Date(createdAt.getTime()),
      }),
    );
  }

  #inbox(user: User, include: (status: NotificationStatus) => boolean): StoredNotification[] {
    const rows: StoredNotification[] = [];
    for (const stored of this.#notifications.values()) {
      if (stored.recipient === user && include(stored.status)) rows.push(stored);
    }
    return rows.sort(newestFirst);
  }

  #changed(): void {
    if (this.#persistence === undefined) return;
    const records = [...this.#notifications.values()]
      .sort((a, b) => a.position - b.position)
      .map(({ position: _position, ...record }) => record);
    this.#persistence.save({ notifications: plain(records) });
  }

  #allocate(): Notification {
    for (let attempt = 0; attempt < NOTIFICATION_ID_ATTEMPTS; attempt += 1) {
      const notification = this.#freshNotification();
      if (!this.#notifications.has(notification)) return notification;
    }
    throw new Error("The notification identity source repeatedly returned an existing value.");
  }

  #store(record: NotificationRecord): void {
    this.#notifications.set(record.notification, { ...record, position: this.#nextPosition });
    this.#nextPosition += 1;
  }
}
