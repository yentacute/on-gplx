import { type Href, Link } from 'expo-router';
import { ArrowUp, LayoutGrid, Search, TriangleAlert } from '@/components/ui/icons';
import { type ReactNode, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSigns } from '@/api/queries';
import { LoadingView } from '@/components/LoadingView';
import { SignDetailModal } from '@/components/SignDetailModal';
import { Card, Txt } from '@/components/ui';
import { SeoImage } from '@/components/seo/SeoImage';
import { SIGN_GROUP_LABEL, SIGN_GROUP_ORDER } from '@/data/signGroups';
import { SIGN_IMAGES } from '@/data/signImages';
import { signLabel } from '@/seo/catalog';
import { routeMetadata } from '@/seo/pages';
import { paths } from '@/seo/slugs';
import { FONT } from '@/theme/font';
import type { SignGroup, TrafficSign } from '@/types';

const GROUP_LABEL = SIGN_GROUP_LABEL;
const GROUP_ORDER = SIGN_GROUP_ORDER;

/** Short group names for the filter chips. */
const GROUP_SHORT: Record<SignGroup, string> = {
  nguyhiem: 'Nguy hiểm',
  cam: 'Cấm',
  hieulenh: 'Hiệu lệnh',
  chidan: 'Chỉ dẫn',
  phu: 'Biển phụ',
  vachke: 'Vạch kẻ',
};

const FilterChip = ({ label, active, onPress, icon }: { label: string; active: boolean; onPress: () => void; icon?: ReactNode }) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="tab"
    accessibilityState={{ selected: active }}
    className={`h-9 flex-row items-center gap-1.5 rounded-full px-3 ${
      active ? 'bg-primary shadow-primary' : 'border border-slate-200 bg-white'
    }`}
  >
    {icon}
    <Txt className={`text-sm ${active ? 'font-semibold text-white' : 'font-medium text-slate-700'}`}>{label}</Txt>
  </Pressable>
);

/** Tiny sign shapes for the group chips. */
const GROUP_ICON: Partial<Record<SignGroup, ReactNode>> = {
  cam: <View className="h-4 w-4 rounded-full border-[2.5px] border-danger" />,
  nguyhiem: <TriangleAlert size={16} color="#d97706" fill="#facc15" strokeWidth={2.5} />,
  hieulenh: (
    <View className="h-4 w-4 items-center justify-center rounded-full bg-primary-dark">
      <ArrowUp size={10} color="#ffffff" strokeWidth={4} />
    </View>
  ),
  chidan: (
    <View className="h-4 w-4 items-center justify-center rounded-[3px] bg-primary-dark">
      <Txt className="text-[10px] font-bold leading-[12px] text-white">i</Txt>
    </View>
  ),
};

type SignTileProps = { sign: TrafficSign; onPress: () => void };

/** One sign in the grid: picture, code chip and name. Opens the detail; on web the name also links to its page. */
const SignTile = ({ sign, onPress }: SignTileProps) => {
  const image = sign.image ? SIGN_IMAGES[sign.image] : undefined;
  const name =
    Platform.OS === 'web' ? (
      // A real link so search engines reach each sign's own page; the tile still opens the detail.
      <Link href={paths.sign(sign) as Href} onPress={(e) => e.stopPropagation()}>
        {sign.name}
      </Link>
    ) : (
      sign.name
    );
  return (
    <View className="w-1/2 p-1.5">
      <Pressable onPress={onPress} className="active:scale-[0.97]">
        <Card className="gap-2 px-3 pb-3.5 pt-3">
          <View className="h-16 items-center justify-center">
            {image ? <SeoImage source={image} alt={signLabel(sign)} aspectRatio={1} maxHeight={64} lazy /> : null}
          </View>
          {sign.group === 'vachke' ? null : (
            <View className="self-start rounded-md bg-primary-light px-1.5 py-0.5">
              <Txt className="text-xs font-semibold text-primary-dark">{sign.id}</Txt>
            </View>
          )}
          <Txt className="text-sm font-semibold" numberOfLines={2}>
            {name}
          </Txt>
        </Card>
      </Pressable>
    </View>
  );
};

