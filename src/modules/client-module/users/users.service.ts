import { Injectable } from "@nestjs/common";
import { PrismaService } from "src/modules/db/prisma.service";
import { TokenService } from "../auth/token/token.service";
import { AppError } from "src/shared/errors/app-erro";
import { ErrorCode } from "src/shared/errors/erros-codes";

@Injectable()
export class UserService{
    constructor(
        private readonly prisma: PrismaService,
        private readonly tokenService: TokenService,
    ) {}

    async deleteAccount(userId: string) {
        const user = await this.prisma.user.findUnique({ where: { publicId: userId } });
        if (!user) {
            throw new AppError(ErrorCode.NotFound, 'Account not found');
        }

        await this.prisma.user.update({
            where: { id: user.id },
            data: { isDeleted: true, deletedAt: new Date(), isActive: false },
        });

        // Deleting the account ends every session everywhere, not just this device.
        await this.tokenService.revokeAllSessions(user.id);

        return { message: 'Account deleted successfully' };
    }
}
