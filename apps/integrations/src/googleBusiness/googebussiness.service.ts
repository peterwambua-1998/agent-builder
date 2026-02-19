import { Injectable, BadRequestException } from '@nestjs/common';
import axios from 'axios';
import { GoogleTokenDto } from '../google/dto/google.dto';

// No need to import mybusinessaccountmanagement_v1 from googleapis if you're using axios directly.
// If you intended to use the googleapis client library, the approach would be different.

@Injectable()
export class GoogleBusinessReviewsService {
    // Base URL for the Google Business Profile Account Management API (for accounts and admins)
    private readonly ACCOUNT_MANAGEMENT_API_BASE_URL =
        'https://mybusinessaccountmanagement.googleapis.com/v1';
    // Base URL for the Google Business Profile API (for locations, reviews, etc.)
    private readonly BUSINESS_PROFILE_API_BASE_URL =
        'https://mybusiness.googleapis.com/v4';

    /**
     * Get the Google Business Profile accounts for the authenticated user
     * Uses mybusinessaccountmanagement.googleapis.com/v1 for listing accounts.
     */
    async getGoogleBusinessAccounts(tokens: GoogleTokenDto) {
        if (!tokens?.accessToken) {
            throw new BadRequestException('Access token is required');
        }

        console.log(
            'Fetching Google Business accounts with access token (first 10 chars):',
            tokens.accessToken.substring(0, 10) + '...'
        );

        try {
            const response = await axios.get(
                `${this.ACCOUNT_MANAGEMENT_API_BASE_URL}/accounts`,
                {
                    headers: { Authorization: `Bearer ${tokens.accessToken}` }
                }
            );

            return response.data.accounts;
        } catch (error) {
            const errorMessage =
                error.response?.data?.error?.message || error.message;
            console.error('Error fetching accounts:', errorMessage);
            console.error('Full error response data:', error.response?.data); // Log full error for more details
            throw new BadRequestException(
                `Failed to fetch business accounts: ${errorMessage}`
            );
        }
    }

    /**
     * List all locations under a specific Google Business account (with pagination)
     * Uses mybusiness.googleapis.com/v4 for listing locations.
     */
    async listLocations(accountId: string, tokens: GoogleTokenDto) {
        if (!accountId || !tokens?.accessToken) {
            throw new BadRequestException(
                'Account ID and access token are required'
            );
        }

        try {
            let nextPageToken: string | undefined;
            const allLocations: any[] = [];

            do {
                const response = await axios.get(
                    `${this.BUSINESS_PROFILE_API_BASE_URL}/accounts/${accountId}/locations`,
                    {
                        headers: {
                            Authorization: `Bearer ${tokens.accessToken}`
                        },
                        params: nextPageToken
                            ? { pageToken: nextPageToken }
                            : {}
                    }
                );

                allLocations.push(...(response.data.locations || []));
                nextPageToken = response.data.nextPageToken;
            } while (nextPageToken);

            return allLocations;
        } catch (error) {
            const errorMessage =
                error.response?.data?.error?.message || error.message;
            console.error('Error fetching locations:', errorMessage);
            console.error('Full error response data:', error.response?.data); // Log full error for more details
            throw new BadRequestException(
                `Failed to fetch locations: ${errorMessage}`
            );
        }
    }

    /**
     * List all reviews for a specific location under a given account (with pagination)
     * Uses mybusiness.googleapis.com/v4 for listing reviews.
     */
    async listLocationReviews(
        accountId: string,
        locationId: string,
        tokens: GoogleTokenDto
    ) {
        if (!accountId || !locationId || !tokens?.accessToken) {
            throw new BadRequestException(
                'accountId, locationId, and access token are required'
            );
        }

        const locationName = `accounts/${accountId}/locations/${locationId}`;

        try {
            let nextPageToken: string | undefined;
            const allReviews: any[] = [];

            do {
                const response = await axios.get(
                    `${this.BUSINESS_PROFILE_API_BASE_URL}/${locationName}/reviews`,
                    {
                        headers: {
                            Authorization: `Bearer ${tokens.accessToken}`
                        },
                        params: nextPageToken
                            ? { pageToken: nextPageToken }
                            : {}
                    }
                );

                allReviews.push(...(response.data.reviews || []));
                nextPageToken = response.data.nextPageToken;
            } while (nextPageToken);

            return allReviews;
        } catch (error) {
            const errorMessage =
                error.response?.data?.error?.message || error.message;
            console.error('Error fetching reviews:', errorMessage);
            console.error('Full error response data:', error.response?.data); // Log full error for more details
            throw new BadRequestException(
                `Failed to fetch reviews: ${errorMessage}`
            );
        }
    }

    /**
     * Adds or updates a reply to a specific review
     * Uses mybusiness.googleapis.com/v4 for replying to reviews.
     */
    async replyToReview(
        accountId: string,
        locationId: string,
        reviewId: string,
        comment: string,
        tokens: GoogleTokenDto
    ): Promise<any> {
        if (!comment?.trim()) {
            throw new BadRequestException('Reply comment cannot be empty');
        }
        if (!accountId || !locationId || !reviewId || !tokens?.accessToken) {
            throw new BadRequestException(
                'accountId, locationId, reviewId, and access token are required'
            );
        }

        const reviewName = `accounts/${accountId}/locations/${locationId}/reviews/${reviewId}`;

        try {
            const response = await axios.put(
                `${this.BUSINESS_PROFILE_API_BASE_URL}/${reviewName}/reply`,
                {
                    comment: comment.trim()
                },
                {
                    headers: {
                        Authorization: `Bearer ${tokens.accessToken}`
                    }
                }
            );

            return response.data;
        } catch (error) {
            console.error(
                'Error replying to review:',
                error.response?.data || error.message
            );
            throw new BadRequestException('Failed to reply to review');
        }
    }

    /**
     * Deletes a reply to a specific review
     * Uses mybusiness.googleapis.com/v4 for deleting review replies.
     */
    async deleteReviewReply(
        accountId: string,
        locationId: string,
        reviewId: string,
        tokens: GoogleTokenDto
    ): Promise<string> {
        if (!accountId || !locationId || !reviewId || !tokens?.accessToken) {
            throw new BadRequestException(
                'accountId, locationId, reviewId, and access token are required'
            );
        }

        const reviewName = `accounts/${accountId}/locations/${locationId}/reviews/${reviewId}`;

        try {
            await axios.delete(
                `${this.BUSINESS_PROFILE_API_BASE_URL}/${reviewName}/reply`,
                {
                    headers: {
                        Authorization: `Bearer ${tokens.accessToken}`
                    }
                }
            );

            return 'Review reply deleted successfully';
        } catch (error) {
            console.error(
                'Error deleting review reply:',
                error.response?.data || error.message
            );
            throw new BadRequestException('Failed to delete review reply');
        }
    }
}
