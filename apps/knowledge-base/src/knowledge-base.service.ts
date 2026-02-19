import {
    Injectable,
    OnModuleInit,
    Logger,
    Inject,
    BadRequestException
} from '@nestjs/common';
import { splitDocuments } from './documents/document.splitter';
import { loadDocument } from './documents/document.loader';
import { loadCleanedWebPages } from './web/web.loader';
import { loadText } from './text/text.loader';
import { VECTOR_STORE, KnowledgeBaseVectorStoreService } from './vector/vectorstore';
import { Document } from '@langchain/core/documents';
import { FilePathDto, webDto, TextDto } from './dto/create.dto';
import { image2text } from './images/image.loader';
import { video2Text } from './video/video.loader';
import { audio2Text } from './audio/audio.loader';
import { InjectModel } from '@nestjs/sequelize';
import { DataSource } from './models/dataSource.model';
import { DataSourceDocument } from './models/dataSourceDocument.model';
import { CreateDataSourceDto } from './dto/create-document.dto';
import { PGVectorStore } from '@langchain/community/vectorstores/pgvector';
import { convertPDF2Image } from './documents/pdf2Image';
import * as fs from 'fs/promises';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { loadSitemapUrls } from './sitemap/sitemap.loader';


@Injectable()
export class KnowledgeBaseService implements OnModuleInit {
    private readonly logger = new Logger(KnowledgeBaseService.name); // Named logger

    constructor(
        @InjectModel(DataSource) private dataSourceModel: typeof DataSource,
        @InjectModel(DataSourceDocument)
        private dataSourceDocumentModel: typeof DataSourceDocument,
        @Inject(VECTOR_STORE) private readonly vectorStoreService: KnowledgeBaseVectorStoreService

    ) { }

    async onModuleInit() {
        this.logger.log('Vector store service initialized');
    }

    async markDataSourceFailed(
        dataSourceId: string,
        errorMessage: string
    ) {
        const dataSource = await this.dataSourceModel.findByPk(dataSourceId);

        if (!dataSource) return;

        await dataSource.update({
            status: 'failed',
        });

        this.logger.error(
            `DataSource ${dataSourceId} marked as failed: ${errorMessage}`
        );
    }



    async query(
        query: string,
        userId: string = 'SYSTEM',
        knowledgeBaseIds?: string[]
    ) {
        this.logger.log(`Querying vector store with: ${query}`);

        const store = await this.vectorStoreService.getStore(userId);

        const filter = knowledgeBaseIds?.length
            ? { sourceId: { in: knowledgeBaseIds } } // ✅ FIX
            : undefined;

        const results = await store.similaritySearch(
            query,
            5,
            filter
        );

        this.logger.log(`Query results: ${results.length} results found`);
        return results;
    }

    async documentsFromFile(
        filePath: string,
        dataSourceId: string,
        userId: string,
        characterLimit: number | null,
        jobId: string,
        projectId: string
    ) {
        console.log({ filePath, dataSourceId, userId, characterLimit, jobId });

        const document = await this.dataSourceDocumentModel.create({
            dataSourceId,
            type: 'document',
            documentUrl: filePath,
            jobId
        });
        console.log(`datasoucedocument created ${document.id}`)
        const docs: Document[] = await loadDocument(filePath, characterLimit);

        const docsWithUserId = docs.map((doc) => ({
            ...doc,
            metadata: {
                ...doc.metadata,
                userId,
                sourceId: dataSourceId,
                documentId: document.id,
                projectId
            }
        }));

        this.logger.log(`Loaded documents: ${docs.length} documents loaded`);

        await this.splitEmbedStore(docsWithUserId, userId);

        const dataSource = await this.dataSourceModel.findByPk(dataSourceId);

        if (dataSource) {
            await dataSource.update({ ...dataSource, status: 'processed' });
        }

        return 'Documents loaded successfully';
    }

