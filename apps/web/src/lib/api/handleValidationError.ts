import type { UseFormSetError, FieldValues, Path } from 'react-hook-form';
import { toast } from 'sonner';

interface ApiErrorBody {
    error?: {
        code?: string;
        details?: {
            fieldErrors?: Record<string, string[]>;
        };
    };
}

/**
 * Parses a non-ok API response and maps field-level validation errors back onto
 * a react-hook-form via setError. Returns true if the response was a validation
 * error (caller should return early), false otherwise (caller should throw).
 */
export async function handleValidationError<T extends FieldValues>(
    res: Response,
    setError: UseFormSetError<T>
): Promise<boolean> {
    let body: ApiErrorBody;
    try {
        body = (await res.json()) as ApiErrorBody;
    } catch {
        return false;
    }

    if (body.error?.code === 'VALIDATION_ERROR' && body.error.details?.fieldErrors) {
        for (const [field, messages] of Object.entries(body.error.details.fieldErrors)) {
            const msg = messages[0];
            if (msg) setError(field as Path<T>, { message: msg });
        }
        return true;
    }

    const status = res.status;
    if (status >= 500) {
        toast.error('Something went wrong on our end. Please try again.');
    }

    return false;
}
