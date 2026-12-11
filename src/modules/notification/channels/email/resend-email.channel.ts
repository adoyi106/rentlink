import { Injectable, Logger } from "@nestjs/common";
import { NotificationChannelStrategy, NotificationPayload } from "../notification-channel.interface";
import { AppError } from "src/shared/errors/app-erro";
import { ErrorCode } from "src/shared/errors/erros-codes";
import configuration from "src/libs/configuration";

@Injectable()
export class ResendEmailChannel implements NotificationChannelStrategy{
    private readonly logger = new Logger(ResendEmailChannel.name);

    async send(payload: NotificationPayload): Promise<void> {
        if (!payload.to){
            throw new AppError(ErrorCode.BadRequest, `Email channel requires a "to" address`);
        }

        const {apiKey, fromEmail, senderName} = configuration().resend;

        const response = await fetch(`https://api.resend.com/emails`, {
            method:'POST',
            headers: {
                Authorization: `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                from: `\"${senderName}\" <${fromEmail}>`,
                to: payload.to,
                subject: payload.title,
                html: payload.body
            })
        })

        if (!response.ok) {
            const errorBody = await response.text();
            throw new AppError(ErrorCode.DependencyFailure, `Resend email send failed (${response.status}): ${errorBody}`);
        }

        const body = (await response.json()) as { id?: string };
        this.logger.log(`Resend accepted email to ${payload.to} — id: ${body.id ?? 'unknown'}`);
    }
}
