import { useAuthStore } from '@/features/auth/store/auth.store';
import { useRouter } from 'next/navigation';
import { workspaceApi } from '@/features/workspace/api/workspace.api';

export function useBootstrap() {
  const router = useRouter();

  const setWorkspace = useAuthStore((s) => s.setWorkspace);
  const setMember = useAuthStore((s) => s.setMember);

  async function bootstrap() {
    try {
      const { data } = await workspaceApi.getMine();

      if (!data) {
        router.replace('/onboarding');
        return;
      }

      setWorkspace(data.workspace);
      setMember(data.member);

      router.replace('/dashboard');
    } catch {
      router.replace('/onboarding');
    }
  }

  return { bootstrap };
}
