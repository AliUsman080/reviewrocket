/**
 * ReviewRocket Telemetry Charts Integration (Chart.js)
 */

let ratingDistributionChart = null;
let sentimentDonutChart = null;

function renderTelemetryCharts(metrics) {
  if (!metrics || !window.Chart) return;

  const starDist = metrics.starDistribution || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

  // 1. Rating Distribution Bar Chart
  const ctxBar = document.getElementById('ratingsChart');
  if (ctxBar) {
    if (ratingDistributionChart) ratingDistributionChart.destroy();

    ratingDistributionChart = new Chart(ctxBar, {
      type: 'bar',
      data: {
        labels: ['5 Stars ⭐', '4 Stars ⭐', '3 Stars ⭐', '2 Stars ⭐', '1 Star ⭐'],
        datasets: [{
          label: 'Customer Ratings',
          data: [starDist[5], starDist[4], starDist[3], starDist[2], starDist[1]],
          backgroundColor: [
            '#10b981', // Emerald 500
            '#34d399', // Emerald 400
            '#f59e0b', // Amber 500
            '#f87171', // Red 400
            '#ef4444'  // Red 500
          ],
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { precision: 0 }
          }
        }
      }
    });
  }

  // 2. Sentiment / Routing Split Donut Chart
  const ctxDonut = document.getElementById('sentimentChart');
  if (ctxDonut) {
    if (sentimentDonutChart) sentimentDonutChart.destroy();

    const boosted = metrics.googleRedirects || 0;
    const deflected = metrics.internalDeflections || 0;

    sentimentDonutChart = new Chart(ctxDonut, {
      type: 'doughnut',
      data: {
        labels: ['Google Boosted (Public)', 'Shielded Friction (Internal)'],
        datasets: [{
          data: [boosted, deflected],
          backgroundColor: ['#4f46e5', '#f43f5e'],
          hoverOffset: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { boxWidth: 12, font: { size: 11 } }
          }
        },
        cutout: '70%'
      }
    });
  }
}
