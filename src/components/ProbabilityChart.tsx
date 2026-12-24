import { useEffect, useRef } from 'react';
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  type ChartDataset,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import type { DistributionData } from '../data/probability';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

interface ProbabilityChartProps {
  distribution: DistributionData;
  simulatedFreqs: number[] | null;
}

export function ProbabilityChart({ distribution, simulatedFreqs }: ProbabilityChartProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart<'bar', number[], string> | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const datasets: ChartDataset<'bar', number[]>[] = [
      {
        label: 'Xác suất lí thuyết P(X=k)',
        data: distribution.probs,
        backgroundColor: 'rgba(14, 165, 233, 0.75)',
        borderColor: '#22d3ee',
        borderWidth: 1.5,
        borderRadius: 6,
        hoverBackgroundColor: 'rgba(34, 211, 238, 0.9)',
      },
    ];

    if (simulatedFreqs && simulatedFreqs.length === distribution.probs.length) {
      datasets.push({
        label: 'Tần suất thực nghiệm (200 lượt)',
        data: simulatedFreqs,
        backgroundColor: 'rgba(249, 115, 22, 0.8)',
        borderColor: '#fb923c',
        borderWidth: 1.5,
        borderRadius: 6,
        hoverBackgroundColor: 'rgba(251, 146, 60, 0.95)',
      });
    }

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    chartRef.current = new Chart<'bar', number[], string>(ctx, {
      type: 'bar',
      data: {
        labels: distribution.labels,
        datasets,
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: {
          duration: 400,
        },
        plugins: {
          legend: {
            position: 'top',
            labels: {
              color: '#e2e8f0',
              font: { family: 'Be Vietnam Pro, sans-serif', size: 12, weight: 600 },
              boxWidth: 18,
              boxHeight: 10,
              padding: 14,
            },
          },
          tooltip: {
            backgroundColor: 'rgba(15, 23, 42, 0.95)',
            titleFont: { family: 'Be Vietnam Pro, sans-serif', size: 12 },
            bodyFont: { family: 'JetBrains Mono, monospace', size: 12 },
            callbacks: {
              label(context) {
                const value = context.parsed.y ?? 0;
                return `${context.dataset.label}: ${(value * 100).toFixed(2)}% (${value.toFixed(4)})`;
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: '#cbd5e1',
              font: { family: 'Be Vietnam Pro, sans-serif', size: 11 },
            },
          },
          y: {
            beginAtZero: true,
            grid: {
              color: 'rgba(255, 255, 255, 0.08)',
            },
            ticks: {
              color: '#94a3b8',
              font: { family: 'JetBrains Mono, monospace', size: 11 },
              callback(value) {
                const numeric = typeof value === 'string' ? parseFloat(value) : value;
                return numeric.toFixed(2).replace('.', ',');
              },
            },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [distribution, simulatedFreqs]);

  return (
    <div className="relative h-[280px] sm:h-[320px] w-full">
      <canvas ref={canvasRef} />
    </div>
  );
}
