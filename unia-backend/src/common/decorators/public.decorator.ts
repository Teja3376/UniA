import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC = 'unia:public';

// Skips the sign-in guard for a whole controller. The controller must bring its own guard.
export const Public = () => SetMetadata(IS_PUBLIC, true);
