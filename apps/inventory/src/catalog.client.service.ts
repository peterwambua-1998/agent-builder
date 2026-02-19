import { Injectable, NotFoundException, Inject, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout, catchError } from 'rxjs';
import { of } from 'rxjs';

@Injectable()
export class CatalogServiceClient {
    private readonly logger = new Logger(CatalogServiceClient.name);

    constructor(
        @Inject('CATALOG_SERVICE') private readonly catalogClient: ClientProxy
    ) {}

    async validateProductVariant(variantId: string): Promise<boolean> {
        try {
            const result = await firstValueFrom(
                this.catalogClient
                    .send('crm.catalog.validate_product_variant', { variantId })
                    .pipe(
                        timeout(5000), // 5 second timeout
                        catchError((error) => {
                            this.logger.error(
                                `Failed to validate variant ${variantId}:`,
                                error
                            );
                            return of({ exists: false, valid: false });
                        })
                    )
            );
            return result.exists && result.valid;
        } catch (error) {
            this.logger.error(`Error validating variant ${variantId}:`, error);
            return false;
        }
    }

    async validateProject(projectId: string): Promise<boolean> {
        try {
            const result = await firstValueFrom(
                this.catalogClient
                    .send('crm.catalog.validate_project', { projectId })
                    .pipe(
                        timeout(5000),
                        catchError((error) => {
                            this.logger.error(
                                `Failed to validate project ${projectId}:`,
                                error
                            );
                            return of({ exists: false, valid: false });
                        })
                    )
            );
            return result.exists && result.valid;
        } catch (error) {
            this.logger.error(`Error validating project ${projectId}:`, error);
            return false;
        }
    }

    async getProductVariant(variantId: string): Promise<any> {
        try {
            const result = await firstValueFrom(
                this.catalogClient
                    .send('crm.catalog.get_product_variant_by_id', variantId)
                    .pipe(
                        timeout(5000),
                        catchError((error) => {
                            this.logger.error(
                                `Failed to get variant ${variantId}:`,
                                error
                            );
                            return of(null);
                        })
                    )
            );
            return result;
        } catch (error) {
            this.logger.error(`Error getting variant ${variantId}:`, error);
            return null;
        }
    }

    async getMultipleProductVariants(
        variantIds: string[]
    ): Promise<Record<string, any>> {
        try {
            const result = await firstValueFrom(
                this.catalogClient
                    .send('crm.catalog.get_multiple_variants', { variantIds })
                    .pipe(
                        timeout(10000),
                        catchError((error) => {
                            this.logger.error(`Failed to get variants:`, error);
                            return of({ variants: [], success: false });
                        })
                    )
            );

            if (!result.success) {
                return {};
            }

            const variantMap: Record<string, any> = {};
            result.variants?.forEach((variant: any) => {
                variantMap[variant.id] = variant;
            });

            return variantMap;
        } catch (error) {
            this.logger.error('Error getting multiple variants:', error);
            return {};
        }
    }

    // Optional: Batch validation for better performance
    async validateMultipleVariants(
        variantIds: string[]
    ): Promise<Record<string, boolean>> {
        try {
            const result = await firstValueFrom(
                this.catalogClient
                    .send('crm.catalog.validate_multiple_variants', {
                        variantIds
                    })
                    .pipe(
                        timeout(10000), // 10 second timeout for batch
                        catchError((error) => {
                            this.logger.error(
                                `Failed to validate variants:`,
                                error
                            );
                            return of({ results: [], success: false });
                        })
                    )
            );

            if (!result.success) {
                return variantIds.reduce(
                    (acc, id) => ({ ...acc, [id]: false }),
                    {}
                );
            }

            const validationMap: Record<string, boolean> = {};
            result.results?.forEach((item: any) => {
                validationMap[item.variantId] = item.exists && item.valid;
            });

            return validationMap;
        } catch (error) {
            this.logger.error('Error validating multiple variants:', error);
            return variantIds.reduce(
                (acc, id) => ({ ...acc, [id]: false }),
                {}
            );
        }
    }
}
