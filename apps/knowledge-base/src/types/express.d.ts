// declare namespace Express {
//   export interface Request {
//     user?: {
//       id: string;
//       email?: string;
//       username?: string;
//     };
//     driveToken?: any;
//   }
// }

// export {};
import { Request } from 'express';

interface AuthenticatedRequest extends Request {
    user?: {
        id: string; // or number
        email?: string;
        username?: string;
        // other user properties
    };
    tokens?: any;
}
export { AuthenticatedRequest };