/** Lowercase without Vietnamese marks, so "duong cam" finds "Đường cấm". */
const fold = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');

const SignsScreen = () => {
  const { data, isLoading, isError, refetch } = useSigns();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<SignGroup | 'all'>('all');
  const [query, setQuery] = useState('');

  const signsByGroup = useMemo(
    () => GROUP_ORDER.map((group) => ({ group, signs: (data ?? []).filter((s) => s.group === group) })),
    [data],
  );

  const selection = useMemo(() => {
    if (!selectedId) return null;
    for (const { group, signs } of signsByGroup) {
      const index = signs.findIndex((s) => s.id === selectedId);
      if (index >= 0) return { group, signs, index };
    }
    return null;
  }, [selectedId, signsByGroup]);

  if (isLoading) return <LoadingView message="Đang tải biển báo…" />;
  if (isError || !data) {
    return (
      <Txt className="mt-10 text-center text-danger" onPress={() => refetch()}>
        Không tải được dữ liệu. Chạm để thử lại.
      </Txt>
    );
  }

  const q = fold(query.trim());
  const visibleGroups = signsByGroup
    .filter(({ group }) => filter === 'all' || filter === group)
    .map(({ group, signs }) => ({
      group,
      signs: q ? signs.filter((s) => fold(`${s.id} ${s.name}`).includes(q)) : signs,
    }))
    .filter(({ signs }) => signs.length > 0);

  return (
    <>
      <ScrollView className="flex-1 bg-page" contentContainerClassName="gap-3 pb-28 pt-1" keyboardShouldPersistTaps="handled">
        <View className="mx-[18px] h-12 flex-row items-center gap-2.5 rounded-full border border-slate-200 bg-white px-4">
          <Search size={20} color="#64748b" strokeWidth={2} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Tìm tên hoặc số hiệu, ví dụ: P.102"
            placeholderTextColor="#94a3b8"
            accessibilityLabel="Tìm biển báo"
            className="h-full flex-1 text-sm text-ink"
            style={{ fontFamily: FONT.regular }}
          />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 px-[18px]">
          <FilterChip
            label="Tất cả"
            icon={<LayoutGrid size={16} color={filter === 'all' ? '#ffffff' : '#334155'} strokeWidth={2.2} />}
            active={filter === 'all'}
            onPress={() => setFilter('all')}
          />
          {signsByGroup.map(({ group, signs }) =>
            signs.length > 0 ? (
              <FilterChip
                key={group}
                label={GROUP_SHORT[group]}
                icon={GROUP_ICON[group]}
                active={filter === group}
                onPress={() => setFilter(group)}
              />
            ) : null,
          )}
        </ScrollView>

        {visibleGroups.length === 0 ? (
          <Txt className="mt-6 text-center text-slate-500">Không tìm thấy biển báo nào.</Txt>
        ) : null}

        {visibleGroups.map(({ group, signs }) => (
          <View key={group} className="gap-1 px-3">
            <Txt role="heading" aria-level={2} className="mx-1.5 mt-1 text-base font-semibold">
              {GROUP_LABEL[group]} ({signs.length})
            </Txt>
            <View className="flex-row flex-wrap">
              {signs.map((sign) => (
                <SignTile key={sign.id} sign={sign} onPress={() => setSelectedId(sign.id)} />
              ))}
            </View>
          </View>
        ))}
      </ScrollView>

      <SignDetailModal
        sign={selection ? selection.signs[selection.index] ?? null : null}
        groupLabel={selection ? GROUP_LABEL[selection.group] : ''}
        position={selection ? selection.index + 1 : 0}
        groupSize={selection?.signs.length ?? 0}
        onPrev={
          selection && selection.index > 0 ? () => setSelectedId(selection.signs[selection.index - 1]!.id) : undefined
        }
        onNext={
          selection && selection.index < selection.signs.length - 1
            ? () => setSelectedId(selection.signs[selection.index + 1]!.id)
            : undefined
        }
        onClose={() => setSelectedId(null)}
      />
    </>
  );
};

export const generateMetadata = routeMetadata('/signs');

export default SignsScreen;
