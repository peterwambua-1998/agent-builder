import {
    Injectable,
    NotFoundException,
    BadRequestException
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import type { CreateProductImageDto } from './dto/create-product-image.dto';
import type { UpdateProductImageDto } from './dto/update-product-image.dto';
import { ProductImage } from '../models/product-image.model';
import * as path from 'path';
import * as fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import type { Express } from 'express';

@Injectable()
export class ProductImagesService {
    constructor(
        @InjectModel(ProductImage)
        private productImageModel: typeof ProductImage
    ) {}

    async uploadImage(file: any): Promise<{ imageUrl: string; path: string }> {
        if (!file) {
            throw new BadRequestException('No file provided');
        }

        // Handle file data from microservice
        const fileBuffer = file.buffer?.data
            ? Buffer.from(file.buffer.data)
            : file.buffer
              ? Buffer.from(file.buffer)
              : null;

        if (!fileBuffer) {
            throw new BadRequestException('Invalid file data');
        }

        // Validate file type
        const allowedMimeTypes = [
            'image/jpeg',
            'image/jpg',
            'image/png',
            'image/webp'
        ];
        if (!allowedMimeTypes.includes(file.mimetype)) {
            throw new BadRequestException(
                'Invalid file type. Only JPEG, PNG, and WebP are allowed'
            );
        }

        // Validate file size (20MB limit to match frontend)
        const maxSize = 20 * 1024 * 1024; // 20MB
        if (file.size > maxSize) {
            throw new BadRequestException(
                'File size too large. Maximum size is 20MB'
            );
        }

        // Create uploads directory if it doesn't exist
        const uploadsDir = path.join(process.cwd(), 'uploads', 'images');
        if (!fs.existsSync(uploadsDir)) {
            fs.mkdirSync(uploadsDir, { recursive: true });
        }

        // Generate unique filename
        const fileExtension = path.extname(file.originalname);
        const fileName = `${uuidv4()}${fileExtension}`;
        const filePath = path.join(uploadsDir, fileName);

        // Save file
        fs.writeFileSync(filePath, fileBuffer);

        // Return the URL (you might want to use your domain here)
        const imageUrl = `/uploads/images/${fileName}`;

        return { imageUrl, path: imageUrl };
    }

    async create(
        createProductImageDto: CreateProductImageDto
    ): Promise<ProductImage> {
        return this.productImageModel.create({ ...createProductImageDto });
    }

    async createWithUpload(
        file: any,
        createProductImageDto: Omit<CreateProductImageDto, 'imageUrl'>
    ): Promise<ProductImage> {
        const { imageUrl } = await this.uploadImage(file);

        return this.productImageModel.create({
            ...createProductImageDto,
            imageUrl
        });
    }

    async findAll(
        productId?: string,
        variantId?: string
    ): Promise<ProductImage[]> {
        const where: any = {};
        if (productId) where.productId = productId;
        if (variantId) where.variantId = variantId;

        return this.productImageModel.findAll({
            where,
            order: [['sortOrder', 'ASC']]
        });
    }

    async findOne(id: string): Promise<ProductImage> {
        const image = await this.productImageModel.findByPk(id);

        if (!image) {
            throw new NotFoundException(
                `Product image with ID ${id} not found`
            );
        }

        return image;
    }

    async update(
        id: string,
        updateProductImageDto: UpdateProductImageDto
    ): Promise<ProductImage> {
        const image = await this.findOne(id);
        await image.update(updateProductImageDto);
        return this.findOne(id);
    }

    async updateWithUpload(
        id: string,
        file: any,
        updateProductImageDto: Omit<UpdateProductImageDto, 'imageUrl'>
    ): Promise<ProductImage> {
        const { imageUrl } = await this.uploadImage(file);

        const image = await this.findOne(id);

        // Delete old image file if it exists
        if (image.imageUrl && image.imageUrl.startsWith('/uploads/')) {
            const oldFilePath = path.join(process.cwd(), image.imageUrl);
            if (fs.existsSync(oldFilePath)) {
                fs.unlinkSync(oldFilePath);
            }
        }

        await image.update({
            ...updateProductImageDto,
            imageUrl
        });

        return this.findOne(id);
    }

    async remove(id: string): Promise<void> {
        const image = await this.findOne(id);

        // Delete image file if it exists
        if (image.imageUrl && image.imageUrl.startsWith('/uploads/')) {
            const filePath = path.join(process.cwd(), image.imageUrl);
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        }

        await image.destroy();
    }
}
