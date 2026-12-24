export type ModelKey = 'binomial' | 'coins' | 'risk' | 'minh';

export interface CustomModelDefinition {
  name: string;
  notation: string;
  labels: string[];
  values: number[];
  probs: number[];
  desc: string;
}

export interface DistributionData {
  labels: string[];
  rawLabels: string[];
  values: number[];
  probs: number[];
  notation: string;
}

export interface DistributionStats {
  mean: number;
  variance: number;
  std: number;
}

export interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const CUSTOM_MODELS: Record<'risk' | 'minh', CustomModelDefinition> = {
  risk: {
    name: 'Rủi ro (HĐ4)',
    notation: 'X (Lợi nhuận - triệu đồng)',
    labels: ['-20', '0', '10', '30'],
    values: [-20, 0, 10, 30],
    probs: [0.2, 0.25, 0.35, 0.2],
    desc: 'Mô hình lợi nhuận đầu tư (HĐ4 SGK): Các giá trị biến ngẫu nhiên X ∈ {-20, 0, 10, 30} với xác suất tương ứng.',
  },
  minh: {
    name: 'Chiến thuật Minh',
    notation: 'X (Điểm thưởng đạt được)',
    labels: ['0', '1', '2', '3', '4'],
    values: [0, 1, 2, 3, 4],
    probs: [0.1, 0.2, 0.35, 0.25, 0.1],
    desc: 'Mô hình chiến thuật chơi của Minh: Biến ngẫu nhiên rời rạc X biểu diễn số điểm đạt được sau mỗi lượt thi đấu.',
  },
};

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    question:
      'Một biến ngẫu nhiên X tuân theo phân bố nhị thức X ~ B(10, 0.4). Kì vọng E(X) bằng bao nhiêu?',
    options: ['2.4', '4.0', '6.0', '1.6'],
    correctIndex: 1,
    explanation:
      'Với phân bố nhị thức B(n, p), kì vọng được tính theo công thức E(X) = n · p = 10 × 0.4 = 4.0.',
  },
  {
    id: 2,
    question:
      'Tung đồng xu cân đối 3 lần (VD1). Gọi X là số lần xuất hiện mặt sấp. Xác suất P(X = 2) là:',
    options: ['1/8', '2/8', '3/8', '1/2'],
    correctIndex: 2,
    explanation:
      'Áp dụng công thức Bernoulli với n = 3, p = 0.5, k = 2: P(X = 2) = C(3,2) × 0.5² × 0.5¹ = 3 × 0.125 = 3/8.',
  },
  {
    id: 3,
    question: 'Với X ~ B(20, 0.5), phương sai V(X) có giá trị là:',
    options: ['5', '10', '2.5', '20'],
    correctIndex: 0,
    explanation:
      'Phương sai của phân bố nhị thức là V(X) = n · p · (1 - p) = 20 × 0.5 × 0.5 = 5.',
  },
  {
    id: 4,
    question:
      'Trong công thức Bernoulli P(X = k) = C(n, k) · pᵏ · (1 - p)ⁿ⁻ᵏ, ký hiệu p biểu thị điều gì?',
    options: [
      'Số lần phép thử thất bại',
      'Tổng số phép thử được lặp lại',
      'Xác suất thành công trong mỗi phép thử',
      'Độ lệch chuẩn của biến ngẫu nhiên',
    ],
    correctIndex: 2,
    explanation:
      'Trong mô hình Bernoulli, p là xác suất thành công của mỗi phép thử độc lập (không đổi giữa các lần thử).',
  },
];

export function combination(nVal: number, kVal: number): number {
  if (kVal < 0 || kVal > nVal) return 0;
  if (kVal === 0 || kVal === nVal) return 1;
  let res = 1;
  for (let i = 1; i <= kVal; i++) {
    res = (res * (nVal - i + 1)) / i;
  }
  return res;
}

export function getBinomialDistribution(nVal: number, pVal: number): DistributionData {
  const labels: string[] = [];
  const values: number[] = [];
  const probs: number[] = [];

  for (let k = 0; k <= nVal; k++) {
    labels.push(`k=${k}`);
    values.push(k);
    const prob = combination(nVal, k) * Math.pow(pVal, k) * Math.pow(1 - pVal, nVal - k);
    probs.push(prob);
  }

  return {
    labels,
    rawLabels: values.map(String),
    values,
    probs,
    notation: `X ~ B(${nVal}, ${pVal.toFixed(2)})`,
  };
}

export function getCurrentDistribution(
  model: ModelKey,
  n: number,
  p: number
): DistributionData {
  if (model === 'risk' || model === 'minh') {
    const custom = CUSTOM_MODELS[model];
    return {
      labels: custom.labels.map((label) => `x=${label}`),
      rawLabels: custom.labels,
      values: custom.values,
      probs: custom.probs,
      notation: custom.notation,
    };
  }
  return getBinomialDistribution(n, p);
}

export function computeStats(values: number[], probs: number[]): DistributionStats {
  let mean = 0;
  for (let i = 0; i < values.length; i++) {
    mean += values[i] * probs[i];
  }
  let variance = 0;
  for (let i = 0; i < values.length; i++) {
    variance += Math.pow(values[i] - mean, 2) * probs[i];
  }
  return {
    mean,
    variance,
    std: Math.sqrt(variance),
  };
}

export function runMonteCarloTrials(probs: number[], trials = 200): number[] {
  const counts = new Array<number>(probs.length).fill(0);
  const cdf: number[] = [];
  let sum = 0;

  for (let i = 0; i < probs.length; i++) {
    sum += probs[i];
    cdf.push(sum);
  }

  for (let t = 0; t < trials; t++) {
    const r = Math.random() * sum;
    const idx = cdf.findIndex((c) => r <= c);
    counts[idx >= 0 ? idx : counts.length - 1]++;
  }

  return counts.map((count) => count / trials);
}
