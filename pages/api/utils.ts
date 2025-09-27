import { NextApiResponse } from 'next';

export class ApiResponseHandler {
  static success(res: NextApiResponse, data: any, statusCode: number = 200) {
    return res.status(statusCode).json({
      success: true,
      data
    });
  }

  static error(res: NextApiResponse, message: string, statusCode: number = 500, details?: any) {
    return res.status(statusCode).json({
      success: false,
      error: message,
      ...(details && { details })
    });
  }

  static validationError(res: NextApiResponse, message: string, details?: any) {
    return this.error(res, message, 400, details);
  }

  static unauthorized(res: NextApiResponse, message: string = 'Unauthorized') {
    return this.error(res, message, 401);
  }

  static forbidden(res: NextApiResponse, message: string = 'Forbidden') {
    return this.error(res, message, 403);
  }

  static notFound(res: NextApiResponse, message: string = 'Not found') {
    return this.error(res, message, 404);
  }

  static methodNotAllowed(res: NextApiResponse, allowedMethods: string[]) {
    res.setHeader('Allow', allowedMethods.join(', '));
    return this.error(res, 'Method not allowed', 405);
  }
}

export function validateRequiredFields(data: any, requiredFields: string[]): string[] {
  const missingFields: string[] = [];
  
  for (const field of requiredFields) {
    if (data[field] === undefined || data[field] === null || data[field] === '') {
      missingFields.push(field);
    }
  }
  
  return missingFields;
}

export function sanitizeInput(input: any): any {
  if (typeof input === 'string') {
    return input.trim();
  }
  
  if (Array.isArray(input)) {
    return input.map(sanitizeInput);
  }
  
  if (typeof input === 'object' && input !== null) {
    const sanitized: any = {};
    for (const [key, value] of Object.entries(input)) {
      sanitized[key] = sanitizeInput(value);
    }
    return sanitized;
  }
  
  return input;
}

export function calculatePagination(page: number, limit: number, total: number) {
  const offset = (page - 1) * limit;
  const totalPages = Math.ceil(total / limit);
  const hasNextPage = page < totalPages;
  const hasPrevPage = page > 1;

  return {
    page,
    limit,
    offset,
    total,
    totalPages,
    hasNextPage,
    hasPrevPage,
    nextPage: hasNextPage ? page + 1 : null,
    prevPage: hasPrevPage ? page - 1 : null,
  };
}
