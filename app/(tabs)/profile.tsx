import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { AppInfoCard } from '@/components/AppInfoCard';
import { MenuCard } from '@/components/MenuCard';
import { LICENSE_CLASSES } from '@/data/licenseClasses';
import { useResetProgress } from '@/hooks/useResetProgress';
import { routeMetadata } from '@/seo/pages';
import { useSettings } from '@/store/settings';
import { COLORS } from '@/theme/colors';

const SectionTitle = ({ children }: { children: ReactNode }) => (
  <Text role="heading" aria-level={2} className="mt-3 text-sm font-semibold text-slate-900">{children}</Text>
);

const ProfileScreen = () => {
  const { licenseClass, version, wrongIds } = useSettings();
  const current = LICENSE_CLASSES.find((c) => c.id === licenseClass);
  const resetProgress = useResetProgress();

  return (
    <ScrollView className="flex-1 bg-slate-100" contentContainerClassName="gap-3 p-4">
      <View className="flex-row items-center gap-3 overflow-hidden rounded-3xl bg-primary p-4">
        <View className="absolute -right-10 -top-12 h-36 w-36 rounded-full bg-white/10" />
        <View className="h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
          <Text className="text-xl font-bold text-white">{licenseClass}</Text>
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="text-sm text-white/80">Đang ôn hạng</Text>
          <Text className="text-xl font-bold text-white">{current?.title ?? `Hạng ${licenseClass}`}</Text>
          {current ? (
            <Text className="text-xs text-white/80">
              {current.exam.questionCount} câu · {current.exam.timeMinutes} phút · đạt {current.exam.passingScore}
            </Text>
          ) : null}
        </View>
      </View>

      <SectionTitle>Tiến trình</SectionTitle>
      <MenuCard
        title="Loại đề"
        description={version === 'new' ? 'Từ 01/01/2025' : 'Trước 01/01/2025'}
        icon="document-text"
        badge={version === 'new' ? 'Đề mới' : 'Đề cũ'}
      />
      <MenuCard
        title="Câu đã sai"
        description="Số câu cần ôn lại"
        icon="close-circle"
        color={COLORS.accentDark}
        badge={`${wrongIds.length} câu`}
      />
      <SectionTitle>Cài đặt</SectionTitle>
      <MenuCard
        title="Xóa tiến trình học"
        description="Xóa câu đã sai và lựa chọn đã lưu"
        icon="trash"
        color={COLORS.danger}
        onPress={resetProgress}
      />
      <SectionTitle>Về ứng dụng</SectionTitle>
      <AppInfoCard />
    </ScrollView>
  );
};

export const generateMetadata = routeMetadata('/profile');

export default ProfileScreen;
