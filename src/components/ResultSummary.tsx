import {
  Award,
  Check,
  CircleCheck,
  CircleMinus,
  CircleX,
  Clock,
  List,
  type LucideIcon,
  RotateCcw,
  TriangleAlert,
  X,
} from '@/components/ui/icons';
import { Image, View } from 'react-native';
import { Button, Card, Ring, Txt } from '@/components/ui';
import type { ExamResult } from '@/types';

const SCENE = require('../../assets/images/result-scene.png');

type Props = {
  result: ExamResult;
  answered: number;
  isExam: boolean;
  /** e.g. "Đề số 01 · Hạng B". */
  subtitle?: string;
  /** Time used, e.g. "14:32", or "Hết giờ". */
  timeText?: string;
  /** Critical questions in this quiz and how many were right. */
  critical?: { total: number; correct: number };
  onReview?: () => void;
  onRetry?: () => void;
  onOther: () => void;
  otherLabel: string;
};

type StatTile = { icon: LucideIcon; color: string; box: string; value: string; label: string };

const Tile = ({ icon: Icon, color, box, value, label }: StatTile) => (
  <View className={`flex-1 items-center gap-1 rounded-[14px] py-2.5 ${box}`}>
    <Icon size={18} color={color} strokeWidth={2} />
    <Txt className="text-base font-semibold" style={{ color }}>
      {value}
    </Txt>
    <Txt className="text-xs text-slate-500">{label}</Txt>
  </View>
);

const verdict = (isExam: boolean, passed: boolean) => {
  if (!isExam) return { title: 'Bạn đã hoàn thành!', ok: true };
  return passed ? { title: 'Bạn đã đạt bài thi!', ok: true } : { title: 'Chưa đạt, thử lại nhé!', ok: false };
};

/** Result screen: scene picture, verdict card, score ring, four stat tiles and next steps. */
export const ResultSummary = ({ result, answered, isExam, subtitle, timeText, critical, onReview, onRetry, onOther, otherLabel }: Props) => {
  const { title, ok } = verdict(isExam, result.passed);
  const wrong = answered - result.correct;
  const skipped = result.total - answered;
  const ratio = result.total ? result.correct / result.total : 0;
  const ringColor = ok ? '#16a34a' : '#dc2626';

  return (
    <View className="gap-3">
      <View className="-mx-[18px] -mb-8 h-[150px] justify-end">
        <Image source={SCENE} resizeMode="cover" style={{ width: '100%', height: 128 }} />
      </View>

      <Card className="flex-row items-center gap-3 px-4 py-3.5">
        <View className={`h-9 w-9 items-center justify-center rounded-full ${ok ? 'bg-success' : 'bg-danger'}`}>
          {ok ? <Check size={20} color="#ffffff" strokeWidth={3} /> : <X size={20} color="#ffffff" strokeWidth={3} />}
        </View>
        <View className="flex-1">
          <Txt className="text-xl font-semibold">{title}</Txt>
          {subtitle ? <Txt className="text-xs text-slate-500">{subtitle}</Txt> : null}
        </View>
        {ok ? (
          <View className="h-12 w-12 items-center justify-center rounded-full bg-amber-400 shadow-card">
            <Award size={26} color="#ffffff" strokeWidth={2} />
          </View>
        ) : null}
      </Card>

      <Card className="flex-row items-center gap-4 px-4 py-4">
        <Ring value={ratio} size={96} stroke={10} color={ringColor} track={ok ? '#dcfce7' : '#fee2e2'}>
          <Txt className="text-base font-semibold">{(ratio * 100).toFixed(1).replace('.', ',').replace(',0', '')}%</Txt>
        </Ring>
        <View className="flex-1 gap-2">
          <Txt className="text-base">
            <Txt className="text-2xl font-bold" style={{ color: ringColor }}>
              {result.correct}
            </Txt>
            <Txt className="text-base font-semibold"> / {result.total} câu đúng</Txt>
          </Txt>
          {isExam && critical && critical.total > 0 ? (
            <View
              className={`flex-row items-center gap-1.5 self-start rounded-full border px-2.5 py-1 ${
                result.criticalFailed ? 'border-red-200 bg-red-50' : 'border-green-200 bg-green-50'
              }`}
            >
              {result.criticalFailed ? (
                <TriangleAlert size={14} color="#b91c1c" strokeWidth={2.5} />
              ) : (
                <CircleCheck size={14} color="#15803d" strokeWidth={2.5} />
              )}
              <Txt className={`text-xs font-medium ${result.criticalFailed ? 'text-red-700' : 'text-green-700'}`}>
                {result.criticalFailed
                  ? 'Sai câu điểm liệt'
                  : `Đúng cả ${critical.correct}/${critical.total} câu điểm liệt`}
              </Txt>
            </View>
          ) : null}
          {isExam && !result.passed && !result.criticalFailed ? (
            <Txt className="text-xs text-slate-500">Cần {result.passCount} câu đúng để đạt</Txt>
          ) : null}
        </View>
      </Card>

      <View className="flex-row gap-2">
        <Tile icon={CircleCheck} color="#16a34a" box="bg-green-50" value={String(result.correct)} label="Câu đúng" />
        <Tile icon={CircleX} color="#dc2626" box="bg-red-50" value={String(wrong)} label="Câu sai" />
        <Tile icon={CircleMinus} color="#2563eb" box="bg-primary-soft" value={String(skipped)} label="Bỏ trống" />
        {timeText ? <Tile icon={Clock} color="#7c3aed" box="bg-violet-50" value={timeText} label="Thời gian" /> : null}
      </View>

      <View className="gap-2.5">
        {onReview ? <Button icon={RotateCcw} label={`Ôn lại ${result.total - result.correct} câu sai`} onPress={onReview} /> : null}
        {onRetry ? <Button variant="outline" icon={RotateCcw} label="Làm lại đề thi" onPress={onRetry} /> : null}
        <Button variant="outline" icon={List} label={otherLabel} onPress={onOther} />
      </View>
    </View>
  );
};
