import { NavigationMenuStatus } from '../enums/navigation-menu-status.enum';

export interface INavigationMenuResponse {
    id: string;
    title: string;
    url: string;
    icon: string | null;
    status: NavigationMenuStatus;
    level: number;
    order: number;
    planIds?: number[];
    parentId: string | null;
    userId: string;
    createdAt?: Date;
    updatedAt?: Date;
}
