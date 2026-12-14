import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { Image, type ImageSourcePropType, Text, View } from 'react-native';
import { AgeBento } from '@/components/knowledge/AgeBento';
import { ClassGrid } from '@/components/knowledge/ClassGrid';
import { CLASS_IMAGES } from '@/data/classImages';
import { ContentPage, PageHeading, Paragraph, SectionHeading } from '@/components/seo/ContentPage';
import { KNOWLEDGE_SLUGS, type KnowledgeRow, type KnowledgeSection, knowledgeBySlug } from '@/data/knowledge';
import { dynamicRouteMetadata } from '@/seo/pages';
import { paths } from '@/seo/slugs';
import type { LicenseClassId } from '@/types';

const classImage = (label: string) => (label in CLASS_IMAGES ? CLASS_IMAGES[label as LicenseClassId] : undefined);

/** Vehicle picture with the class code on its corner, for rows that name a license class. */
const ClassBadge = ({ label, source }: { label: string; source: ImageSourcePropType }) => (
  <View className="mt-0.5">
    <View className="overflow-hidden rounded-xl border border-slate-100 bg-white">
      {/* Size as a style: width/height classes are not applied to Image on web. */}
      <Image source={source} resizeMode="contain" style={{ width: 72, height: 48 }} />
    </View>
    <View className="absolute -left-1.5 -top-1.5 rounded-md bg-primary px-1.5 py-px">
      <Text className="text-2xs font-bold text-white">{label}</Text>
    </View>
  </View>
);

const Row = ({ row, last }: { row: KnowledgeRow; last: boolean }) => {
  const image = classImage(row.label);
  return (
    <View className={'flex-row items-start gap-3 py-3 ' + (last ? '' : 'border-b border-slate-100')}>
      {image ? (
        <ClassBadge label={row.label} source={image} />
      ) : (
        <View className="min-w-[76px] items-center rounded-lg bg-primary-light px-2 py-1">
          <Text className="text-sm font-bold text-primary">{row.label}</Text>
        </View>
      )}
      <View className="flex-1 gap-0.5">
        <Text className="text-sm font-semibold leading-5 text-slate-900">{row.value}</Text>
        {row.detail ? <Text className="text-xs text-slate-500">{row.detail}</Text> : null}
      </View>
    </View>
  );
};

const Section = ({ section }: { section: KnowledgeSection }) => (
  <View className="gap-1">
    <SectionHeading>{section.heading}</SectionHeading>
    <View className="rounded-2xl border border-slate-200 bg-white px-4 py-1">
      {section.rows?.map((row, i) => (
        <Row key={row.label + row.value} row={row} last={i === (section.rows?.length ?? 0) - 1} />
      ))}
      {section.points?.map((point, i) => (
        <View
          key={point}
          className={'flex-row items-start gap-3 py-2.5 ' + (i === (section.points?.length ?? 0) - 1 ? '' : 'border-b border-slate-100')}
        >
          <Ionicons name="checkmark-circle" size={18} color="#2563eb" style={{ marginTop: 2 }} />
          <Text className="flex-1 text-sm leading-6 text-slate-700">{point}</Text>
        </View>
      ))}
    </View>
  </View>
);

/** The license classes topic is shown as a picture grid instead of a table. */
const CLASSES_SLUG = 'hang-gplx';
/** The driver age topic is shown as tinted age cards. */
const AGE_SLUG = 'do-tuoi';

const KnowledgePage = () => {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const topic = knowledgeBySlug(slug);
  if (!topic) return <Text className="p-4 text-center text-slate-600">Không tìm thấy nội dung.</Text>;

  return (
    <ContentPage trail={[{ name: topic.short, path: paths.knowledge(topic.slug) }]}>
      {topic.slug === CLASSES_SLUG ? (
        <>
          <View className="gap-1">
            <PageHeading>Bạn được lái xe gì?</PageHeading>
            <Text className="text-sm text-slate-500">Tra cứu theo hạng giấy phép lái xe.</Text>
          </View>
          <ClassGrid />
          <Paragraph>{topic.intro}</Paragraph>
        </>
      ) : topic.slug === AGE_SLUG ? (
        <>
          <View className="gap-1">
            <PageHeading>{topic.title}</PageHeading>
            <Text className="text-sm text-slate-500">Ghi nhớ 5 mốc tuổi tối thiểu</Text>
          </View>
          <AgeBento />
          <Paragraph>{topic.intro}</Paragraph>
        </>
      ) : (
        <>
          <View className="gap-2 rounded-2xl border border-slate-200 bg-white p-4">
            <PageHeading>{topic.title}</PageHeading>
            <Paragraph>{topic.intro}</Paragraph>
          </View>
          {topic.sections.map((section) => (
            <Section key={section.heading} section={section} />
          ))}
        </>
      )}
      <Text className="px-1 pb-4 text-xs text-slate-500">Căn cứ: {topic.source}</Text>
    </ContentPage>
  );
};

export const generateMetadata = dynamicRouteMetadata(paths.knowledge, 'slug');

export const generateStaticParams = () => KNOWLEDGE_SLUGS.map((slug) => ({ slug }));

export default KnowledgePage;