    async documentsFromWeb(
        url: string,
        dataSourceId: string,
        userId: string,
        characterLimit: number,
        type: 'sitemap' | 'web' | 'link' = 'web',
        jobId: string,
        projectId: string
    ) {
        const document = await this.dataSourceDocumentModel.create({
            dataSourceId,
            type,
            webUrl: url,
            jobId
        });
        console.log({ type, dataSourceId })
        const docs = await (type === 'sitemap'
            ? loadSitemapUrls(url, characterLimit)
            : loadCleanedWebPages(url, characterLimit)
        );

        this.logger.log(
            `Loaded ${type} documents: ${docs.length} documents loaded`
        );
        const docsWithUserId = docs.map((doc) => ({
            ...doc,
            metadata: {
                ...doc.metadata,
                userId,
                sourceId: dataSourceId,
                documentId: document.id,
                projectId
            }
        }));
        await this.splitEmbedStore(docsWithUserId, userId);
        const dataSource = await this.dataSourceModel.findByPk(dataSourceId);

        if (dataSource) {
            await dataSource.update({ ...dataSource, status: 'processed' });
        }

        return `${type} embedded successfully`;
    }

    async documentsFromText(
        dto: TextDto,
        userId: string,
        dataSourceId: string,
        jobId: string,
        projectId: string
    ) {
        //create dataSourceDocument
        const dataSourceDocument = await this.dataSourceDocumentModel.create({
            dataSourceId: dataSourceId,
            type: 'text',
            textSource: dto.text,
            jobId
        });
        const docs = await loadText(
            dto.text,
            userId,
            dataSourceDocument.id,
            dataSourceId,
            projectId
        );
        this.logger.log(
            `Loaded text documents: ${docs.length} documents loaded`
        );
        await this.splitEmbedStore(docs, userId);
        const dataSource = await this.dataSourceModel.findByPk(dataSourceId);

        if (dataSource) {
            await dataSource.update({ ...dataSource, status: 'processed' });
        }
        return 'Text embedded successfully';
    }

    async documentFromScannedPdf(
        pdfPath: string,
        dataSourceId: string,
        userId: string,
        characterLimit: number,
        jobId: string,
        projectId: string
    ) {
        this.logger.log(`Starting PDF to image conversion: ${pdfPath}`);

        const images = await convertPDF2Image(pdfPath);

        // Ensure storage folder exists
        const serviceFolder = path.join(
            process.cwd(),
            'uploads/scannedPdf/images'
        );
        await fs.mkdir(serviceFolder, { recursive: true });

        // Process images one by one
        for (const img of images) {
            const ext = path.extname(img.name) || '.jpg'; // default to jpg
            const tempPath = path.join(serviceFolder, `${uuidv4()}${ext}`);

            // Copy image to uploads folder
            await fs.copyFile(img.path, tempPath);

            this.logger.log(
                `Processing scanned image ${img.name} for OCR at path ${tempPath}`
            );

            await this.documentFromImage(
                tempPath,
                dataSourceId,
                userId,
                characterLimit,
                jobId,
                projectId
            );
        }

        this.logger.log(`All images processed for PDF: ${pdfPath}`);
        return 'PDF processed and embedded successfully';
    }

    async documentFromImage(
        image: string,
        dataSourceId: string,
        userId: string,
        characterLimit: number,
        jobId: string,
        projectId: string
    ) {
        this.logger.log(`Starting image OCR: ${image}`);
        const document = await this.dataSourceDocumentModel.create({
            dataSourceId,
            type: 'image',
            imageUrl: image,
            jobId,
        });
        const docs = await image2text(image, characterLimit);

        const docsWithUserId = docs.map((doc) => ({
            ...doc,
            metadata: {
                ...doc.metadata,
                userId,
                sourceId: dataSourceId,
                documentId: document.id,
                projectId
            }
        }));
        await this.splitEmbedStore(docsWithUserId, userId);
        this.logger.log(`Image processing complete: ${image}`);
        const dataSource = await this.dataSourceModel.findByPk(dataSourceId);

        if (dataSource) {
            await dataSource.update({ ...dataSource, status: 'processed' });
        }
        return 'Image embedded successfully';
    }

