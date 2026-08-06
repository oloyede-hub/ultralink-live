import { useAuthStore } from '@/features/auth/store/auth.store';
import { workspaceApi } from '@/features/workspace/api/workspace.api';
import { profileApi } from '@/features/profile/api/profile.api';

export function useBootstrap() {
  const setWorkspace = useAuthStore((s: ReturnType<typeof useAuthStore>) => s.setWorkspace);
  const setMember = useAuthStore((s: ReturnType<typeof useAuthStore>) => s.setMember);
  const setProfile = useAuthStore((s: ReturnType<typeof useAuthStore>) => s.setProfile);

  // async function bootstrap() {
  //   try {
  //     const { data } = await workspaceApi.getMine();

  //     if (!data) {
  //       router.replace('/onboarding');
  //       return;
  //     }

  //     setWorkspace(data.workspace);
  //     setMember(data.member);

  //     const { data: profile } = await profileApi.getProfile();

  //     setProfile(profile);

  //     if (!profile.profileCompleted) {
  //       router.replace('/profile/setup');
  //       return;
  //     }

  //     router.replace(`/dashboard`);
  //   } catch (error) {
  //     console.error(error);

  //     router.replace('/login');
  //   }
  // }

  async function bootstrap() {
    const { data } = await workspaceApi.getMine();

    if (!data) {
      return 'NO_WORKSPACE';
    }

    setWorkspace(data.workspace);
    setMember(data.member);

    const { data: profile } = await profileApi.getProfile();

    setProfile(profile);

    if (!profile.profileCompleted) {
      return 'PROFILE_INCOMPLETE';
    }

    return 'READY';
  }

  return { bootstrap };
}
