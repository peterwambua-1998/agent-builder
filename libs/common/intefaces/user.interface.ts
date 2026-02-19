export interface IUser {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    password?: string;
    createdAt?: Date;
    updatedAt?: Date;
}