    async documentFromAudio(
        audio: string,
        dataSourceId: string,
        userId: string,
        characterLimit: number,
        jobId: string,
        projectId: string
    ) {
        const document = await this.dataSourceDocumentModel.create({
            dataSourceId,
            type: 'audio',
            audioUrl: audio,
            jobId
        });
        const docs = await audio2Text(audio, characterLimit);
        const docsWithUserId = docs.map((doc) => ({
            ...doc,
            metadata: {
                ...doc.metadata,
                userId,
                sourceId: dataSourceId,
                documentId: document.id,
                projectId
            }
        }));
        await this.splitEmbedStore(docsWithUserId, userId);
        const dataSource = await this.dataSourceModel.findByPk(dataSourceId);

        if (dataSource) {
            await dataSource.update({ ...dataSource, status: 'processed' });
        }
        this.logger.log(`Audio processing complete: ${audio}`);

        return 'Audio processing complete';
    }

    async documentFromVideo(
        video: string,
        dataSourceId: string,
        userId: string,
        characterLimit: number,
        jobId: string,
        projectId: string
    ) {
        this.logger.log(`Starting video transcription: ${video}`);
        const document = await this.dataSourceDocumentModel.create({
            dataSourceId,
            type: 'video',
            videoUrl: video,
            jobId
        });
        const docs = await video2Text(video, characterLimit);

        const docsWithUserId = docs.map((doc) => ({
            ...doc,
            metadata: {
                ...doc.metadata,
                userId,
                sourceId: dataSourceId,
                documentId: document.id,
                projectId
            }
        }));
        await this.splitEmbedStore(docsWithUserId, userId);
        const dataSource = await this.dataSourceModel.findByPk(dataSourceId);

        if (dataSource) {
            await dataSource.update({ ...dataSource, status: 'processed' });
        }
        this.logger.log(`Video processing complete: ${video}`);
        return 'Video processing complete';
    }

    async deleteAllmyEmbeding(userId: string) {
        this.logger.log(`Starting re-embedding all documents for user: ${userId}`);

        const store = await this.vectorStoreService.getStore(userId);
        await store.delete({ filter: { userId } });

        this.logger.log(`All embeddings deleted for user: ${userId}`);
        return 'All embeddings deleted successfully';
    }

    async createDataSource(payload: {
        userId: string;
        projectId: string;
        title: string;
        fileId?: string;
        pageToken?: string;
        lastRevisionId?: string;
    }): Promise<DataSource> {
        try {
            const {
                userId,
                projectId,
                fileId,
                pageToken,
                lastRevisionId,
                title
            } = payload;

            const dataSource = await this.dataSourceModel.create({
                projectId,
                userId,
                title,
                fileId,
                pageToken,
                lastRevisionId
            });
            console.log('Created data source:', dataSource);
            return dataSource;
        } catch (error) {
            throw error;
        }
    }

    async updateDataSourceStatus(payload: {
        id: string;
        status: string;
    }): Promise<DataSource | null> {
        try {
            const { id, status } = payload;

            const dataSource =
                await this.dataSourceModel.findByPk<DataSource>(id);
            if (dataSource) {
                dataSource.update({ ...dataSource, status });
            }

            return dataSource;
        } catch (error) {
            throw error;
        }
    }

    async queryDocuments(query: {
        userId: string;
        fileId: string;
        projectId: string;
    }): Promise<DataSource | null> {
        const { userId, fileId, projectId } = query;
        try {
            const dataSource = await this.dataSourceModel.findOne<DataSource>({
                where: { userId, fileId, projectId }
            });

            return dataSource;
        } catch (error) {
            throw error;
        }
    }

    async getUserDocuments(query: {
        userId: string;
        projectId: string;
    }): Promise<DataSource[]> {
        const { userId, projectId } = query;
        try {
            const dataSources = await this.dataSourceModel.findAll<DataSource>({
                where: { userId: userId, projectId },
                attributes: [
                    'id',
                    'title',
                    'status',
                    'createdAt',
                    'fileId',
                    'userId'
                ],
                include: [{ model: DataSourceDocument }]
            });

            return dataSources;
        } catch (error) {
            throw error;
        }
    }

    async getDocument(query: { id: string }): Promise<DataSource | null> {
        const { id } = query;
        try {
            const dataSource =
                await this.dataSourceModel.findByPk<DataSource>(id);
            return dataSource;
        } catch (error) {
            throw error;
        }
    }

    async splitEmbedStore(docs: Document[], userId: string) {
        const splits = await splitDocuments(docs);
        this.logger.log(`Split documents: ${splits.length} documents split`);
        const store = await this.vectorStoreService.getStore(userId);
        await store.addDocuments(splits);
        this.logger.log('Documents stored in vector store');
    }

