/**
 * ReviewRocket Telemetry Charts Integration (Chart.js)
 * Polished Executive Color Palette: Emerald, Amber, Rose, Navy & Indigo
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
        labels: ['5 Stars ★', '4 Stars ★', '3 Stars ★', '2 Stars ★', '1 Star ★'],
        datasets: [{
          label: 'Customer Ratings',
          data: [starDist[5], starDist[4], starDist[3], starDist[2], starDist[1]],
          backgroundColor: [
            '#10b981', // 5-Star Emerald 500
            '#34d399', // 4-Star Emerald 400
            '#c9a227', // 3-Star Executive Gold
            '#fb923c', // 2-Star Amber/Orange
            '#ef4444'  // 1-Star Crimson Rose
          ],
          borderColor: [
            '#059669',
            '#10b981',
            '#b08f1e',
            '#ea580c',
            '#dc2626'
          ],
          borderWidth: 1.5,
          borderRadius: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0a1e3c',
            titleFont: { family: 'Plus Jakarta Sans', weight: 'bold' },
            bodyFont: { family: 'Plus Jakarta Sans' },
            padding: 10,
            cornerRadius: 8
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: {
              color: '#f1f5f9'
            },
            ticks: {
              precision: 0,
              font: { family: 'Plus Jakarta Sans', size: 11 }
            }
          },
          x: {
            grid: { display: false },
            ticks: {
              font: { family: 'Plus Jakarta Sans', weight: '600', size: 11 }
            }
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
        labels: ['Google Boosted (Public 5★)', 'Shielded Friction (Private Resolv)'],
        datasets: [{
          data: [boosted, deflected],
          backgroundColor: ['#004a97', '#c9a227'],
          hoverBackgroundColor: ['#003366', '#b08f1e'],
          borderColor: '#ffffff',
          borderWidth: 3,
          hoverOffset: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              boxWidth: 12,
              font: { family: 'Plus Jakarta Sans', size: 11, weight: '600' },
              padding: 12
            }
          },
          tooltip: {
            backgroundColor: '#0a1e3c',
            padding: 10,
            cornerRadius: 8
          }
        },
        cutout: '68%'
      }
    });
  }
}
