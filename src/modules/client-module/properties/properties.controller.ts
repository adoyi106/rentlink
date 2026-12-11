import { Body, Controller, Get, Param, Patch, Post, Req, Response } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { PropertiesService } from "./properties.service";
import { UnitsService } from "./units.service";
import { CreatePropertyDto } from "./dto/create-property.dto";
import { UpdatePropertyDto } from "./dto/update-property.dto";
import { CreateUnitDto } from "./dto/create-unit.dto";
import { GeocodePreviewDto } from "./dto/geocode-preview.dto";
import { ResponseFormat } from "src/shared/utils/ResponseFormat";
import { Roles } from "src/shared/decorators/roles.decorator";
import { SystemUsers } from "src/shared/enum/users.enum";
import { ApiDataResponse, ApiStandardErrors } from "src/shared/swagger/api-response.decorators";
import {
    GeocodeResultResponseDto,
    PropertyResponseDto,
    PropertySummaryResponseDto,
} from "./dto/responses/property.response.dto";
import { UnitDetailResponseDto, UnitResponseDto } from "./dto/responses/unit.response.dto";

@ApiTags('Landlord properties')
@ApiBearerAuth('JWT')
@ApiStandardErrors({ roles: true })
@Roles(SystemUsers.Landlord)
@Controller('properties')
export class PropertiesController {
    constructor(
        private readonly propertiesService: PropertiesService,
        private readonly unitsService: UnitsService,
    ) {}

    @Post()
    @ApiOperation({ summary: 'Create a property (the address is geocoded automatically)' })
    @ApiDataResponse(PropertyResponseDto)
    async create(@Req() req, @Body() dto: CreatePropertyDto, @Response() res) {
        const result = await this.propertiesService.create(req.user.sub, dto);
        return ResponseFormat.successResponse(res, result, 'success');
    }

    @Post('geocode-preview')
    @ApiOperation({ summary: 'Preview the coordinates for an address. If the address is not found, the response has no `data`.' })
    @ApiDataResponse(GeocodeResultResponseDto)
    async geocodePreview(@Body() dto: GeocodePreviewDto, @Response() res) {
        const result = await this.propertiesService.previewGeocode(dto.address);
        return ResponseFormat.successResponse(res, result, 'success');
    }

    @Get('mine')
    @ApiOperation({ summary: "The signed-in landlord's properties, newest first" })
    @ApiDataResponse(PropertySummaryResponseDto, { isArray: true })
    async findMine(@Req() req, @Response() res) {
        const result = await this.propertiesService.findMine(req.user.sub);
        return ResponseFormat.successResponse(res, result, 'success');
    }

    @Get(':publicId')
    @ApiOperation({ summary: 'One of your properties' })
    @ApiDataResponse(PropertySummaryResponseDto)
    async findOne(@Req() req, @Param('publicId') publicId: string, @Response() res) {
        const result = await this.propertiesService.findOne(req.user.sub, publicId);
        return ResponseFormat.successResponse(res, result, 'success');
    }

    @Patch(':publicId')
    @ApiOperation({ summary: 'Update a property. latitude and longitude must be sent together.' })
    @ApiDataResponse(PropertyResponseDto)
    async update(@Req() req, @Param('publicId') publicId: string, @Body() dto: UpdatePropertyDto, @Response() res) {
        const result = await this.propertiesService.update(req.user.sub, publicId, dto);
        return ResponseFormat.successResponse(res, result, 'success');
    }

    @Post(':publicId/publish')
    @ApiOperation({ summary: 'Publish a property' })
    @ApiDataResponse(PropertyResponseDto)
    async publish(@Req() req, @Param('publicId') publicId: string, @Response() res) {
        const result = await this.propertiesService.publish(req.user.sub, publicId);
        return ResponseFormat.successResponse(res, result, 'Property published');
    }

    @Post(':publicId/units')
    @ApiOperation({ summary: 'Add a unit to a property' })
    @ApiDataResponse(UnitResponseDto)
    async createUnit(@Req() req, @Param('publicId') publicId: string, @Body() dto: CreateUnitDto, @Response() res) {
        const result = await this.unitsService.create(req.user.sub, publicId, dto);
        return ResponseFormat.successResponse(res, result, 'success');
    }

    @Get(':publicId/units')
    @ApiOperation({ summary: "A property's units with their fees and media" })
    @ApiDataResponse(UnitDetailResponseDto, { isArray: true })
    async findUnits(@Req() req, @Param('publicId') publicId: string, @Response() res) {
        const result = await this.unitsService.findByProperty(req.user.sub, publicId);
        return ResponseFormat.successResponse(res, result, 'success');
    }
}
