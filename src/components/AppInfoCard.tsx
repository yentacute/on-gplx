import Constants from 'expo-constants';
import { BookOpen, ExternalLink, Info } from '@/components/ui/icons';
import { Linking, Pressable, View } from 'react-native';
import { Card, Txt } from '@/components/ui';

type ReferenceSource = {
  label: string;
  url: string;
};

const OFFICIAL_SOURCES: ReferenceSource[] = [
  { label: 'Bộ Công an', url: 'https://bocongan.gov.vn' },
  { label: 'Cục Cảnh sát giao thông', url: 'https://csgt.bocongan.gov.vn' },
  { label: 'Văn bản pháp luật', url: 'https://vbpl.vn' },
];

const PRIVACY_POLICY_URL = 'https://ontaplaixe.com/chinh-sach-bao-mat';

const DISCLAIMER =
  'Ứng dụng ôn tập độc lập, không liên kết hoặc đại diện cho bất kỳ cơ quan chính phủ nào. ' +
  'Nội dung chỉ mang tính tham khảo, vui lòng đối chiếu với nguồn chính thức ở trên.';

const openUrl = (url: string) => {
  Linking.openURL(url).catch(() => undefined);
};

const SourceRow = ({ label, url }: ReferenceSource) => (
  <Pressable
    accessibilityRole="link"
    accessibilityLabel={`Mở trang ${label}`}
    onPress={() => openUrl(url)}
    className="flex-row items-center justify-between py-2.5"
    style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
  >
    <Txt className="text-sm text-slate-800">{label}</Txt>
    <ExternalLink size={18} color="#64748b" strokeWidth={2} />
  </Pressable>
);

export const AppInfoCard = () => {
  const appVersion = Constants.expoConfig?.version;

  return (
    <Card className="p-4">
      <View className="flex-row items-center gap-2 border-b border-slate-100 pb-3">
        <Info size={20} color="#1e293b" strokeWidth={2} />
        <Txt className="text-base font-semibold text-slate-900">Thông tin ứng dụng</Txt>
        {appVersion ? <Txt className="ml-auto text-xs text-slate-400">Phiên bản {appVersion}</Txt> : null}
      </View>

      <View className="mt-3 flex-row items-center gap-2">
        <BookOpen size={18} color="#334155" strokeWidth={2} />
        <Txt className="text-sm font-semibold text-slate-700">Nguồn tham khảo chính thức</Txt>
      </View>
      <View className="mt-1">
        {OFFICIAL_SOURCES.map((source) => (
          <SourceRow key={source.url} {...source} />
        ))}
      </View>

      <View className="mt-1 border-t border-slate-100 pt-1">
        <SourceRow label="Chính sách quyền riêng tư" url={PRIVACY_POLICY_URL} />
      </View>

      <View className="mt-1 border-t border-slate-100 pt-3">
        <Txt className="text-xs leading-5 text-slate-500">{DISCLAIMER}</Txt>
      </View>
    </Card>
  );
};
