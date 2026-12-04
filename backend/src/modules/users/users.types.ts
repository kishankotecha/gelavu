import type { serializeUser } from './user.serializer';

/** Public user payload returned by UsersService (never mutates the entity). */
export type SerializedUser = ReturnType<typeof serializeUser>;
