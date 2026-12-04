import type { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** One line of a knowledge table: a short label on the left and the value to remember on the right. */
export type KnowledgeRow = { label: string; value: string; detail?: string };

export type KnowledgeSection = {
  heading: string;
  rows?: KnowledgeRow[];
  points?: string[];
};

export type KnowledgeTopic = {
  slug: string;
  /** Page title. */
  title: string;
  /** Label under the home-screen shortcut. */
  short: string;
  /** One line under the title on list cards. */
  subtitle: string;
  icon: IconName;
  intro: string;
  sections: KnowledgeSection[];
  /** Legal basis, shown at the bottom of the page. */
  source: string;
};

const LICENSE_CLASSES: KnowledgeTopic = {
  slug: 'hang-gplx',
  title: 'Các hạng giấy phép lái xe',
  short: 'Hạng GPLX',
  subtitle: '15 hạng từ 01/01/2025',
  icon: 'id-card-outline',
  intro:
    'Từ 01/01/2025 giấy phép lái xe có 15 hạng. Hạng cao hơn được lái cả các xe của hạng thấp hơn trong cùng nhóm, như ghi ở từng dòng.',
  sections: [
    {
      heading: 'Mô tô',
      rows: [
        { label: 'A1', value: 'Mô tô hai bánh đến 125 cm³', detail: 'Hoặc động cơ điện đến 11 kW.' },
        { label: 'A', value: 'Mô tô hai bánh trên 125 cm³', detail: 'Hoặc động cơ điện trên 11 kW, và các xe hạng A1.' },
        { label: 'B1', value: 'Mô tô ba bánh', detail: 'Và các xe hạng A1.' },
      ],
    },
    {
      heading: 'Ô tô',
      rows: [
        {
          label: 'B',
          value: 'Ô tô chở người đến 8 chỗ, ô tô tải đến 3.500 kg',
          detail: 'Không kể chỗ người lái. Được kéo rơ-moóc đến 750 kg.',
        },
        { label: 'C1', value: 'Ô tô tải trên 3.500 kg đến 7.500 kg', detail: 'Và các xe hạng B. Kéo rơ-moóc đến 750 kg.' },
        { label: 'C', value: 'Ô tô tải trên 7.500 kg', detail: 'Và các xe hạng B, C1. Kéo rơ-moóc đến 750 kg.' },
        { label: 'D1', value: 'Ô tô chở người trên 8 đến 16 chỗ', detail: 'Và các xe hạng B, C1, C.' },
        { label: 'D2', value: 'Ô tô chở người trên 16 đến 29 chỗ', detail: 'Kể cả xe buýt. Và các xe hạng B, C1, C, D1.' },
        {
          label: 'D',
          value: 'Ô tô chở người trên 29 chỗ, xe giường nằm',
          detail: 'Kể cả xe buýt. Và các xe hạng B, C1, C, D1, D2.',
        },
      ],
    },
    {
      heading: 'Kéo rơ-moóc trên 750 kg',
      rows: [
        { label: 'BE', value: 'Xe hạng B kéo rơ-moóc' },
        { label: 'C1E', value: 'Xe hạng C1 kéo rơ-moóc' },
        { label: 'CE', value: 'Xe hạng C kéo rơ-moóc', detail: 'Và ô tô đầu kéo kéo sơ mi rơ-moóc.' },
        { label: 'D1E', value: 'Xe hạng D1 kéo rơ-moóc' },
        { label: 'D2E', value: 'Xe hạng D2 kéo rơ-moóc' },
        { label: 'DE', value: 'Xe hạng D kéo rơ-moóc', detail: 'Và ô tô chở khách nối toa.' },
      ],
    },
  ],
  source: 'Điều 57 Luật Trật tự, an toàn giao thông đường bộ 2024.',
};

const DRIVER_AGE: KnowledgeTopic = {
  slug: 'do-tuoi',
  title: 'Độ tuổi được lái xe',
  short: 'Độ tuổi GPLX',
  subtitle: '16 · 18 · 21 · 24 · 27 tuổi',
  icon: 'calendar-outline',
  intro: 'Nhớ dãy 16 – 18 – 21 – 24 – 27. Người lái xe khách lớn còn có tuổi tối đa.',
  sections: [
    {
      heading: 'Tuổi tối thiểu',
      rows: [
        { label: '16 tuổi', value: 'Xe gắn máy (dưới 50 cm³)' },
        { label: '18 tuổi', value: 'Hạng A1, A, B1, B, C1', detail: 'Và chứng chỉ lái xe máy chuyên dùng.' },
        { label: '21 tuổi', value: 'Hạng C, BE' },
        { label: '24 tuổi', value: 'Hạng D1, D2, C1E, CE' },
        { label: '27 tuổi', value: 'Hạng D, D1E, D2E, DE' },
      ],
    },
    {
      heading: 'Tuổi tối đa',
      rows: [
        {
          label: 'Nam 57 · nữ 55',
          value: 'Lái ô tô chở người trên 29 chỗ, xe giường nằm',
          detail: 'Không kể chỗ người lái.',
        },
      ],
    },
  ],
  source: 'Điều 59 Luật Trật tự, an toàn giao thông đường bộ 2024.',
};

const SPEED_LIMITS: KnowledgeTopic = {
  slug: 'toc-do-toi-da',
  title: 'Tốc độ tối đa',
  short: 'Tốc độ tối đa',
  subtitle: 'Trong, ngoài khu đông dân cư và cao tốc',
  icon: 'speedometer-outline',
  intro:
    'Tốc độ tối đa khi không có biển báo hạn chế tốc độ. Số đầu là đường đôi hoặc đường một chiều từ 2 làn xe cơ giới, số sau là đường hai chiều hoặc một chiều 1 làn.',
  sections: [
    {
      heading: 'Trong khu đông dân cư (trừ cao tốc)',
      rows: [
        { label: '60 km/h', value: 'Đường đôi, một chiều từ 2 làn xe cơ giới' },
        { label: '50 km/h', value: 'Đường hai chiều, một chiều 1 làn xe cơ giới' },
      ],
    },
    {
      heading: 'Ngoài khu đông dân cư (trừ cao tốc)',
      rows: [
        { label: '90 / 80', value: 'Ô tô chở người đến 28 chỗ, ô tô tải đến 3,5 tấn', detail: 'Trừ xe buýt.' },
        {
          label: '80 / 70',
          value: 'Ô tô chở người trên 28 chỗ, ô tô tải trên 3,5 tấn',
          detail: 'Trừ xe buýt và ô tô xi téc.',
        },
        {
          label: '70 / 60',
          value: 'Xe buýt, đầu kéo sơ mi rơ-moóc, mô tô, ô tô chuyên dùng',
          detail: 'Trừ đầu kéo xi téc, ô tô trộn vữa, trộn bê tông lưu động.',
        },
        {
          label: '60 / 50',
          value: 'Ô tô kéo rơ-moóc hoặc kéo xe khác, ô tô xi téc',
          detail: 'Và ô tô trộn vữa, trộn bê tông lưu động.',
        },
      ],
    },
    {
      heading: 'Xe gắn máy và cao tốc',
      rows: [
        { label: '40 km/h', value: 'Xe gắn máy, xe máy chuyên dùng', detail: 'Ở mọi loại đường, trừ cao tốc.' },
        { label: '120 km/h', value: 'Tối đa trên cao tốc', detail: 'Tối thiểu 60 km/h. Đi theo biển báo trên tuyến.' },
      ],
    },
  ],
  source: 'Thông tư 38/2024/TT-BGTVT, hiệu lực từ 01/01/2025.',
};

const COURSE_TEST: KnowledgeTopic = {
  slug: 'sa-hinh',
  title: 'Thi sa hình',
  short: 'Sa hình',
  subtitle: 'Sát hạch lái xe trong hình',
  icon: 'map-outline',
  intro:
    'Thi trên sân sát hạch, có thiết bị tự chấm điểm. Phải đỗ lý thuyết mới được thi sa hình, đỗ sa hình mới được thi đường trường.',
  sections: [
    {
      heading: 'Các bài thi ô tô hạng B',
      points: [
        'Xuất phát',
        'Dừng xe nhường đường cho người đi bộ',
        'Dừng và khởi hành xe ngang dốc',
        'Qua vệt bánh xe và đường vòng vuông góc',
        'Qua ngã tư có đèn tín hiệu điều khiển giao thông',
        'Qua đường vòng quanh co',
        'Ghép xe dọc vào nơi đỗ',
        'Ghép xe ngang vào nơi đỗ',
        'Tạm dừng ở chỗ có đường sắt chạy qua',
        'Thay đổi số trên đường bằng',
        'Kết thúc',
      ],
    },
    {
      heading: 'Hay bị trừ điểm',
      points: [
        'Không thắt dây an toàn, không bật đèn xi nhan khi xuất phát và khi rẽ.',
        'Dừng xe sai vị trí, vạch dừng ở bài dốc và bài người đi bộ.',
        'Bánh xe chạm vạch giới hạn ở bài quanh co, vuông góc và ghép xe.',
        'Quá thời gian quy định của từng bài.',
      ],
    },
  ],
  source: 'Quy định sát hạch của Bộ Công an. Từ 01/07/2026 không còn phần thi mô phỏng.',
};

const ROAD_TEST: KnowledgeTopic = {
  slug: 'duong-truong',
  title: 'Thi đường trường',
  short: 'Đường trường',
  subtitle: 'Sát hạch lái xe trên đường',
  icon: 'car-outline',
  intro: 'Phần thi cuối, lái xe sát hạch trên đường giao thông công cộng, có sát hạch viên ngồi cạnh.',
  sections: [
    {
      heading: 'Cần làm đúng',
      points: [
        'Thắt dây an toàn, quan sát gương và bật xi nhan trước khi xuất phát.',
        'Đi đúng làn, giữ tốc độ và khoảng cách an toàn theo biển báo.',
        'Chấp hành đèn tín hiệu, vạch kẻ đường, nhường đường cho người đi bộ.',
        'Tăng, giảm số đúng lúc và dừng xe theo hiệu lệnh của sát hạch viên.',
      ],
    },
    {
      heading: 'Từ 01/03/2027',
      points: [
        'Đoạn đường sát hạch ô tô dài tối thiểu 5 km.',
        'Có đủ tình huống: ngã ba, ngã tư, vòng xuyến, đèn tín hiệu, đường nhánh ra đường chính, lối đi bộ.',
      ],
    },
  ],
  source: 'Quy định sát hạch của Bộ Công an.',
};

/** Hard-to-remember rules shown as round shortcuts on the home screen. */
export const MEMORY_TOPICS = [LICENSE_CLASSES, DRIVER_AGE, SPEED_LIMITS];
/** Practical test guides shown as list cards on the home screen. */
export const PRACTICE_TOPICS = [COURSE_TEST, ROAD_TEST];

const ALL_TOPICS = [...MEMORY_TOPICS, ...PRACTICE_TOPICS];

export const knowledgeBySlug = (slug: string | undefined) => ALL_TOPICS.find((t) => t.slug === slug);
export const KNOWLEDGE_SLUGS = ALL_TOPICS.map((t) => t.slug);
