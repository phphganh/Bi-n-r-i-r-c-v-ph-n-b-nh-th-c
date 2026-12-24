import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  FlaskConical,
  GraduationCap,
  Hash,
  Lock,
  LockOpen,
  Play,
  RotateCcw,
  Trophy,
  User,
  X,
} from 'lucide-react';
import {
  computeStats,
  CUSTOM_MODELS,
  getCurrentDistribution,
  type ModelKey,
  QUIZ_QUESTIONS,
  runMonteCarloTrials,
} from './data/probability';
import { ProbabilityChart } from './components/ProbabilityChart';
import { QrCodeImage } from './components/QrCodeImage';
import { Toast, type ToastType } from './components/Toast';

interface StudentInfo {
  name: string;
  className: string;
  number: string;
}

interface StoredState {
  student: StudentInfo;
  isUnlocked: boolean;
  answeredQuestions: Record<number, number>;
  score: number;
}

const STORAGE_KEY = 'toan12_phan_bo_nhi_thuc_v1';

const DEFAULT_STORAGE: StoredState = {
  student: { name: '', className: '', number: '' },
  isUnlocked: false,
  answeredQuestions: {},
  score: 0,
};

function loadInitialState(): StoredState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STORAGE;
    const parsed = JSON.parse(raw) as Partial<StoredState>;
    return {
      student: {
        name: typeof parsed.student?.name === 'string' ? parsed.student.name : '',
        className: typeof parsed.student?.className === 'string' ? parsed.student.className : '',
        number: typeof parsed.student?.number === 'string' ? parsed.student.number : '',
      },
      isUnlocked: Boolean(parsed.isUnlocked),
      answeredQuestions:
        parsed.answeredQuestions && typeof parsed.answeredQuestions === 'object'
          ? parsed.answeredQuestions
          : {},
      score: typeof parsed.score === 'number' ? parsed.score : 0,
    };
  } catch {
    return DEFAULT_STORAGE;
  }
}

const MODEL_BUTTONS: { key: ModelKey; label: string; emoji: string }[] = [
  { key: 'binomial', label: 'Nhị thức B(n, p)', emoji: '📊' },
  { key: 'coins', label: 'Tung 3 xu (VD1)', emoji: '🪙' },
  { key: 'risk', label: 'Rủi ro (HĐ4)', emoji: '⚖️' },
  { key: 'minh', label: 'Chiến thuật Minh', emoji: '🎮' },
];

