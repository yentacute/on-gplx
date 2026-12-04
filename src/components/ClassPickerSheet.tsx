import { CarFront, Check, Moped, X } from '@/components/ui/icons';
import { useEffect, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Txt } from '@/components/ui';
import { classHasQuestions } from '@/data';
import { LICENSE_CLASSES } from '@/data/licenseClasses';
import { VEHICLE_IMAGES } from '@/data/vehicleImages';
import { useSettings } from '@/store/settings';
import { WEB_COLUMN } from '@/theme/layout';
import type { LicenseClass, LicenseClassId, LicenseGroup } from '@/types';

const GROUP_OF = (id: LicenseClassId): LicenseGroup => LICENSE_CLASSES.find((c) => c.id === id)?.group ?? 'car';

const GroupTab = ({ group, active, onPress }: { group: LicenseGroup; active: boolean; onPress: () => void }) => {
  const Icon = group === 'car' ? CarFront : Moped;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      className={`h-11 flex-1 flex-row items-center justify-center gap-2 rounded-xl ${active ? 'bg-primary shadow-primary' : ''}`}
    >
      <Icon size={20} color={active ? '#ffffff' : '#64748b'} strokeWidth={2} />
      <Txt className={`text-sm ${active ? 'font-semibold text-white' : 'font-medium text-slate-500'}`}>
        {group === 'car' ? 'Ô tô' : 'Xe máy'}
      </Txt>
    </Pressable>
  );
};

/** One class: vehicle picture, code badge, name, scope and exam structure, radio on the right. */
const ClassRow = ({ item, selected, onPress }: { item: LicenseClass; selected: boolean; onPress: () => void }) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="radio"
    accessibilityState={{ checked: selected }}
    className={`flex-row items-center gap-3 rounded-2xl border-[1.5px] p-2.5 pr-3.5 ${
      selected ? 'border-primary bg-primary-soft' : 'border-slate-200 bg-white'
    }`}
  >
    <View className="h-11 w-[72px] items-center justify-center overflow-hidden rounded-xl bg-slate-100">
      {/* Image size as a style: NativeWind width/height classes are not applied to Image on web. */}
      <Image source={VEHICLE_IMAGES[item.id]} resizeMode="contain" style={{ width: 68, height: 42 }} />
    </View>
    <View
      className={`h-7 min-w-[28px] items-center justify-center rounded-lg px-1 ${selected ? 'bg-primary' : 'bg-primary-light'}`}
    >
      <Txt className={`text-xs font-semibold ${selected ? 'text-white' : 'text-primary-dark'}`}>{item.id}</Txt>
    </View>
    <View className="flex-1">
      <Txt className="text-base font-semibold" numberOfLines={1}>
        {item.title}
      </Txt>
      <Txt className="text-xs text-slate-500" numberOfLines={1}>
        {item.description}
      </Txt>
      <Txt className="text-xs text-slate-500">
        {item.exam.questionCount} câu · {item.exam.timeMinutes} phút
      </Txt>
    </View>
    <View
      className={`h-[22px] w-[22px] items-center justify-center rounded-full border-2 ${
        selected ? 'border-primary bg-primary' : 'border-slate-300'
      }`}
    >
      {selected ? <Check size={14} color="#ffffff" strokeWidth={3} /> : null}
    </View>
  </Pressable>
);

type Props = { visible: boolean; onClose: () => void };

/** Bottom sheet to pick the license class, split into car and motorbike tabs. */
export const ClassPickerSheet = ({ visible, onClose }: Props) => {
  const { licenseClass, setLicenseClass } = useSettings();
  const insets = useSafeAreaInsets();
  const [choice, setChoice] = useState<LicenseClassId>(licenseClass);
  const [group, setGroup] = useState<LicenseGroup>(GROUP_OF(licenseClass));

  // Start from the saved class each time the sheet opens.
  useEffect(() => {
    if (!visible) return;
    setChoice(licenseClass);
    setGroup(GROUP_OF(licenseClass));
  }, [visible, licenseClass]);

  const classes = LICENSE_CLASSES.filter((c) => c.group === group && classHasQuestions(c.id));

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable className="flex-1 bg-slate-900/40" onPress={onClose} accessibilityLabel="Đóng" />
      <View className="max-h-[85%] rounded-t-[28px] bg-white pt-2" style={[{ paddingBottom: insets.bottom + 16 }, WEB_COLUMN]}>
        <View className="mb-2 h-1 w-10 self-center rounded-full bg-slate-300" />
        <View className="flex-row items-center justify-between px-[18px] pb-3">
          <Txt role="heading" aria-level={2} className="text-xl font-semibold">
            Chọn hạng bằng
          </Txt>
          <Pressable
            onPress={onClose}
            hitSlop={8}
            accessibilityLabel="Đóng"
            className="h-10 w-10 items-center justify-center rounded-xl bg-slate-100"
          >
            <X size={22} color="#1e293b" strokeWidth={2.5} />
          </Pressable>
        </View>
        <View role="tablist" className="mx-[18px] mb-3 flex-row gap-1 rounded-2xl bg-slate-100 p-1">
          <GroupTab group="car" active={group === 'car'} onPress={() => setGroup('car')} />
          <GroupTab group="moto" active={group === 'moto'} onPress={() => setGroup('moto')} />
        </View>
        <ScrollView contentContainerClassName="gap-2.5 px-[18px] pb-3">
          {classes.map((c) => (
            <ClassRow key={c.id} item={c} selected={c.id === choice} onPress={() => setChoice(c.id)} />
          ))}
        </ScrollView>
        <View className="px-[18px] pt-1">
          <Button
            label={`Chọn hạng ${choice}`}
            onPress={() => {
              setLicenseClass(choice);
              onClose();
            }}
          />
        </View>
      </View>
    </Modal>
  );
};
