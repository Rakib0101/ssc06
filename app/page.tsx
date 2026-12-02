import ReunionPage from '@/components/ReunionPage';
import { getFund, getMembers, getPhotos, getSettings } from '@/lib/data';

// Always render fresh so the হাজিরা খাতা and চাঁদা numbers stay live.
export const dynamic = 'force-dynamic';

export default async function Home() {
  const settings = await getSettings();
  const [members, fund, photos] = await Promise.all([getMembers(), getFund(settings), getPhotos()]);
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '';
  const supabaseAnonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    '';

  return (
    <ReunionPage
      settings={settings}
      members={members}
      fund={fund}
      photos={photos}
      storage={{ url: supabaseUrl, anonKey: supabaseAnonKey }}
    />
  );
}
