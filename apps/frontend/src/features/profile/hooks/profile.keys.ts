export const profileKeys = {
  all: ['profile'] as const,
  user: (id?: string) => ['profile', id] as const,
};
