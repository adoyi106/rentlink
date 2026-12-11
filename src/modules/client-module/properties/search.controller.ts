import { Controller, Get, Param, Query, Response } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { UnitsService } from "./units.service";
import { Public } from "src/shared/decorators/public.decorator";
import { SearchUnitsDto } from "./dto/search-units.dto";
import { ResponseFormat } from "src/shared/utils/ResponseFormat";
import { Amenity } from "@prisma/client";
import {
    ApiDataResponse,
    ApiDataSchemaResponse,
    ApiPaginatedResponse,
    ApiStandardErrors,
} from "src/shared/swagger/api-response.decorators";
import { ListingDetailResponseDto, SearchResultResponseDto } from "./dto/responses/listing.response.dto";


@ApiTags('Search & listings')
@ApiStandardErrors()
@Controller('search')
export class SearchController {
    constructor (private readonly unitsService: UnitsService) {}


    @Public()
    @Get('search')
    @ApiOperation({ summary: 'Search published listings' })
    @ApiPaginatedResponse(SearchResultResponseDto)
    async search(@Query() dto: SearchUnitsDto, @Response() res){
        const result = await this.unitsService.search(dto);
        return ResponseFormat.successResponse(res, result, 'success');
    }

    /** Public listing detail page: full unit + property info, itemised costs and the exact location. */
    @Public()
    @Get('units/:publicId')
    @ApiOperation({ summary: 'Listing details: everything about a published unit, its costs, property location and landlord' })
    @ApiDataResponse(ListingDetailResponseDto)
    async findListing(@Param('publicId') publicId: string, @Response() res) {
        const result = await this.unitsService.findPublicListing(publicId);
        return ResponseFormat.successResponse(res, result, 'success');
    }

       @Get('amenities')
    @ApiBearerAuth('JWT')
    @ApiOperation({ summary: 'All amenity values (requires a token)' })
    @ApiDataSchemaResponse({ type: 'array', items: { type: 'string', enum: Object.values(Amenity) } })
    getAmenities(@Response() res) {
        return ResponseFormat.successResponse(res, Object.values(Amenity), 'success');
    }
}
