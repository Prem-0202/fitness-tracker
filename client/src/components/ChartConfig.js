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
  const tickColor = isDark ? '#94a3b8' : '#475569'
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(15, 23, 42, 0.07)'
  const legendColor = isDark ? '#e2e8f0' : '#0f172a'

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
          font: { family: "'Inter', sans-serif", size: 12, weight: '500' }
        },
        ...(extra.legend || {})
      },
      tooltip: {
        backgroundColor: isDark ? 'rgba(15, 23, 42, 0.94)' : 'rgba(255, 255, 255, 0.96)',
        titleColor: isDark ? '#f8fafc' : '#0f172a',
        bodyColor: isDark ? '#cbd5e1' : '#334155',
        borderColor: isDark ? 'rgba(99, 102, 241, 0.35)' : 'rgba(99, 102, 241, 0.25)',
        borderWidth: 1,
        padding: 12,
        cornerRadius: 10,
        titleFont: { family: "'Plus Jakarta Sans', sans-serif", size: 13, weight: '700' },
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
