export interface NotificationPayload {
  userId: string;
  to?: string;
  title: string;
  body: string;
  templateData?: Record<string, unknown>;
}

export interface NotificationChannelStrategy {
  send(payload: NotificationPayload): Promise<void>;
}
