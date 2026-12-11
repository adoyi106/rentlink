import { Controller, Delete, Req, Response } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserService } from './users.service';
import { ResponseFormat } from 'src/shared/utils/ResponseFormat';
import { ApiDataResponse, ApiStandardErrors } from 'src/shared/swagger/api-response.decorators';
import { MessageDataDto } from 'src/shared/swagger/envelope.dto';

@ApiTags('Users')
@ApiBearerAuth('JWT')
@ApiStandardErrors()
@Controller('users')
export class UsersController {
    constructor(private readonly userService: UserService) {}

    @Delete('me')
    @ApiOperation({ summary: 'Delete the authenticated user\'s account' })
    @ApiDataResponse(MessageDataDto)
    async deleteAccount(@Req() req, @Response() res) {
        const response = await this.userService.deleteAccount(req.user.sub);
        return ResponseFormat.successResponse(res, response, 'Account deleted successfully');
    }
}
