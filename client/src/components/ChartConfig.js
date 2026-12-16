import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Filler,
  Tooltip,
  Legend
} from 'chart.js'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Filler,
  Tooltip,
  Legend
)

export function getChartOptions(isDark, extra = {}) {
  const tickColor = isDark ? '#9ca3af' : '#4b5563'
  const gridColor = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.07)'
  const legendColor = isDark ? '#f5f7fa' : '#0d0e12'

  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        labels: {
          color: legendColor,
          usePointStyle: true,
          pointStyle: 'circle',
          padding: 18,
          font: { family: "'Inter', sans-serif", size: 12, weight: '600' }
        },
        ...(extra.legend || {})
      },
      tooltip: {
        backgroundColor: isDark ? 'rgba(11, 13, 18, 0.96)' : 'rgba(255, 255, 255, 0.98)',
        titleColor: isDark ? '#f5f7fa' : '#0d0e12',
        bodyColor: isDark ? '#d1d5db' : '#374151',
        borderColor: isDark ? 'rgba(200, 255, 0, 0.3)' : 'rgba(17, 24, 39, 0.2)',
        borderWidth: 1,
        padding: 12,
        cornerRadius: 12,
        titleFont: { family: "'Outfit', sans-serif", size: 13, weight: '700' },
        bodyFont: { family: "'JetBrains Mono', monospace", size: 12 }
      }
    },
    scales: extra.noScales
      ? undefined
      : {
          x: {
            ticks: { color: tickColor, font: { family: "'Inter', sans-serif", size: 11 } },
            grid: { display: false }
          },
          y: {
            beginAtZero: extra.beginAtZero ?? true,
            suggestedMin: extra.suggestedMin,
            suggestedMax: extra.suggestedMax,
            ticks: { color: tickColor, font: { family: "'JetBrains Mono', monospace", size: 11 } },
            grid: { color: gridColor }
          }
        },
    ...extra.raw
  }
}
