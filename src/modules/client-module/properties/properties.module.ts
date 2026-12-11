import { Module } from "@nestjs/common";
import { MulterModule } from "@nestjs/platform-express";
import { memoryStorage } from "multer";
import { PropertiesController } from "./properties.controller";
import { UnitsController } from "./units.controller";
import { PropertiesService } from "./properties.service";
import { UnitsService } from "./units.service";
import { SearchController } from "./search.controller";
import { TenantApplicationsController } from "./tenant-applications.controller";
import { LandlordApplicationsController } from "./landlord-applications.controller";
import { ApplicationsService } from "./applications.service";
import { ReviewsController } from "./reviews.controller";
import { ReviewsService } from "./reviews.service";

@Module({
    imports: [MulterModule.register({ storage: memoryStorage() })],
    controllers: [
        PropertiesController,
        UnitsController,
        SearchController,
        TenantApplicationsController,
        LandlordApplicationsController,
        ReviewsController,
    ],
    providers: [PropertiesService, UnitsService, ApplicationsService, ReviewsService],
})
export class PropertiesModule {}
