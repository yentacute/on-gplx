import { useRouter } from 'expo-router';
import { ChevronLeft } from '@/components/ui/icons';
import { Platform, Pressable } from 'react-native';

export const HeaderBackButton = () => {
  const router = useRouter();
  return (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/practice'))}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel="Quay lại"
      // The web header puts headerLeft flush to the edge; native headers already inset it.
      className={`h-11 w-11 items-center justify-center ${Platform.OS === 'web' ? 'ml-1.5' : '-ml-2'}`}
    >
      <ChevronLeft size={26} color="#1e293b" strokeWidth={2.5} />
    </Pressable>
  );
};