    async embedProduct(productData: any, userId: string, projectId: string) {
        this.logger.log(
            `Starting product embedding for product: ${productData.id}`
        );

        const productDocument = this.serializeProductToDocument(
            productData,
            userId,
            projectId
        );
        const productDocuments = [productDocument];

        await this.splitEmbedStore(productDocuments, userId);

        this.logger.log(
            `Product embedding completed for product: ${productData.id}`
        );
        return 'Product embedded successfully';
    }

    async embedProducts(products: any[], userId: string, projectId: string) {
        this.logger.log(
            `Starting batch product embedding for ${products.length} products`
        );

        const productDocuments = products.map((product) =>
            this.serializeProductToDocument(product, userId, projectId)
        );

        console.log('product document', productDocuments);


        await this.splitEmbedStore(productDocuments, userId);

        this.logger.log(
            `Batch product embedding completed for ${products.length} products`
        );
        return 'Products embedded successfully';
    }

    async reEmbedProduct(productData: any, userId: string, projectId: string) {
        this.logger.log(`Re-embedding product: ${productData}`);

        // Remove existing embeddings for this product
        await this.removeProductEmbeddings(productData.id, userId);

        // Add new embedding
        await this.embedProduct(productData, userId, projectId);

        this.logger.log(
            `Product re-embedding completed for product: ${productData.id}`
        );
        return 'Product re-embedded successfully';
    }

    async deleteKnowledgeBase(
        userId: string,
        dataSourceId: string,
        status?: string
    ) {
        try {
            this.logger.log(
                `Deleting knowledge base for dataSourceId: ${dataSourceId}`
            );

            await this.deleteDataSource(dataSourceId);

            if (status === 'processed') {
                // Fire-and-forget, but logged
                this.removeProductEmbeddings('null', userId, dataSourceId).catch(
                    (error) => {
                        this.logger.error(
                            `Error removing embeddings for dataSourceId: ${dataSourceId} - ${error.message}`
                        );
                    }
                );
            }

            this.logger.log(
                `Knowledge base deleted for dataSourceId: ${dataSourceId}`
            );

            return 'Knowledge base deleted successfully';
        } catch (error) {
            this.logger.error(
                `Error deleting knowledge base for dataSourceId: ${dataSourceId} - ${error.message}`
            );

            throw new BadRequestException('Error deleting knowledge base');
        }
    }


    async deleteDataSource(dataSourceId: string) {
        await this.dataSourceDocumentModel.destroy({
            where: { dataSourceId }
        });

        await this.dataSourceModel.destroy({
            where: { id: dataSourceId }
        });

        this.logger.warn(`DataSource ${dataSourceId} deleted`);

    }


    async removeProductEmbeddings(productId: string, userId: string, dataSourceId?: string) {
        try {
            this.logger.log(`Removing embeddings for product: ${productId}`);

            const store = await this.vectorStoreService.getStore(userId);


            const filter: Record<string, string | number | boolean> = {};

            if (dataSourceId) {
                filter.sourceId = dataSourceId; // Only this property exists
            } else {
                filter.productId = productId;   // Only this property exists
            }

            let deletedDocs = await store.delete({
                filter: filter
            });

            this.logger.warn(
                `Product embedding removal not yet implemented for product: ${deletedDocs}`
            );

            return 'Product embeddings removal logged';
        } catch (error) {
            this.logger.error(
                `Error removing product embeddings for product: ${productId} - ${error.message}`
            );
            throw new BadRequestException('Error removing product embeddings');
        }
    }