export default function App() {
  const [initial] = useState<StoredState>(() => loadInitialState());
  const [studentName, setStudentName] = useState(initial.student.name);
  const [studentClass, setStudentClass] = useState(initial.student.className);
  const [studentNumber, setStudentNumber] = useState(initial.student.number);
  const [isUnlocked, setIsUnlocked] = useState(initial.isUnlocked);
  const [answeredQuestions, setAnsweredQuestions] = useState<Record<number, number>>(
    initial.answeredQuestions
  );
  const [score, setScore] = useState(initial.score);

  const [currentModel, setCurrentModel] = useState<ModelKey>('binomial');
  const [n, setN] = useState(10);
  const [p, setP] = useState(0.5);
  const [simulatedFreqs, setSimulatedFreqs] = useState<number[] | null>(null);
  const [hasSimulated, setHasSimulated] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [toast, setToast] = useState<{ message: string | null; type: ToastType }>({
    message: null,
    type: 'info',
  });
  const toastTimerRef = useRef<number | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const pageUrl = useMemo(() => {
    if (typeof window === 'undefined') return 'https://github.com';
    return window.location.href.split('#')[0];
  }, []);

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    setToast({ message, type });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => ({ ...prev, message: null }));
    }, 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    try {
      const payload: StoredState = {
        student: {
          name: studentName,
          className: studentClass,
          number: studentNumber,
        },
        isUnlocked,
        answeredQuestions,
        score,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [studentName, studentClass, studentNumber, isUnlocked, answeredQuestions, score]);

  const distribution = useMemo(
    () => getCurrentDistribution(currentModel, n, p),
    [currentModel, n, p]
  );

  const stats = useMemo(
    () => computeStats(distribution.values, distribution.probs),
    [distribution]
  );

  const isCustomModel = currentModel === 'risk' || currentModel === 'minh';
  const answeredCount = Object.keys(answeredQuestions).length;

  function handleSelectModel(model: ModelKey) {
    setCurrentModel(model);
    setSimulatedFreqs(null);
    setHasSimulated(false);

    if (model === 'coins') {
      setN(3);
      setP(0.5);
    }
  }

  function handleChangeN(nextN: number) {
    setN(nextN);
    setSimulatedFreqs(null);
    setHasSimulated(false);
  }

  function handleChangeP(nextP: number) {
    setP(nextP);
    setSimulatedFreqs(null);
    setHasSimulated(false);
  }

  function handleRunMonteCarlo() {
    const freqs = runMonteCarloTrials(distribution.probs, 200);
    setSimulatedFreqs(freqs);
    setHasSimulated(true);
    showToast('Đã chạy mô phỏng 200 lượt Monte Carlo!', 'success');
  }

  function handleStartExam() {
    const trimmedName = studentName.trim();
    const trimmedClass = studentClass.trim();
    const trimmedNumber = studentNumber.trim();

    if (!trimmedName || !trimmedClass || !trimmedNumber) {
      showToast('Vui lòng nhập đầy đủ Họ tên, Lớp và Số thứ tự!', 'error');
      return;
    }

    setStudentName(trimmedName);
    setStudentClass(trimmedClass);
    setStudentNumber(trimmedNumber);
    setIsUnlocked(true);
    showToast('Đăng nhập thành công! Đã mở khóa phần trắc nghiệm.', 'success');
  }

  function handleAnswerQuestion(qId: number, selectedIdx: number) {
    if (answeredQuestions[qId] !== undefined) return;
    const question = QUIZ_QUESTIONS.find((item) => item.id === qId);
    if (!question) return;

    setAnsweredQuestions((prev) => ({ ...prev, [qId]: selectedIdx }));

    if (selectedIdx === question.correctIndex) {
      setScore((prev) => prev + 25);
      showToast('Chính xác! Bạn được cộng +25 điểm.', 'success');
    }
  }

  function handleResetQuiz() {
    setAnsweredQuestions({});
    setScore(0);
    showToast('Đã đặt lại phần trắc nghiệm để làm lại.', 'info');
  }

  function handleScrollToLogin() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => nameInputRef.current?.focus(), 300);
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(pageUrl);
      setCopiedLink(true);
      showToast('Đã sao chép đường dẫn bài học!', 'success');
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      showToast('Không thể tự động sao chép đường dẫn.', 'error');
    }
  }

  return (
    <div className="min-h-screen py-6 px-3 sm:px-6 lg:px-8 text-slate-800 bg-[#f3f4f8]">
      <Toast message={toast.message} type={toast.type} />

      <div className="max-w-6xl mx-auto space-y-6">
        {/* 1. THẺ THÔNG TIN HỌC SINH LÀM BÀI */}
        <section className="bg-white rounded-3xl p-5 sm:p-7 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex-1 space-y-4">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-600 font-bold text-sm flex items-center justify-center">
                  1
                </span>
                <h2 className="text-sm sm:text-base font-bold tracking-wide text-slate-800 uppercase">
                  Thông tin học sinh làm bài
                </h2>
                {isUnlocked && (
                  <span className="ml-auto sm:ml-2 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                    ✓ Đã sẵn sàng
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="studentName"
                    className="block text-xs font-semibold text-slate-600 mb-1.5"
                  >
                    Họ và tên học sinh: <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                      <User className="w-4 h-4" />
                    </span>
                    <input
                      ref={nameInputRef}
                      id="studentName"
                      type="text"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="Nguyễn Văn A"
                      className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="studentClass"
                    className="block text-xs font-semibold text-slate-600 mb-1.5"
                  >
                    Lớp: <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                      <GraduationCap className="w-4 h-4" />
                    </span>
                    <input
                      id="studentClass"
                      type="text"
                      value={studentClass}
                      onChange={(e) => setStudentClass(e.target.value)}
                      placeholder="12A1"
                      className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="studentNumber"
                    className="block text-xs font-semibold text-slate-600 mb-1.5"
                  >
                    Số thứ tự (STT): <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                      <Hash className="w-4 h-4" />
                    </span>
                    <input
                      id="studentNumber"
                      type="text"
                      value={studentNumber}
                      onChange={(e) => setStudentNumber(e.target.value)}
                      placeholder="01"
                      className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleStartExam}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-semibold shadow-md transition active:scale-95 cursor-pointer ${
                    isUnlocked
                      ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200'
                      : 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 shadow-indigo-200'
                  }`}
                >
                  {isUnlocked ? <LockOpen className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                  <span>{isUnlocked ? 'Đã mở khóa bài tập' : 'Bắt đầu làm bài'}</span>
                </button>
                {isUnlocked && (
                  <p className="text-xs sm:text-sm text-slate-500">
                    Xin chào {studentName} (Lớp {studentClass} • STT {studentNumber}) — Chúc em làm
                    bài tốt!
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setQrOpen(true)}
              title="Bấm để phóng to mã QR"
              className="flex items-center gap-4 bg-slate-50 hover:bg-indigo-50/70 border border-slate-200/80 hover:border-indigo-200 rounded-2xl p-3.5 transition group shrink-0 self-start lg:self-center cursor-pointer"
            >
              <div className="text-right">
                <div className="text-xs font-bold text-indigo-950">Quét QR làm bài</div>
                <div className="text-[11px] font-medium text-indigo-600 group-hover:underline">
                  Bấm để phóng to
                </div>
              </div>
              <div className="bg-white p-1.5 rounded-xl shadow-sm border border-slate-100">
                <QrCodeImage
                  value={pageUrl}
                  size={160}
                  alt="QR làm bài"
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg object-contain"
                />
              </div>
            </button>
          </div>
        </section>

        {/* 2. KHU VỰC CHÍNH: CARD GRADIENT & PHÒNG THÍ NGHIỆM XÁC SUẤT */}
        <section className="hero-gradient rounded-3xl p-5 sm:p-8 text-white shadow-xl shadow-indigo-950/20">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-5 mb-7">
            <div className="space-y-3 max-w-3xl">
              <div className="inline-flex items-center px-3.5 py-1 rounded-full bg-white/10 border border-white/15 backdrop-blur-sm text-[11px] sm:text-xs font-semibold tracking-wider text-indigo-100 uppercase">
                Chuyên đề học tập Toán 12 • Kết nối tri thức (Trang 5 - 22)
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-extrabold tracking-tight leading-tight uppercase">
                Biến ngẫu nhiên rời rạc &amp; Phân bố nhị thức
              </h1>
              <p className="text-sm sm:text-[15px] text-indigo-100/90 leading-relaxed">
                Khám phá bảng phân bố xác suất, kì vọng{' '}
                <em className="font-serif text-base">E(X)</em>, phương sai{' '}
                <em className="font-serif text-base">V(X)</em>, độ lệch chuẩn{' '}
                <em className="font-serif text-base">σ(X)</em>, công thức Bernoulli và thực hành mô
                phỏng xác suất trực quan!
              </p>
            </div>

            <div className="flex items-center gap-4 bg-white/10 border border-white/15 backdrop-blur-md rounded-2xl px-4 py-3 shrink-0 self-start">
              <div className="text-center">
                <div className="text-[10px] font-bold tracking-widest text-indigo-200 uppercase mb-0.5">
                  Tân binh xác suất
                </div>
                <div className="font-mono-num text-xl sm:text-2xl font-bold text-amber-300 tracking-wider">
                  <span>{score}</span> <span className="text-amber-200/70">/ 100</span>
                </div>
              </div>
              <div className="w-11 h-11 rounded-xl bg-amber-400 flex items-center justify-center shadow-lg shadow-amber-500/30">
                <Trophy className="w-6 h-6 text-indigo-950" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Cột trái: Điều khiển */}
            <div className="lg:col-span-4 space-y-5">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-extrabold tracking-wide text-cyan-300 uppercase mb-1.5">
                  <FlaskConical className="w-4 h-4" />
                  Phòng thí nghiệm xác suất tương tác
                </h2>
                <p className="text-xs text-indigo-100/80 leading-relaxed">
                  Chọn mô hình trong SGK để trực quan hóa biểu đồ phân bố xác suất và chạy thí
                  nghiệm ngẫu nhiên:
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {MODEL_BUTTONS.map((btn) => {
                  const active = currentModel === btn.key;
                  return (
                    <button
                      key={btn.key}
                      type="button"
                      onClick={() => handleSelectModel(btn.key)}
                      className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                        active
                          ? 'bg-indigo-500/80 border-cyan-300/80 text-white shadow-md'
                          : 'bg-white/10 border-white/10 text-indigo-100 hover:bg-white/20'
                      }`}
                    >
                      <span>{btn.emoji}</span> {btn.label}
                    </button>
                  );
                })}
              </div>

              <div className="bg-white/10 border border-white/15 backdrop-blur-sm rounded-2xl p-4 space-y-4">
                {!isCustomModel ? (
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between text-xs mb-2">
                        <label htmlFor="sliderN" className="font-semibold text-indigo-100">
                          Số phép thử lặp (n):
                        </label>
                        <span className="font-mono-num font-bold text-amber-300 text-sm">{n}</span>
                      </div>
                      <input
                        id="sliderN"
                        type="range"
                        min={1}
                        max={20}
                        step={1}
                        value={n}
                        onChange={(e) => handleChangeN(parseInt(e.target.value, 10))}
                        className="custom-slider"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs mb-2">
                        <label htmlFor="sliderP" className="font-semibold text-indigo-100">
                          Xác suất thành công (p):
                        </label>
                        <span className="font-mono-num font-bold text-amber-300 text-sm">
                          {p.toFixed(2)}
                        </span>
                      </div>
                      <input
                        id="sliderP"
                        type="range"
                        min={0.05}
                        max={0.95}
                        step={0.05}
                        value={p}
                        onChange={(e) => handleChangeP(parseFloat(e.target.value))}
                        className="custom-slider"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-indigo-100/90 leading-relaxed bg-indigo-950/40 p-3 rounded-xl border border-white/10">
                    {CUSTOM_MODELS[currentModel].desc}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleRunMonteCarlo}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-400 to-teal-400 hover:from-cyan-300 hover:to-teal-300 text-slate-900 font-bold text-xs sm:text-sm shadow-lg shadow-cyan-500/25 transition active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-slate-900" />
                  <span>Mô phỏng 200 lượt (Monte Carlo)</span>
                </button>
              </div>
            </div>

            {/* Cột phải: Biểu đồ trực quan */}
            <div className="lg:col-span-8 bg-[#0f1c3f]/90 border border-white/10 rounded-2xl p-4 sm:p-5 shadow-inner">
              <ProbabilityChart distribution={distribution} simulatedFreqs={simulatedFreqs} />

              <div className="mt-4 pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-indigo-200/80">
                <p className="flex items-center gap-1.5">
                  <span>💡</span>
                  {hasSimulated ? (
                    <span>
                      Đã mô phỏng thành công <strong className="text-amber-300">200 lượt</strong>!
                      Cột màu cam biểu diễn tần suất thực nghiệm.
                    </span>
                  ) : (
                    <span>
                      Nhấn &quot;Mô phỏng 200 lượt&quot; để so sánh tần suất thực nghiệm (cam) với
                      xác suất lí thuyết Bernoulli (xanh)!
                    </span>
                  )}
                </p>
                <span className="font-mono-num text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white/10 text-indigo-100 border border-white/10 self-start sm:self-auto">
                  Jacob Bernoulli Lab
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 3. THẺ TÓM TẮT THÔNG SỐ & BẢNG PHÂN BỐ XÁC SUẤT */}
        <section className="bg-white rounded-3xl p-5 sm:p-7 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-800">
                Thông số đặc trưng thời gian thực
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Tự động cập nhật theo mô hình và giá trị thanh trượt bạn chọn
              </p>
            </div>
            <span className="font-mono-num text-sm font-bold px-4 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-100 self-start sm:self-auto">
              {distribution.notation}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl p-4 bg-gradient-to-br from-blue-50 to-indigo-50 border border-indigo-100/80">
              <div className="text-xs font-semibold text-indigo-600 uppercase tracking-wide">
                Kì vọng
              </div>
              <div className="font-mono-num text-2xl font-extrabold text-indigo-950 mt-1">
                {stats.mean.toFixed(2)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {isCustomModel
                  ? 'E(X) = Σ xᵢ · P(X = xᵢ)'
                  : `E(X) = n·p = ${n} × ${p.toFixed(2)}`}
              </div>
            </div>

            <div className="rounded-2xl p-4 bg-gradient-to-br from-cyan-50 to-teal-50 border border-teal-100/80">
              <div className="text-xs font-semibold text-teal-700 uppercase tracking-wide">
                Phương sai
              </div>
              <div className="font-mono-num text-2xl font-extrabold text-teal-950 mt-1">
                {stats.variance.toFixed(2)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {isCustomModel
                  ? 'V(X) = Σ (xᵢ - E(X))² · P(X = xᵢ)'
                  : `V(X) = n·p·(1-p) = ${n} × ${p.toFixed(2)} × ${(1 - p).toFixed(2)}`}
              </div>
            </div>

            <div className="rounded-2xl p-4 bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-100/80">
              <div className="text-xs font-semibold text-amber-700 uppercase tracking-wide">
                Độ lệch chuẩn
              </div>
              <div className="font-mono-num text-2xl font-extrabold text-amber-950 mt-1">
                {stats.std.toFixed(2)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">σ(X) = √V(X)</div>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5">
              Bảng phân bố xác suất chi tiết P(X = k)
            </h3>
            <div className="overflow-x-auto custom-scrollbar rounded-xl border border-slate-200">
              <table className="min-w-full text-center text-xs sm:text-sm border-collapse">
                <thead>
                  <tr>
                    <th className="px-4 py-2.5 bg-slate-100 text-slate-700 font-bold border-b border-r border-slate-200 whitespace-nowrap">
                      Giá trị X
                    </th>
                    {distribution.rawLabels.map((label) => (
                      <th
                        key={label}
                        className="px-3.5 py-2.5 bg-slate-100 text-slate-700 font-semibold border-b border-slate-200 font-mono-num"
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th className="px-4 py-2.5 bg-slate-50 text-indigo-700 font-bold border-r border-slate-200 whitespace-nowrap">
                      P(X = k)
                    </th>
                    {distribution.probs.map((prob, idx) => (
                      <td
                        key={`${distribution.rawLabels[idx]}-prob`}
                        className="px-3.5 py-2.5 text-slate-700 font-mono-num"
                      >
                        {prob.toFixed(4)}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* 4. THỬ THÁCH TRẮC NGHIỆM */}
        <section className="bg-white rounded-3xl p-5 sm:p-7 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 relative overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div className="flex items-center gap-3">
              <span className="w-7 h-7 rounded-full bg-amber-100 text-amber-700 font-bold text-sm flex items-center justify-center">
                2
              </span>
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-800 uppercase">
                  Thử thách trắc nghiệm xác suất
                </h2>
                <p className="text-xs text-slate-500">
                  Mỗi câu trả lời đúng được cộng <strong className="text-amber-600">+25 điểm</strong>{' '}
                  vào huy hiệu Tân binh xác suất
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <div className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-600">
                Đã hoàn thành: <span>{answeredCount}</span>/{QUIZ_QUESTIONS.length}
              </div>
              {isUnlocked && answeredCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetQuiz}
                  className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition cursor-pointer"
                  title="Làm lại bài trắc nghiệm"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Làm lại
                </button>
              )}
            </div>
          </div>

          {!isUnlocked && (
            <div className="absolute inset-0 bg-white/80 backdrop-blur-[2px] z-20 flex flex-col items-center justify-center p-6 text-center">
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mb-3 shadow-sm">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-800 mb-1">
                Phần bài tập đang tạm khóa
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 max-w-md mb-4">
                Vui lòng nhập đầy đủ Họ tên, Lớp, STT ở thẻ trên cùng và bấm{' '}
                <strong>&quot;Bắt đầu làm bài&quot;</strong> để mở khóa 4 câu hỏi trắc nghiệm.
              </p>
              <button
                type="button"
                onClick={handleScrollToLogin}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition cursor-pointer"
              >
                Đi đến thông tin học sinh ↑
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {QUIZ_QUESTIONS.map((q, idx) => {
              const selectedIdx = answeredQuestions[q.id];
              const isAnswered = selectedIdx !== undefined;
              const isCorrect = selectedIdx === q.correctIndex;

              return (
                <div
                  key={q.id}
                  className="rounded-2xl border border-slate-200 p-4 sm:p-5 bg-slate-50/50 space-y-3"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="px-2 py-0.5 rounded-lg bg-indigo-600 text-white text-xs font-bold shrink-0 mt-0.5">
                      Câu {idx + 1}
                    </span>
                    <p className="text-xs sm:text-sm font-semibold text-slate-800 leading-relaxed">
                      {q.question}
                    </p>
                  </div>

                  <div className="space-y-2 pt-1">
                    {q.options.map((opt, optIdx) => {
                      let optionStyle =
                        'border-slate-200 bg-white hover:border-indigo-400 hover:bg-indigo-50/40 font-medium text-slate-700 cursor-pointer';

                      if (isAnswered) {
                        if (optIdx === q.correctIndex) {
                          optionStyle =
                            'border-2 border-emerald-500 bg-emerald-50 font-semibold text-emerald-800 cursor-default';
                        } else if (optIdx === selectedIdx && !isCorrect) {
                          optionStyle =
                            'border-2 border-rose-400 bg-rose-50 font-semibold text-rose-800 cursor-default';
                        } else {
                          optionStyle =
                            'border-slate-200 bg-white/70 text-slate-400 font-medium cursor-default';
                        }
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={isAnswered}
                          onClick={() => handleAnswerQuestion(q.id, optIdx)}
                          className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition flex items-center gap-2.5 ${optionStyle}`}
                        >
                          <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-600 text-xs font-bold flex items-center justify-center shrink-0">
                            {String.fromCharCode(65 + optIdx)}
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {isAnswered && (
                    <div
                      className={`text-xs rounded-xl p-3 leading-relaxed border ${
                        isCorrect
                          ? 'bg-emerald-100/70 text-emerald-900 border-emerald-200'
                          : 'bg-rose-100/70 text-rose-900 border-rose-200'
                      }`}
                    >
                      <strong>
                        {isCorrect ? '✓ Chính xác! (+25 điểm)' : '✕ Chưa chính xác.'}
                      </strong>
                      <br />
                      {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <footer className="text-center text-xs text-slate-400 pb-4">
          Mô phỏng tương tác Toán 12 • Chương trình Kết nối tri thức với cuộc sống • Jacob Bernoulli
          Lab
        </footer>
      </div>

      {/* MODAL PHÓNG TO MÃ QR */}
      {qrOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Quét QR vào bài học"
          onClick={() => setQrOpen(false)}
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl p-6 max-w-xs w-full text-center shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">Quét QR vào bài học</h3>
              <button
                type="button"
                onClick={() => setQrOpen(false)}
                aria-label="Đóng hộp thoại QR"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-indigo-50/70 p-4 rounded-2xl border border-indigo-100 inline-block">
              <QrCodeImage
                value={pageUrl}
                size={280}
                alt="QR Code Phóng To"
                className="w-52 h-52 rounded-xl mx-auto"
              />
            </div>
            <p className="text-xs text-slate-500">
              Dùng camera điện thoại để quét và mở chuyên đề{' '}
              <strong>Biến ngẫu nhiên rời rạc &amp; Phân bố nhị thức</strong>.
            </p>
            <button
              type="button"
              onClick={handleCopyLink}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition cursor-pointer"
            >
              {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedLink ? 'Đã sao chép liên kết' : 'Sao chép liên kết bài học'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