    private serializeProductToDocument(
        productData: any,
        userId: string,
        projectId: string
    ): Document {
        // Extract product information
        console.log('product data', productData)
        const {
            id,
            name,
            description,
            shortDescription,
            brand,
            basePrice,
            discountPrice,
            productCode,
            productType,
            status,
            weight,
            weightUnit,
            dimensions,
            ProductVariants = [],
            Categories = [],
            ProductImages = [],
            ProductSlots = [],
            capacity
        } = productData;

        // Build comprehensive product text for embedding
        let productText = `productName: ${name}`;

        if (brand) {
            productText += `\nBrand: ${brand}`;
        }

        if (productCode) {
            productText += `\nProduct Code: ${productCode}`;
        }

        if (description) {
            productText += `\ndescription: ${description}`;
        }

        if (shortDescription) {
            productText += `\nSummary: ${shortDescription}`;
        }

        if (productType) {
            productText += `\ntype: ${productType}`;
        }

        if (weight && weightUnit) {
            productText += `\nweight: ${weight} ${weightUnit}`;
        }

        if (dimensions) {
            productText += `\ndimensions: ${JSON.stringify(dimensions)}`;
        }

        // Add categories
        if (Categories && Categories.length > 0) {
            const categoryNames = Categories.map(
                (cat: any) => cat.categoryName || cat.name
            ).filter(Boolean);
            if (categoryNames.length > 0) {
                productText += `\ncategories: ${categoryNames.join(', ')}`;
            }
        }

        // Add variants information
        if (ProductVariants && ProductVariants.length > 0) {
            productText += `\nvariants: [`;

            ProductVariants.forEach((variant: any, index: number) => {
                productText += `\n  Variant ${index + 1}: {`;
                productText += `\n    id: ${variant.id},`;
                productText += `\n    name: ${variant.name || variant.sku},`;
                if (variant.sku) productText += `\n    sku: ${variant.sku},`;

                const variantPrice =
                    Number(basePrice) +
                    (Number(variant.priceAdjustment) || 0) -
                    (discountPrice && discountPrice > 0 ? discountPrice : 0);
                productText += `\n    price: ${variantPrice},`;
                productText += `\n    type: ${productType},`;
                productText += `\n    productId: ${id},`;
                productText += `\n    isBookable: ${productData.isBookable || (ProductSlots && ProductSlots.length > 0)},`;

                console.log('variant processing:', variantPrice);
                // Add variant images if available
                const variantImages = ProductImages?.filter(
                    (img: any) => img.variantId === variant.id
                );
                if (variantImages && variantImages.length > 0) {
                    productText += `\n    images: [`;
                    variantImages.forEach((image: any, imgIndex: number) => {
                        productText += `\n      image${imgIndex + 1}: {`;
                        productText += `\n        url: "${image.imageUrl}",`;
                        productText += `\n        alt: "${image.altText || 'Product Image'}"`;
                        productText += `\n      },`;
                    });
                    productText += `\n    ]`;
                } else {
                    productText += `\n    images: []`;
                }

                // Add variant attributes if available
                if (
                    variant.VariantAttributeValues &&
                    variant.VariantAttributeValues.length > 0
                ) {
                    const attributes: string[] = [];
                    variant.VariantAttributeValues.forEach((vav: any) => {
                        if (vav.Attribute && vav.AttributeOption) {
                            attributes.push(
                                `${vav.Attribute.displayName || vav.Attribute.attributeName}: ${vav.AttributeOption.displayName || vav.AttributeOption.value}`
                            );
                        } else if (vav.Attribute && vav.textValue) {
                            attributes.push(
                                `${vav.Attribute.displayName || vav.Attribute.attributeName}: ${vav.textValue}`
                            );
                        } else if (vav.Attribute && vav.numberValue) {
                            attributes.push(
                                `${vav.Attribute.displayName || vav.Attribute.attributeName}: ${vav.numberValue}`
                            );
                        } else if (vav.Attribute && vav.booleanValue !== null) {
                            attributes.push(
                                `${vav.Attribute.displayName || vav.Attribute.attributeName}: ${vav.booleanValue ? 'Yes' : 'No'}`
                            );
                        }
                    });

                    if (attributes.length > 0) {
                        productText += `\n    attributes: { ${attributes.join(', ')} }`;
                    }
                }

                // Add slots for this variant if bookable
                if (ProductSlots && ProductSlots.length > 0) {
                    // Get unique dates from slots
                    const uniqueDates = [...new Set(ProductSlots.map((slot: any) =>
                        new Date(slot.startTime).toISOString().split('T')[0]
                    ))];

                    productText += `\n    availableDates: [${uniqueDates.map(d => `"${d}"`).join(', ')}],`;
                    productText += `\n    slots: [`;

                    ProductSlots.forEach((slot: any) => {
                        const start = new Date(slot.startTime);
                        const end = new Date(slot.endTime);
                        const status = slot.isBooked ? 'Booked' : 'Available';
                        const dateStr = start.toISOString().split('T')[0];

                        productText += `\n      {`;
                        productText += `\n        id: "${slot.id}",`;
                        productText += `\n        start: "${start.toISOString()}",`;
                        productText += `\n        end: "${end.toISOString()}",`;
                        productText += `\n        status: "${status}",`;
                        productText += `\n        date: "${dateStr}"`;
                        productText += `\n      },`;
                    });

                    productText += `\n    ]`;
                }

                productText += `\n  },`;
            });

            productText += `\n]`;
        }


       
        // Create document with rich metadata
        return new Document({
            pageContent: productText,
            metadata: {
                type: 'product',
                productId: id,
                userId,
                projectId,
                sourceId: `product_${id}`,
                documentId: `product_${id}`,
                productName: name,
                brand: brand || '',
                categories:
                    Categories?.map(
                        (cat: any) => cat.categoryName || cat.name
                    ).filter(Boolean) || [],
                basePrice,
                productType: productType || 'physical',
                status: status || 'Available',
                variants: ProductVariants?.map((variant: any) => {
                    const variantPrice =
                        Number(basePrice) +
                        (Number(variant.priceAdjustment) || 0) -
                        (discountPrice && discountPrice > 0 ? discountPrice : 0);

                    // Get variant images
                    const variantImages = ProductImages?.filter(
                        (img: any) => img.variantId === variant.id
                    );

                    // Get variant attributes
                    const attributes: Record<string, string> = {};
                    if (variant.VariantAttributeValues) {
                        variant.VariantAttributeValues.forEach((vav: any) => {
                            if (vav.Attribute) {
                                const key = vav.Attribute.displayName || vav.Attribute.attributeName;
                                let value = '';
                                if (vav.AttributeOption) {
                                    value = vav.AttributeOption.displayName || vav.AttributeOption.value;
                                } else if (vav.textValue) {
                                    value = vav.textValue;
                                } else if (vav.numberValue) {
                                    value = String(vav.numberValue);
                                } else if (vav.booleanValue !== null) {
                                    value = vav.booleanValue ? 'Yes' : 'No';
                                }
                                attributes[key] = value;
                            }
                        });
                    }

                    // Get unique dates from slots
                    const availableDates = ProductSlots && ProductSlots.length > 0
                        ? [...new Set(ProductSlots.map((slot: any) =>
                            new Date(slot.startTime).toISOString().split('T')[0]
                        ))]
                        : [];

                    return {
                        id: variant.id,
                        name: variant.name,
                        sku: variant.sku,
                        price: variantPrice,
                        type: productType, // Changed from productType to type
                        productId: id,
                        isBookable: productData.isBookable || (ProductSlots && ProductSlots.length > 0),
                        images: variantImages?.map((img: any) => ({
                            url: img.imageUrl,
                            alt: img.altText || name // Changed from altText to alt
                        })) || [],
                        attributes: Object.keys(attributes).length > 0 ? attributes : undefined,
                        availableDates: availableDates.length > 0 ? availableDates : undefined,
                        slots: ProductSlots?.map((slot: any) => {
                            const start = new Date(slot.startTime);
                            const end = new Date(slot.endTime);
                            const status = slot.isBooked ? 'Booked' : 'Available';
                            const dateStr = start.toISOString().split('T')[0];

                            return {
                                id: slot.id,
                                start: start.toISOString(), // Changed from object to ISO string
                                end: end.toISOString(), // Changed from object to ISO string
                                status,
                                date: dateStr,
                                capacity: slot.capacity || capacity || null
                            }
                        })
                    };
                }),
                variantCount: ProductVariants?.length || 0,
                lastUpdated: new Date().toISOString(),
                source: 'catalog',
            }
        });
    }

    async documentsForContext(projectId: string, userId: string) {
        if (!projectId) {
            throw new BadRequestException('projectId required');
        }
        const documents = await this.dataSourceModel.findAll({
            where: { userId: userId, status: 'processed', projectId },
            attributes: ['id', 'title', 'status', 'createdAt'],
            include: [{ model: DataSourceDocument }]
        });

        return documents;
    }
}
